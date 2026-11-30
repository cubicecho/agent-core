# Common mistakes

The mistakes that fail silently or look like something else, each with what happens and the fix.

- [Expecting retries without `maxRetries`](#expecting-retries-without-maxretries)
- [Expecting the loop to find the context window](#expecting-the-loop-to-find-the-context-window)
- [Asking for compaction without a compaction task](#asking-for-compaction-without-a-compaction-task)
- [On-demand discovery with no catalogue](#on-demand-discovery-with-no-catalogue)
- [Deduplicating a tool that does something](#deduplicating-a-tool-that-does-something)
- [Waiting for a `done` the loop never sends](#waiting-for-a-done-the-loop-never-sends)
- [Watching without a signal](#watching-without-a-signal)
- [Catching `AgentLoopError` for everything](#catching-agentlooperror-for-everything)
- [Not reading `finishReason`](#not-reading-finishreason)
- [Dropping the hook context from past questions](#dropping-the-hook-context-from-past-questions)
- [Trusting `askJson`'s type](#trusting-askjsons-type)
- [Truthiness on `legacyTokenLimit`](#truthiness-on-legacytokenlimit)
- [A document's key](#a-documents-key)
- [Expecting the loop to apply `servers`](#expecting-the-loop-to-apply-servers)
- [`tools.servers: []` as "inherit"](#toolsservers--as-inherit)
- [Zero as "inherit"](#zero-as-inherit)
- [`-1` in a document](#-1-in-a-document)
- [An empty prompt part](#an-empty-prompt-part)
- [Overriding a locked field](#overriding-a-locked-field)
- [`requires` without `understands`](#requires-without-understands)
- [A top-level call beside a runtime](#a-top-level-call-beside-a-runtime)
- [A new `fetch` per run](#a-new-fetch-per-run)

## Expecting retries without `maxRetries`

The pooled client is made with the SDK's own retries off, and an absent `maxRetries` is none. One dropped connection or 429 fails the exchange. Side tasks are the exception: they retry twice.

```ts
export const retry = { maxRetries: 3, loadingTimeoutSeconds: 120 };
```

## Expecting the loop to find the context window

With `contextLength` absent or zero there is no size guard, and `prune` and `compact` do nothing, with no notice. A value under 8192 does not arm the guard either. The loop never asks the server; ask it once:

```ts
import { type AgentLoopOptions, contextLimitFor } from '@cubicecho/agent-core';

export async function sized(config: AgentLoopOptions['config']): Promise<AgentLoopOptions['config']> {
  return { ...config, contextLength: await contextLimitFor(config, config.contextLength) };
}
```

On Ollama state the number yourself: it reports none, and truncates an over-long prompt without saying so.

## Asking for compaction without a compaction task

`compact: true` writes the summary with `config.tasks.compaction` and never falls back to the main model. Without that task nothing is compacted and nothing says so. `preselect: true` does fall back.

```ts
export const tasks = {
  compaction: { model: 'qwen3-1.7b', endpoint: { baseUrl: 'http://localhost:8080/v1', apiKey: '' } },
};
```

## On-demand discovery with no catalogue

`toolDiscovery: 'ondemand'` or `'proxy'` without `catalog` (or with an empty one) is eager: every definition goes out on every request, with no notice. Pass `catalog` beside `tools` ([tool discovery](tool-discovery.md#choose-a-mode)).

## Deduplicating a tool that does something

Two identical calls in one turn are made once by default, so a model asking for two identical emails sends one. Pass a predicate that only reads pass:

```ts
import type { ToolCallRequest } from '@cubicecho/agent-core';

export const dedupeToolCalls = (call: ToolCallRequest) => call.name.startsWith('read_');
```

## Waiting for a `done` the loop never sends

`runAgentLoop` ends with `exchange-end`. `watch` ends on `done`, which only your app sends, because a run may hold several exchanges. Without it every watcher hangs and the run is kept for 30 minutes.

```ts
import { emit, RunEventKind } from '@cubicecho/agent-core';

emit('run-1', { kind: RunEventKind.Done, ok: true });
```

## Watching without a signal

While `watch` waits for the next event, `return()` on its iterator settles only when one arrives, and a run id that never emits waits for ever. Pass the request's signal: `watch(runId, request.signal)`.

## Catching `AgentLoopError` for everything

An overflow is an `AgentLoopOverflow`, which is a `ContextOverflow` and not an `AgentLoopError`. A stop is an `AgentLoopError` around the signal's reason, not the reason itself. Use `failedRun` to read the exchange off any of them, and the signal to recognise a stop:

```ts
import { ContextOverflow, failedRun } from '@cubicecho/agent-core';

export function why(error: unknown, signal: AbortSignal): string {
  const spent = failedRun(error)?.usage.totalTokens ?? 0;
  if (signal.aborted) {
    return `stopped after ${spent} tokens`;
  }
  return error instanceof ContextOverflow ? 'too big' : `failed: ${String(error)}`;
}
```

## Not reading `finishReason`

A reply cut off at `maxTokens` comes back whole in shape and short in text. `ask` returns only the text. Read `turn.finishReason`, `metrics.outcome` (`truncated`), or use `askReply`.

## Dropping the hook context from past questions

The context a hook injected is not in `messages`. A question sent with it once and bare the next time is a different prompt, so the server's prefix cache is lost on every exchange. Store `result.context` and `result.preface`, and put them back with `withContext` ([hooks](hooks.md#keep-the-context-on-past-questions)).

## Trusting `askJson`'s type

`askJson<T>` parses and does not validate. A server that ignored the schema can hand back any JSON. Check the result.

## Truthiness on `legacyTokenLimit`

`model?.legacyTokenLimit ? max_tokens : max_completion_tokens` sends the newer spelling when no model was named, which older models and llama.cpp reject. Compare with `=== false`, or use `buildBody`.

## A document's key

`resolveAgentSpec` always gives `apiKey: ""`, which is sent as a placeholder. A local server ignores it and a hosted one answers 401. Apply `resolveApiKey` to the resolved config, and pass the agent as `taskCall`'s third argument ([agent documents](agent-spec.md#run-a-document)).

## Expecting the loop to apply `servers`

`runAgentLoop` does not read a resolved agent's `servers`, `hooks` or `lockedFields`. An agent scoped to one server reaches every tool you pass. Filter `tools` and `catalog`, and refuse the rest in `dispatch`.

## `tools.servers: []` as "inherit"

Absent is every server the app offers. `[]` is none. A layer above replaces the list whole rather than adding to it, so leave the field out to inherit.

## Zero as "inherit"

`0` and `""` are values. `maxTokens: 0` overrides the layer below and sends no ceiling; `temperature: 0` is zero. Only an absent field, or `null` in a parsed document, falls through. Map a marker column with `defineSpecColumns` and its `inherit`.

## `-1` in a document

`parseSpec` drops a number under its minimum with a warning, so `maxTokens: -1` falls through to the layer below rather than meaning "no limit". Write `0`.

## An empty prompt part

`content: ""` deletes the part a layer below contributed, and every part that extends or replaces it. It does not leave an empty section. An app's own empty part is dropped without a notice.

## Overriding a locked field

A layer above that sets a locked field is ignored by `resolveAgentSpec` with no error. Call `checkLockedFields(agent, fields)` on what an app sent first.

## `requires` without `understands`

`parseSpec(document)` accepts any `requires`. An agent that must not run without its sandbox runs without it. Pass `understands`, as `[]` when the app understands none.

```ts
import { parseSpec } from '@cubicecho/agent-core/spec';

const { errors } = parseSpec(
  { spec: 'cubicecho.agent/2', requires: ['com.example.sandbox'] },
  { understands: [] },
);
console.log(errors); // one, naming the requirement
```

## A top-level call beside a runtime

A handler that calls the top-level `watch` or `emit` for a run started by `runtime.runAgentLoop` is on another bus and hears nothing. Call `runtime.watch` and `runtime.emit`.

## A new `fetch` per run

Clients, listings and refusals are kept per `fetch` function. `config: { ...row, fetch: (...args) => forward(...args) }` makes a new one each time, so each run builds a client and learns every refusal again. Keep one function.
