# Process state

What the package remembers between runs, how to bound it, forget it, save it across a restart, and give a tenant or a test a runtime of its own.

- [What is kept](#what-is-kept)
- [Bound the client pool](#bound-the-client-pool)
- [Forget refusals](#forget-refusals)
- [Keep refusals across a restart](#keep-refusals-across-a-restart)
- [A runtime of its own](#a-runtime-of-its-own)
- [Key your own state](#key-your-own-state)

## What is kept

| Kept | Keyed on | Reset by |
| --- | --- | --- |
| `OpenAI` clients, model listings, served windows and slot counts | the model server (clients also by request timeout) | `resetClients` |
| refusals of a server and its models | the model server | `resetCapabilities` |
| the no-thinking hints models refused | with the refusals | `resetHints`, leaving the rest |
| characters per token | the model server's refusals, and the model | `resetCalibration` |
| which session holds which llama.cpp slot | base URL and model alone | `resetSlots` |
| runs on the event bus | the run id | `resetEvents` |
| hook budget and preface | nothing | `resetHooks` |

`resetAll` clears all of it. A model server is its base URL (as `normalizeBaseUrl` compares them), its key, and its `fetch`.

**It is keyed per deployment, not per request.** What belongs here is a server an operator configured. An app that mints an API key per user gives each one a client, a connection pool and refusals of its own; use a runtime per tenant instead.

## Bound the client pool

The pool is a 32-entry LRU. An evicted client costs its connection pool and nothing else. A model missing from a listing, and a served window or slot count, is believed for 30 seconds.

```ts
import { configureClients } from '@cubicecho/agent-core';

configureClients({ maxClients: 256, listingMissMs: 2_000 });
```

A field left out, or given anything that is not a number above zero, keeps what it has. Lowering `maxClients` evicts the global `fetch`'s pool down to it at once; the pool of a `fetch` of your own shrinks at its next new client. `resetClients` puts the defaults back.

## Forget refusals

Nothing unlatches on its own. A server upgraded behind the same URL keeps being sent the lesser request until something forgets:

```ts
import { expireCapabilities, resetCapabilities } from '@cubicecho/agent-core';

const row = { baseUrl: 'http://localhost:8080/v1', apiKey: '' };
resetCapabilities(row); // this server changed: a saved row, a new build string
expireCapabilities(6 * 60 * 60_000); // any server first met six hours ago or more
```

`resetCapabilities(server)` clears that one, through its own `fetch`, and returns whether there was anything to forget; with no argument it clears every one. `expireCapabilities` returns how many it dropped. Neither probes: the next request carries the field again. A server's age is when it was first met, not when a flag latched, and nothing calls `expireCapabilities` on a timer.

## Keep refusals across a restart

Without this, every restart spends one refused request per server and model learning the same facts.

```ts
import { readFile, writeFile } from 'node:fs/promises';
import { exportCapabilities, importCapabilities } from '@cubicecho/agent-core';

export async function load(path: string): Promise<boolean> {
  return importCapabilities(JSON.parse(await readFile(path, 'utf8'))); // false: another version
}

export const save = (path: string) => writeFile(path, JSON.stringify(exportCapabilities()));
```

- A snapshot names servers by `endpointId`, a SHA-256 digest, so it holds no key.
- It holds the refusals of servers reached through the global `fetch`. Pass an endpoint with a `fetch` to both functions for those learned through it.
- Importing merges and only latches off, and takes the older of two ages. Decide how old is too old from `savedAt`.
- The measured characters per token are not in it.

## A runtime of its own

`createRuntime` makes another set of everything above, with the functions that use it as methods of the same names and signatures. Use one per tenant, or one per test so tests run in parallel with no `resetAll`.

```ts
import { createRuntime, emit, type AgentLoopOptions } from '@cubicecho/agent-core';

const runtime = createRuntime({ clients: { maxClients: 8 }, events: { maxEvents: 200 } });

export async function run(runId: string, options: AgentLoopOptions) {
  const result = await runtime.runAgentLoop({
    ...options,
    onEvent: (event) => emit(runId, event), // inside the loop, so this is the runtime's bus
  });
  runtime.emit(runId, { kind: 'done', ok: true }); // outside it, so name the runtime
  return result.turn.content;
}

export const watch = (runId: string, signal: AbortSignal) => runtime.watch(runId, signal);
```

- The runtime travels by `AsyncLocalStorage`. Top-level functions called under a method, across every `await`, in `dispatch`, a hook or `onEvent`, use it. `runtime.run(fn)` does the same for code that calls the top-level functions itself.
- **Outside a method or `run`, a top-level function is the default runtime's.** A request handler that watches a runtime's run calls `runtime.watch`.
- What a method hands back keeps its runtime: the iterator from `runtime.watch`, the function from `runtime.summariser`.
- `askReply` is not a method. Call it as `runtime.run(() => askReply(...))`.
- A new runtime starts from the package's defaults plus what it was given, not from what `configureClients` and the others set. Nothing needs closing. `defaultRuntime` is the process's own as an object.
- The caches of `sanitizeTools`, `relaxTools` and `requestTokens` stay process-wide: they are keyed on your own objects and hold nothing of a tenant's.

## Key your own state

Key state per model server on `endpointKey(config)` rather than rebuilding the string. It holds the key in the clear; `endpointId` is its digest, safe to write down.
