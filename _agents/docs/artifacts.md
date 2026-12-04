# Artifacts

How to list what an exchange's tool calls made: links a tool answers with, what your dispatcher's answer says it made, and writes detected from a call's arguments. Whoever executes a call says what it made; the loop never asks the model through a tool of its own.

## Links

A tool that saved something answers with a `ToolAnswer`: `text` is all the model reads, and `links` are MCP resource links, declared structurally, that never reach the transcript.

```ts
import { type AgentLoopOptions, runAgentLoop } from '@cubicecho/agent-core';

export async function run(options: AgentLoopOptions): Promise<void> {
  const { artifacts } = await runAgentLoop({
    ...options,
    dispatch: async ({ args }) => ({
      text: 'Saved.',
      links: [{ uri: `file:///docs/${String(args.name)}.md`, name: String(args.name), mimeType: 'text/markdown' }],
    }),
  });
  for (const { link, tool, turn, count } of artifacts) {
    console.log(link.uri, tool, turn, count);
  }
}
```

The exchange's `artifacts` has one per uri in the order first seen, each with the call, tool and turn that first linked to it and the number of calls that did. `onToolResult` hears a call's `links`, and an `artifact` event goes out the first time each uri appears: `name` the tool, `text` the title or the uri, `link` the link. `runMetrics` counts those events.

- A deduplicated repeat adds nothing to the count, and a call that threw made nothing.
- A failed exchange carries its artifacts too, read with `failedRun`.
- A link whose `audience` leaves out `"user"` is for the model alone: dropping it is the dispatcher's job.

## An answer's own, and detected

Your dispatcher's answer can say what its call made or described, beside or instead of links: `artifacts` on the `ToolAnswer`, each an `ArtifactDraft`. And for servers that never send a link, `artifacts.detect` reads each successful call for the shape of a write. Detection is off by default.

```ts
import { type AgentLoopOptions, artifactSource, runAgentLoop } from '@cubicecho/agent-core';

export async function run(options: AgentLoopOptions): Promise<void> {
  const { artifacts } = await runAgentLoop({
    ...options,
    artifacts: { detect: true },
    dispatch: async ({ args }) => ({
      text: 'Noted.',
      artifacts: [{ location: String(args.location), source: 'declared', action: 'created', title: 'Plan' }],
    }),
  });
  for (const artifact of artifacts) {
    console.log(artifactSource(artifact), artifact.action, artifact.link.uri, artifact.sizeBytes);
  }
}
```

- **An answer's `artifacts`** are merged under the call that answered: a `declared` draft is the app's word (often passing on the model's, through the app's own tool), and a `detected` one counts as a write. They never reach the model, and a call that threw made nothing.
- **`detect`** reads every successful call for the shape of a write: a verb at the front of the tool's own name (`write`, `create`, `save`, `upload`, `put`, `append`, `edit`, `move`, `rename`, `copy`, `publish`, `delete`, `remove`) and a location in its arguments (`destination`, `path`, `file_path`, `uri` and the like). Creating a folder is not an artifact. A predicate in place of `true` reads only the calls it passes. `detectArtifact` is the same reading, for an app to call itself.

There is one artifact per location, whichever sources found it. A later write moves `action` (`created`, `updated`, `moved`, `deleted`) and `sizeBytes` on. A declared draft over a detection fills in the title and description and takes `source` over, and lands on a location that is the same once bare (`bareLocation`: `/work/a.md` and `file:///work/a.md` are `work/a.md`). A link takes over from either guess, and a declared draft over a link fills only what it left out. `source` is absent on a linked artifact; `artifactSource` reads it as `linked`. The result's `artifacts` say what each ended as, while the `artifact` event goes out once per location, carrying `source` and `action` where it was a guess.

## The app's artifact tool

What no call reports, such as a file written through a shell, only the model can name. Give it a tool of your own for that, and name it as `artifacts.tool`:

- The loop adds one line to the system prompt (`artifactToolPrompt`) saying what to record with it. It never calls the tool, and declares nothing of its own: the tool is yours, dispatched like any other, and its answer's `artifacts` say what to record.
- A name that is none of `tools` or `hostTools` is refused before the first request.
- Against a remote agent the line is the server's to write: the name goes in the progress field as `artifactTool`.

## For a loop of your own

A host that runs its own loop over a model (a coding agent, an SDK) keeps the same rules with `ArtifactLedger`: feed it each dispatch answer's `links` (`link`) and `artifacts` (`add`), and what your loop detects (`add` with a `detected` draft), under an `ArtifactFrom` naming the call. Each call that adds a location answers with the new artifact: send `artifactEvent(artifact)` to `onEvent`, and return `ledger.list()` as the result's `artifacts`.

## From a remote agent

A remote agent's server sends its own `artifact` events in its progress. Each is forwarded to `onEvent` as it is, and the server's own (not a nested run's) also count in the result's `artifacts`: a link stays a link, and a detected or declared one stays what the server said it was.
