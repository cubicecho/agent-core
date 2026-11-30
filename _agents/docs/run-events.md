# Run events

How to show a run while it happens and add up what it cost: the in-memory event bus, the events an exchange sends, what each turn reports, `runMetrics`, and showing one run inside another.

- [Emit and watch](#emit-and-watch)
- [What an exchange sends](#what-an-exchange-sends)
- [What each turn reports](#what-each-turn-reports)
- [Add a run up](#add-a-run-up)
- [What the bus keeps](#what-the-bus-keeps)
- [Number events yourself](#number-events-yourself)
- [A run inside a call](#a-run-inside-a-call)

## Emit and watch

The loop tells `onEvent`. Nothing reaches the bus until you `emit` it, and **`done` is yours to send: the loop never sends it**, because a run may hold several exchanges.

```ts
import { type AgentLoopOptions, emit, RunEventKind, runAgentLoop, watch } from '@cubicecho/agent-core';

export async function run(runId: string, options: AgentLoopOptions): Promise<void> {
  try {
    await runAgentLoop({ ...options, onEvent: (event) => emit(runId, event) });
    emit(runId, { kind: RunEventKind.Done, ok: true });
  } catch (error) {
    emit(runId, { kind: RunEventKind.Done, ok: false, text: String(error) });
  }
}

export async function show(runId: string, signal: AbortSignal): Promise<void> {
  for await (const event of watch(runId, signal)) {
    console.log(event.seq, event.kind, event.name, event.text);
  }
}
```

- `watch` replays what the run has emitted, then yields what happens next until `done`. A `wait` is not an end.
- **Pass a signal** for anything that can go away first. Returning the generator is no substitute: it is suspended at an `await`, so a `return()` queues behind the next event. A watcher stuck there also holds its run's backlog past every deadline.
- `emit` assigns `seq`, a per-run counter from 1. Order and de-duplicate on it.
- A watcher that falls behind loses the oldest events, at about 1000 queued, and is told once, as a `notice` carrying the `seq` immediately before the event that follows it.
- `history(runId)` reads without subscribing, `fold(events)` collapses a token stream into blocks for display, and `endRun(runId)` drops a run's buffer, sending any watcher `done` first.

## What an exchange sends

`exchange` first and `exchange-end` last, on every way out. The end carries `outcome`, and the call that ended it (`id`, `name`, the reason as `text`) or the handed-back ids in `pending`. A failure's is sent just before the loop throws, with `outcome` `failed`, or `stopped` where your signal aborted, and the message as `text`.

Between them: `turn`, `thinking`, `output`, `tool-call`, `tool-result`, `usage`, `notice`, `input`, `artifact`, `server-log`, `elicit`, `elicit-answer` and `wait`. `RunEventKind` names them all, with `decision` for an app's own use.

Pass `exchange: 'triage'` and that name is on the start and on every event that names none, so a watcher can group a run of several exchanges and `fold` never joins text across two.

## What each turn reports

Every turn ends in a `usage` event, whether or not the server reported tokens. Its totals are the exchange's so far, in the spelling `result.usage` and a failure's `usage` share: `promptTokens`, `completionTokens`, `totalTokens`, `cachedTokens` and `cacheReported`. **A `cachedTokens` of zero is a miss only where `cacheReported` is true.** `reportsCache` asks the same of one turn's usage.

Its `turn` is that turn's own usage ([one request](one-request.md#read-the-reply)) with `finishReason` and `contextLength`, and what only the loop knows:

| Field | Is |
| --- | --- |
| `toolsDeclared`, `toolSchemaTokens` | the tool block it sent |
| `context` | the request cut by `contextTokens` ([sizing requests](sizing-requests.md#what-is-filling-the-window)) |
| `cacheExpected` | from the second request on, the previous prompt plus its reply |
| `cacheBroken` | where a cache count was reported, a hit short of 90% of the previous prompt |
| `cacheBreakReason` | `tools-changed`, `system-changed`, `history-rewritten`, or `none-known` where the request only appended, which points at the server |
| `pinned` | with a session on a server with slots, whether the turn held one |

To cut a request some other way, measure it yourself. `onRequest` is called once a turn, before the request goes out, and is for reading:

```ts
import { type AgentLoopOptions, messageTokens, runAgentLoop } from '@cubicecho/agent-core';

export const run = (options: AgentLoopOptions) =>
  runAgentLoop({
    ...options,
    onRequest: ({ messages, tools, turn }) => {
      const tokens = messages.reduce((total, message) => total + messageTokens(message), 0);
      console.log(`turn ${turn}: ${messages.length} messages, about ${tokens} tokens, ${tools.length} tools`);
    },
  });
```

It reports the request as first built. A refusal's lesser body and a continuation's longer one are not reported.

## Add a run up

`runMetrics(events)` adds a run up from its events: tokens, cache hits and breaks by reason, prefill, decode and tool time, the slowest turn, mean time to first token, the largest prompt against its window, turns cut off, tool errors by name, what `load_tools` resolved to, server warnings, and an `outcome`. The loop returns its own exchange's as `metrics`.

```ts
import { history, runMetrics } from '@cubicecho/agent-core';

const metrics = runMetrics(history('run-1'), { contextLength: 32768 });
console.log(metrics.exchanges, metrics.turns, metrics.cacheHitRatio, metrics.outcome);
```

Counts are always present; every other field is absent where no turn reported what it is made of. An app that runs one loop per stage gets the whole run from `runMetrics` over all the loops' events. `outcome` is the last `exchange-end`'s, or `failed` where your `done` was not ok and that exchange had not already failed or stopped, and is absent while an exchange is going. Whether the app compacted is not in the events. Nested events are left out.

The bus keeps at most about 1000 events a run, so metrics for a long one come from events you stored, not from `history`.

## What the bus keeps

| Setting | Default | Is |
| --- | --- | --- |
| `maxEvents` | 1000 | events a run keeps for a late watcher |
| `trimSlack` | 256 | how far past that it runs before trimming |
| `retainMs` | a minute | a finished run |
| `retainUnendedMs` | 30 minutes | a run that has not said `done` |
| `retainWaitingMs` | a day | a run whose last event is `wait` |

```ts
import { configureEvents } from '@cubicecho/agent-core';

configureEvents({ maxEvents: 200, retainUnendedMs: 2 * 60 * 60_000 }); // tool calls that take an hour
```

**Keep `retainUnendedMs` longer than your slowest tool call.** A run inside one looks abandoned, and the next `emit` after a reap restarts `seq`, which a reconnecting client discards as seen. A field left out, or given anything that is not a number above zero, keeps what it had. `resetEvents` puts the defaults back. The bus is one per process, or per [runtime](process-state.md#a-runtime-of-its-own).

## Number events yourself

An app that stores a run's events and can outlive the process makes each with `stamp`, which is what `emit` does too:

```ts
import { type RunEvent, type RunEventInput, stamp } from '@cubicecho/agent-core';

export const numbered = (input: RunEventInput, runId: string, lastSeq: number): RunEvent =>
  stamp(input, runId, lastSeq + 1, Date.now()); // an `at` on the input wins
```

The empty defaults go under what the input says, and the run id and sequence over it.

## A run inside a call

A tool call can itself be a run. Republish its events on the outer run with `nestEvent`, which drops the inner `runId` and `seq` and puts `{ runId, callId }` at the front of `via`:

```ts
import { emit, nestEvent, watch } from '@cubicecho/agent-core';

export async function showInside(parentRunId: string, callId: string, childRunId: string, signal: AbortSignal) {
  for await (const event of watch(childRunId, signal)) {
    emit(parentRunId, nestEvent(event, { runId: childRunId, callId }));
  }
}
```

`via` lists the hops outermost first, and `isNested` says whether there are any. A nested event is shown, not acted on: its `done` ends no watcher, its `wait` and `done` do not move the outer run's retention, `fold` never joins its text to another run's, and `runMetrics` leaves it out.
