# Plan: pluggable artifact stores

Status: proposed, not started. The open decisions are at the end.

## Why

agent-core 9 records a run's artifacts from three sources: a tool's `resource_link`, a guess from a call that looks like
a write (`detect`), and the app's own record tool (`artifacts.tool`). The first end-to-end run (telos, then
agent-router, then a claude-server worker) confirmed the pipe works. It also showed that the wrong things count:

- **A local file write isn't an artifact.** `detect` and claude-server's write hook make every `Write` or `Edit` an
  artifact, so a scratch file, a lockfile or a git change shows up on the todo. Nobody can open it either: the path is on
  the worker's disk.
- **People can't choose what counts.** The rules are hard-coded (a write verb in a tool's name, a path in its
  arguments), when the user should pick which tools publish artifacts.

## What an artifact is

**Something an agent deliberately publishes for a person, at a URL that person can open.** It is what Claude's own
artifacts are, and what a todo, a chat message or a run should show as "what was made".

- **The agent publishes it on purpose.** A write done to get the work done isn't publishing.
- **It has a URL that someone can view.** That means `https://`, or a scheme the host itself knows how to show (open
  decision 2).
- **A local file is an artifact only once it is published.** The agent asks for it to go to a store, and the store's
  URL becomes the artifact.

Local writes and git changes are a different thing: **changes**. A run may report them, as a diff summary, a list of
files or a branch, but they never land in `artifacts` (open decision 3).

## Artifact stores

**An artifact store is an MCP tool that takes content and answers with a URL.** It is pluggable because it is just a
tool on any server: one made for it (`s3-artifacts`), or an existing one that learns the contract (mcp-ragdown,
mcp-skills).

### The contract

- **Input:**
  - `name`, `title`, `mediaType` and an optional `description`;
  - **either** `content` (text, or base64 with an encoding field) **or** `path`, a local file the publisher reads and
    uploads (open decision 1).
- **Output:** one MCP `resource_link` per stored item, whose `uri` is where a person opens it, with `name`, `title` and
  `mimeType`. Text content beside it is what the model reads ("Published at …").
- **Updating:** publishing the same `name` again to the same store returns the same URL with new content, or a new
  version URL. The store says which, and the ledger treats it as an `updated` action on that URL.

### An MCP extension: `io.github.cubicecho/artifacts`

The 2026-07-28 MCP spec negotiates optional features as **extensions**. Each side lists them in
`capabilities.extensions`, keyed by a prefixed name (the `_meta` key rules), with a settings object each. Servers
**must** answer `server/discover`, which returns these capabilities before any other request, and clients send theirs
on every request in `_meta["io.modelcontextprotocol/clientCapabilities"]`.

The SDK we use (`@modelcontextprotocol/*` 2.4) implements both, and ships an extension shaped like the one needed
here: `io.modelcontextprotocol/skills` adds a capability and its own methods (`skills/list`, `skills/get`). Artifacts
should be an extension of the same kind, negotiated like elicitation:

| Side | Declares | Means |
| --- | --- | --- |
| A store server | `extensions["io.github.cubicecho/artifacts"] = { "store": { "urls": ["https"], "accepts": ["text/markdown", "image/*"], "paths": false, "maxBytes": 10485760 } }` | It answers `artifacts/put`, and so is offerable as a store |
| Any server that makes things | `extensions["io.github.cubicecho/artifacts"] = { "announces": true }` | It may send `notifications/artifacts/published` mid-call |
| A host or loop (client) | `extensions["io.github.cubicecho/artifacts"] = { "attach": true }` | It keeps what it is told was published, so a server may announce |

**The methods:**

- **`artifacts/put`** (client to server): `{ name, title, mediaType, description?, content | contentBase64 }` returns `{
  uri, title, mimeType, version? }`. The host calls this **itself**, as the body of `publish_artifact`. A store then
  needs no model-facing tool at all, and the model never sees its arguments.
- **`notifications/artifacts/published`** (server to client): `{ uri, title, mimeType, description? }`, sent while a
  tool call runs. Any server that made something a person can open says so, explicitly, instead of the host reading
  meaning into a `resource_link`. As with elicitation, a server sends it only when the client declared `attach`.

**Why an extension rather than a `_meta` marker on a tool:**

- **It is discovered up front.** `server/discover` gives a server's capabilities, cacheable (`ttlMs`), before a
  session, so a settings screen can say "this server stores artifacts" without listing its tools. mDNS discovery is
  moving to exactly this answer (mcp-discovery's `_agents/plan-mdns-presence.md`), so a store found on the LAN shows
  as one straight away.
- **It passes through the chain like elicitation.** agent-router already carries a tool's elicitation up through
  agents and workers to the caller (`feat: pass a tool's questions up through agents and workers to the caller`). An
  artifact notification rides the same path:
  - from the store or tool server, to the worker's pool;
  - to agent-core's loop, as an `artifact` event;
  - to the router, to the app (telos, min-agent), which attaches it.

  Each hop declares `attach` only if it passes the notification on.
- **Hosts that don't know it ignore it,** which is the extension rules' default, so nothing breaks.

**For servers on an older spec** (no `extensions`), a tool can still carry the same settings in its own
`_meta["io.github.cubicecho/artifacts"]`. That is the fallback; the extension is the contract.

**Previews:** the official MCP Apps extension (`io.modelcontextprotocol/ui`, media type
`text/html;profile=mcp-app`) is how a host renders server-provided HTML in a sandbox. A host that supports it can
preview an HTML artifact the same way, rather than inventing its own frame.

The capability only makes a server **offerable**. It never makes it **on**: a person chooses.

## Choosing stores

Each host keeps which stores are on, and which is the default, in its own settings, in the same place it keeps MCP
servers:

| Host | Where | Granularity |
| --- | --- | --- |
| telos | Settings → MCP servers: a "stores artifacts" switch on a server whose tool carries the marker | account default, overridden per agent; a project can pin one |
| agent-router | the workspace (`setWorkspaceArtifactStores`) and the agent revision document (`artifacts.stores`) | workspace default, overridden per agent |
| min-agent | its user settings | per user |

A tool can also be marked "its links are artifacts" without being a store, for a server that already publishes and
answers with links (a docs server that creates pages). This is the same per-host setting, with no wrapper needed.

## The agent's side: `publish_artifact`

agent-core declares one tool when stores are configured. The loop names it, as it does `load_tools`. Unlike the
removed `record_artifact`, it does real work: it calls the chosen store through the app's dispatch.

```
publish_artifact({ title, mediaType, content | path, description?, store? })
```

- **`store`** is optional. The model is told which stores exist, by a name and one line each, and which is the default.
- **The loop** turns the call into the store's `artifacts/put` (or, for an older server, its marked tool) through the
  app's dispatch, so it runs wherever the store lives: in process, on a worker's local server, through the router, or
  handed back to the app. agent-mcp-pool needs a way to send a non-tool request to a server (`pool.request(server,
  method, params)`), beside `pool.call`.
- **The store's link** goes through `ArtifactLedger.link()` and out as the `artifact` event, as a link does today.
- **Tools marked "its links are artifacts"** count without the wrapper. Any other tool's links are **not** artifacts
  any more (see changes to agent-core 9).

### Options

```ts
artifacts: {
  stores: [{ name: 'docs', tool: 'ragdown__put_page', description: 'Team docs, readable at docs.lan' }],
  default: 'docs',
  linksFrom: ['notion__create_page'], // tools whose links are artifacts as they are
}
```

Against a remote agent, `artifacts.stores` is sent as `agent_core.artifactStores` (names and descriptions only). The
remote loop declares its own `publish_artifact`, and a call to it is handed back to the app's store tool, or answered
by a store the server has itself.

## Where it is recorded and attached

- **agent-core** keeps the ledger and the `artifact` event as they are. Only store links and `linksFrom` links enter
  it, so `source` is always `linked` and nothing is guessed.
- **The host attaches** each artifact to what started the run:
  - telos: to the todo, with the run linked;
  - min-agent: to the chat message;
  - agent-router: to the run and its conversation.
- **The host shows it** as a link with its title. For a type it can render (HTML, Markdown, images) it adds a preview,
  as Claude's artifacts do. A preview of `https://` content the host didn't serve must be sandboxed (open decision 5).

## Changes to agent-core 9

A major release, since the meaning of `artifacts` changes.

- **`detect`** defaults to off, and moves under a `changes` option: `changes: { detect }`, reported as
  `result.changes`, never as artifacts. `detectArtifact` becomes `detectChange`.
- **`artifacts.tool`** is replaced by `artifacts.stores`. The app's own "record this URL" tool, such as telos's door
  `record_artifact`, becomes a `linksFrom` entry. It is narrowed to a URL someone can open, and kept for work published
  outside the run.
- **A tool's `resource_link`** is an artifact only from a store or a `linksFrom` tool. Other links are what the call
  *referred to*, which MCP links mean in general. They stay on `ToolCallResult.links`, out of `artifacts`.
- **`ToolAnswer.artifacts`** stays, for a dispatcher that publishes on its own.

## Changes elsewhere

- **claude-server:** the `PostToolUse` write hook reports changes (`result.changes`), not artifacts. A file Claude
  should publish goes through `mcp__router__publish_artifact` with a `path`, which the worker reads and uploads. The
  `claude` MCP tool's file `resource_link`s become a "files changed" list in its structured result.
- **telos:**
  - A run's `detected` rows stop being artifacts. They become the run's changes, shown on the run, not the todo.
  - The artifacts table keeps one row per (todo, URL). The trust column from the earlier report is mostly moot, since
    a store's URL is the store's word.
  - The door's `record_artifact` requires a URL someone can open.
- **agent-router:** a workspace's and an agent's stores (above), and `agent_core.artifactStores` passed to the loop as
  `artifactTool` is now.
- **agent-mcp-pool:**
  - Reads `extensions` from each server's `server/discover`, and reports a store in `catalog()`.
  - Declares `attach` as a client and passes `notifications/artifacts/published` to the caller (an `onArtifact`
    beside `onElicit`).
  - Adds `pool.request()` for `artifacts/put`.
- **mcp-discovery:** `serverExtensions(discovered)` reads the extension off a discovered server's `server/discover`
  answer (planned in its `_agents/plan-mdns-presence.md`).
- **A small package for the extension** (`@cubicecho/mcp-artifacts`): its schemas, a server helper to answer
  `artifacts/put` and announce, and a client helper. This follows the SDK's `ext/skills`.

## Phases

1. **The extension.** Write it up (identifier, settings, `artifacts/put`, `notifications/artifacts/published`) as a
   page for store authors, and build `@cubicecho/mcp-artifacts` after the SDK's `ext/skills`. Build one store:
   `s3-artifacts`, or teach mcp-ragdown the extension. Add discovery support to mcp-discovery and agent-mcp-pool.
2. **agent-core 10.** `publish_artifact`, `artifacts.stores`, `linksFrom` and `changes`, with `detect` off by default
   and moved there.
3. **Hosts.**
   - telos: the settings switch, attaching to the todo, the preview, and changes on the run.
   - agent-router: stores per workspace and per agent.
   - min-agent: attaching to the chat message.
4. **claude-server.** Changes from the write hook, and publishing by `path`.

## Open decisions

1. **Who uploads a `path`?** Either the side that runs `publish_artifact` (a worker can read its own disk) reads the
   file and sends `content`, or the store fetches it. The first keeps stores simple. It caps size at what a tool call
   can carry, unless stores accept a pre-signed upload URL.
2. **Which URLs count?** Only `https://`, or also host-known schemes (`telos://note/…`) that the host renders itself.
3. **Changes:** kept as a run's own list (diff summary, files, branch), or dropped entirely.
4. **The first store:** `s3-artifacts` (new, simple, and does exactly this), or mcp-ragdown or mcp-skills (they
   exist, but their writes are notes and skills, and would make those artifacts too).
5. **Previews:** which types a host renders inline, and how (a sandboxed iframe for HTML, as Claude does).
6. **Many targets:** whether one publish can attach to several things (a todo *and* the chat that asked for it), or
   each host attaches only to what started the run.
7. **The extension's name:** `io.github.cubicecho/artifacts` (the org's own prefix), or propose it upstream as an SEP
   once it has been used, as `skills` and `ui` were.
