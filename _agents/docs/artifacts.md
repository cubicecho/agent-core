# Artifacts

How to list what an exchange's tool calls made: links a tool answers with, and the two guesses, declared by the model or detected from a call's arguments, that cover servers which send no links.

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

## Declared and detected

For servers that never send a link, `artifacts` turns on two guesses, each off by default:

```ts
import { type AgentLoopOptions, artifactSource, runAgentLoop } from '@cubicecho/agent-core';

export async function run(options: AgentLoopOptions): Promise<void> {
  const { artifacts } = await runAgentLoop({ ...options, artifacts: { declare: true, detect: true } });
  for (const artifact of artifacts) {
    console.log(artifactSource(artifact), artifact.action, artifact.link.uri, artifact.sizeBytes);
  }
}
```

- **`declare`** puts `record_artifact` (`RECORD_ARTIFACT_TOOL`) beside `hostTools` on every turn, in every mode, and the loop answers it. A declaration is believed only where some successful call in the exchange was given or answered with that location; otherwise the model reads a refusal. In a `parallel` batch it waits for the batch's other calls, so a write beside it counts.
- **`detect`** reads every successful call for the shape of a write: a verb at the front of the tool's own name (`write`, `create`, `save`, `upload`, `put`, `append`, `edit`, `move`, `rename`, `copy`, `publish`, `delete`, `remove`) and a location in its arguments (`destination`, `path`, `file_path`, `uri` and the like). Creating a folder is not an artifact. A predicate in place of `true` reads only the calls it passes. `detectArtifact` is the same reading, for an app to call itself.

There is one artifact per location, whichever sources found it. A later write moves `action` (`created`, `updated`, `moved`, `deleted`) and `sizeBytes` on. A declaration over a detection fills in the title and description and takes `source` over. A link takes over from either guess, and a declaration over a link fills only what it left out. `source` is absent on a linked artifact; `artifactSource` reads it as `linked`. The result's `artifacts` say what each ended as, while the `artifact` event goes out once per location.
