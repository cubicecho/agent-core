# Agent documents

How to store an agent as a versioned JSON document, parse one safely, layer several into a config, run it, let an app add to its prompt, lock request fields, import and export without credentials, and map a database row onto a document.

- [A document](#a-document)
- [Parse](#parse)
- [Resolve layers](#resolve-layers)
- [Run a document](#run-a-document)
- [Prompt parts](#prompt-parts)
- [An app's own parts](#an-apps-own-parts)
- [Lock fields](#lock-fields)
- [Credentials and bundles](#credentials-and-bundles)
- [Map a database row](#map-a-database-row)
- [The full format](#the-full-format)

Import from `@cubicecho/agent-core/spec` in a browser: it needs nothing from Node.

## A document

Every section is optional but the `spec` token:

```json
{
  "spec": "cubicecho.agent/2",
  "id": "reviewer",
  "name": "Code reviewer",
  "endpoint": { "baseUrl": "http://localhost:8080/v1", "requestTimeoutSeconds": 60 },
  "model": { "model": "qwen3", "temperature": 0.2, "contextLength": 32768, "extraBody": { "top_k": 20 } },
  "prompt": [{ "role": "system", "name": "identity", "content": "You review code." }],
  "promptLayout": "markdown",
  "tools": { "discovery": "ondemand", "maxIterations": 20, "servers": ["files"] },
  "retry": { "maxRetries": 2 },
  "tasks": { "compaction": { "model": "qwen3-1.7b" } },
  "hooks": [{ "id": "recall", "on": "beforeExchange", "server": "memory", "tool": "search", "inject": true }],
  "extensions": { "com.example.app": { "colour": "red" } },
  "requires": []
}
```

`extensions` is never validated beyond being an object. Task keys are free; `AGENT_TASKS` lists the ones this package names.

## Parse

```ts
import { parseSpec, upgradeSpec } from '@cubicecho/agent-core/spec';

export function read(text: string) {
  // A version 1 document becomes version 2; anything else comes back as it was.
  const { document } = upgradeSpec(JSON.parse(text));
  const { spec, errors, warnings } = parseSpec(document, { understands: ['com.example.sandbox'] });
  for (const warning of warnings) {
    console.warn(warning); // `path: what is wrong`
  }
  if (!spec) {
    throw new Error(errors.join('\n'));
  }
  return spec;
}
```

Every problem is reported at once. A document is refused (`spec` is `null`) only when:

- it is not an object, or its `spec` token is missing or of another major version;
- `prompt`, `hooks` or `requires` is not an array, `tasks` is not an object, or `model.lockedFields` is not an array;
- a `requires` entry is not a string, or **is not in `understands`. Without `understands`, every `requires` passes unread**, so pass it, even as `[]`;
- a prompt part's name has `app` as its first word, which only an app's parts may have;
- `model.lockedFields` names `model`, `messages`, `stream` or `tools`.

Everything else is dropped with a warning. **An out-of-range number is dropped, never clamped**, so it falls back to the layer below: every number has a minimum of zero (`tools.maxIterations` one), and temperature a maximum of two. An unknown top-level key is kept and carried through.

## Resolve layers

`resolveAgentSpec(layers)` takes documents weakest first, such as settings, then the agent, then a task, and returns the flat `ResolvedAgent` the loop takes. It always succeeds: what no layer set comes from `AGENT_DEFAULTS`.

**Absent inherits, and nothing else does.** `0`, `""` and `[]` are values that override the layer below. `null` reads as absent when parsed.

| Field | Merges |
| --- | --- |
| scalars, `endpoint`, `retry`, `promptLayout` | the last layer that has the key |
| `model.extraBody`, `extensions`, a task's `extraBody` | by top-level key |
| `prompt` | by part name ([below](#prompt-parts)) |
| `hooks`, `bundle.mcpServers` | by id: different ids stack, the same id is laid over |
| `tasks` | by key; `model: ""` declines a task a layer below configured |
| `tools.servers` | replaced whole |
| `requires`, `model.lockedFields` | union |

`tools.servers` has three answers: absent is every server the app offers, `[]` is none, and a list is exactly those.

## Run a document

```ts
import { type AgentSpec, resolveAgentSpec, resolveApiKey, runAgentLoop, type ToolDispatch } from '@cubicecho/agent-core';

const settings = {
  baseUrl: 'https://api.openai.com/v1',
  apiKey: process.env.OPENAI_API_KEY ?? '',
};

export function ask(layers: AgentSpec[], question: string, dispatch: ToolDispatch) {
  const agent = resolveAgentSpec(layers);
  return runAgentLoop({
    // The resolved key is always "". Without this line a hosted server answers 401.
    config: { ...agent, apiKey: resolveApiKey({ baseUrl: agent.baseUrl }, settings) },
    systemPrompt: agent.prompt, // the parts, so the loop writes them in the agent's layout
    messages: [{ role: 'user', content: question }],
    dispatch,
  });
}
```

`agent.systemPrompt` is the same parts joined as plain text, for an app that wants one string. **The loop reads only what is in its options.** These parts of a resolved agent are yours to apply:

| Resolved | Apply it by |
| --- | --- |
| `servers` | giving the loop only those servers' `tools` and `catalog`, and refusing the rest in `dispatch` |
| `hooks` | running them in your `HookRunner` ([hooks](hooks.md)) |
| `mcpServers` | connecting them, if you parsed with `bundle: true` |
| `tasks` | `preselect: true`, `compact: true` and `taskCall` ([side tasks](side-tasks.md#settings-per-task)) |
| `lockedFields` | `checkLockedFields` on what an app sent |

## Prompt parts

A part is written like a chat message: `{ role, name, content }`, with `role` `system` or `developer`. Across layers:

- a new name adds a part, after those already there;
- the same name with no `mode` overwrites the part in the place it first had;
- the same name with `mode: "extend"` or `"replace"` adds a part of its own, `<name>_2`, marked as adding to that part or taking its place;
- **`content: ""` deletes the part**, and every part marked against it. It does not leave an empty section.

`promptLayout` writes them as `plain` text (the default), under `markdown` headings, or in `xml` tags, with every content fenced so it cannot open or close a section. `allowedModes` says which modes an app may use on a part, and absent means `extend` only.

## An app's own parts

An app using an agent it did not write adds its own parts in the request's `agent_core.prompt`, which the loop reads from `extraBody`:

```ts
import { type ResolvedAgent, runAgentLoop, type ToolDispatch } from '@cubicecho/agent-core';

export const ask = (agent: ResolvedAgent, question: string, dispatch: ToolDispatch) =>
  runAgentLoop({
    config: {
      ...agent,
      extraBody: {
        ...agent.extraBody,
        agent_core: { prompt: [{ role: 'system', name: 'lane', content: 'You work on ticket 42.' }] },
      },
    },
    systemPrompt: agent.prompt,
    messages: [{ role: 'user', content: question }],
    dispatch,
  });
```

For a model that is not an agent the loop takes `agent_core` out of the body and stacks the parts itself (`stackAppParts`). Each is named with `app_` in front, never touches the agent's part of that name, and uses a `mode` only where the agent's part allows it; otherwise it is dropped with a notice. An empty one is dropped without a notice. The conversation's leading `system` and `developer` messages become `app_system`, written last, after the server instructions and the catalogue. In `markdown` and `xml` a sentence says the agent's words win. To [a remote agent](remote-agents.md), `agent_core` is sent through.

## Lock fields

`model.lockedFields` lists the request fields no layer above may change, by wire name: `temperature`, `max_tokens`, `reasoning_effort`, or any `extraBody` key such as `seed`. Nothing is locked unless listed, locks union across layers, and a layer above cannot unlock.

**Resolving drops an override silently**, so a host that takes fields from an app checks them first:

```ts
import { checkLockedFields, type ResolvedAgent } from '@cubicecho/agent-core/spec';

export function accepted(agent: ResolvedAgent, requested: Record<string, unknown>) {
  // Throws a LockedFieldsError naming each field. With `onLocked: "drop"` it drops them and warns.
  const { fields, warnings } = checkLockedFields(agent, requested, { onLocked: 'drop' });
  for (const warning of warnings) {
    console.warn(warning);
  }
  return fields;
}
```

A field sent as `null` sets nothing and is never named. `max_tokens` and `max_completion_tokens` are one lock.

## Credentials and bundles

A document carries no credential at any depth: an `apiKey` is dropped with a warning, and a `${VAR}` is kept as the literal it is. Resolving gives `apiKey: ""`, so a document naming somebody else's server cannot make your app send its own key there.

`bundle.mcpServers` is read only under `parseSpec(document, { bundle: true })`, because a bundled server is a command line and importing one is running a program.

`exportSpec(spec)` strips each bundled server's `env` and `headers`. A pasted config may hold a secret elsewhere, so ask before calling a file safe to share:

```ts
import { type AgentSpec, exportSpec, findSpecSecrets } from '@cubicecho/agent-core/spec';

export function share(spec: AgentSpec): string {
  const out = exportSpec(spec);
  for (const { path, server, sign } of findSpecSecrets(out)) {
    console.warn(`${server}: ${path} may hold a credential (${sign})`);
  }
  return JSON.stringify(out, null, 2);
}
```

A hint is a place and a reason (`SecretSign`), never the value, and a guess in both directions: a credential in a positional argument with no telling prefix is missed, and a flag called `--keyboard` is named.

## Map a database row

A document spells "inherit" by leaving the field out, and a row cannot, so it stores a marker: `""`, `-1`, the word `inherit`, or `null`. `defineSpecColumns` maps the columns both ways:

```ts
import { defineSpecColumns } from '@cubicecho/agent-core/spec/columns';
import { parseSpec, resolveAgentSpec } from '@cubicecho/agent-core/spec';

interface AgentRow {
  model: string;
  maxTokens: number;
  temperature: number | null;
  toolDiscovery: 'inherit' | 'eager' | 'ondemand' | 'proxy';
  identity: string;
  compactionModel: string;
}

const columns = defineSpecColumns<AgentRow>(
  {
    model: { path: 'model.model', inherit: '' },
    maxTokens: { path: 'model.maxTokens', inherit: -1 },
    temperature: { path: 'model.temperature', inherit: null },
    toolDiscovery: { path: 'tools.discovery', inherit: 'inherit' },
    identity: { path: 'prompt.identity', inherit: '' },
    compactionModel: { path: 'tasks.compaction.model', inherit: '' },
  },
  { handled: ['bundle', 'tools.servers'] }, // read by hand, so never reported as dropped
);

export const resolve = (settings: AgentRow, agent: AgentRow) =>
  resolveAgentSpec([columns.toLayer(settings), columns.toLayer(agent)]);

export function importRow(document: unknown) {
  const { spec } = parseSpec(document);
  // `dropped` is what the document says that the row will not keep: [{ path, value, column? }].
  return spec && { row: columns.fromLayer(spec), dropped: columns.dropped(spec) };
}
```

- A column that does not exist, a marker of the wrong type and a path the format lacks are type errors, as are two columns writing one field at run time.
- A column with no `inherit` says every value it holds, which is an app's bottom layer. `null` and `undefined` are absent whatever the marker.
- `toSpec` and `fromSpec` convert a column that stores something other than its field. Either returning `undefined` says nothing, which is how a marker that is a range is spelled and how a column refuses a value.
- `prompt.<name>` is one part's content. An extension's path is segments: `['extensions', 'com.example.app', 'colour']`.

## The full format

The design, with every field and the reasoning, is in [agent-spec-v2.md](https://github.com/cubicecho/agent-core/blob/main/docs/agent-spec-v2.md) and [agent-prompt-spec-v2.md](https://github.com/cubicecho/agent-core/blob/main/docs/agent-prompt-spec-v2.md). [agent-spec-v1.md](https://github.com/cubicecho/agent-core/blob/main/docs/agent-spec-v1.md) is the version before, and [prompt-implementations.md](https://github.com/cubicecho/agent-core/blob/main/docs/prompt-implementations.md) compares how each app prompts. What the parser does is above.
