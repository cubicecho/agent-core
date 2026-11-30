# Tool calls

How `runAgentLoop` runs the calls a model makes: what `dispatch` is handed and may answer, running calls together, deduplicating them, showing them, reading broken arguments, recovering calls written as text, and the ids they go under.

- [Dispatch](#dispatch)
- [Run calls together](#run-calls-together)
- [Repeats in one turn](#repeats-in-one-turn)
- [Show each call](#show-each-call)
- [End the exchange from a tool](#end-the-exchange-from-a-tool)
- [Pass on a server's logs](#pass-on-a-servers-logs)
- [Broken arguments](#broken-arguments)
- [Calls written as text](#calls-written-as-text)
- [Call ids](#call-ids)
- [One call per message](#one-call-per-message)

## Dispatch

`dispatch(call, signal, report)` runs one call. `call` is `{ id, name, args, raw, repaired }`: `args` is the parsed object and `raw` the model's own text.

It answers with a string, or a `ToolAnswer`:

| `ToolAnswer` | Is |
| --- | --- |
| `text` | all the model reads |
| `links` | what the call made, as MCP resource links ([artifacts](artifacts.md)) |
| `end` | `true` or `{ reason }` to end the exchange ([below](#end-the-exchange-from-a-tool)) |

- **What it throws, the model reads**, behind `Error: ` unless the message already opens with `error`. Chat completions has no `is_error` field, so a failure the text does not announce reads as an answer. `formatToolError` replaces that wording; the default is exported under the same name.
- A result is never empty: nothing is written as `(no output)`.
- Three kinds of call never reach it: `load_tools`, which the loop answers; a call whose arguments could not be read; and an identical repeat.
- A stop aborts the request in flight. Hand `signal` on to stop a tool part-way too.

`@cubicecho/agent-mcp-pool`'s `call(name, args, options)` fits inside one. Its third argument is an options object, not the signal:

```ts
import type { ToolCallReport, ToolDispatch } from '@cubicecho/agent-core';

interface Pool {
  call(
    name: string,
    args: Record<string, unknown>,
    options: { signal?: AbortSignal; servers?: readonly string[]; onLog?: ToolCallReport['log'] },
  ): Promise<string>;
}

export const through =
  (pool: Pool, servers?: readonly string[]): ToolDispatch =>
  ({ name, args }, signal, report) =>
    pool.call(name, args, { signal, servers, onLog: report.log });
```

## Run calls together

`parallel: false` (the default) runs a turn's calls one after another, and `true` runs them all together. A predicate runs consecutive calls it passes together, and each one it fails alone, as a barrier:

```
read A, read B, write C, read D, read E   ->   [A + B] -> C -> [D + E]
```

```ts
import { type AgentLoopOptions, runAgentLoop, type ToolCallRequest } from '@cubicecho/agent-core';

const READS = new Set(['read_file', 'list_files', 'search']);
const reads = (call: ToolCallRequest) => READS.has(call.name);

export const run = (options: AgentLoopOptions) => runAgentLoop({ ...options, parallel: reads, dedupeToolCalls: reads });
```

Results go into the transcript in the order asked. Inside a batch `onToolResult` and the events arrive as calls finish. The calls the loop answers itself are not put to the predicate and count as reads.

## Repeats in one turn

By default an identical call, the same name and arguments, is made once per turn and its answer handed to the repeat; two in flight share one call. **A tool that does something needs to opt out**, since two `send_email` calls are two emails: pass a predicate that fails it, or `dedupeToolCalls: false`.

Arguments are compared after repair, so `{'a': 1}` and `{"a": 1}` are one call, though key order still tells two apart. A call that threw is made again. The scope is the turn, because the file read a turn ago may since have been written.

## Show each call

`onToolCall` and `onToolResult` hear every call the model made, the ones `dispatch` never sees included, so an app can draw a card and fill it in:

```ts
import { type AgentLoopOptions, runAgentLoop } from '@cubicecho/agent-core';

export const run = (options: AgentLoopOptions, send: (card: object) => void) =>
  runAgentLoop({
    ...options,
    onToolCall: ({ id, name, args }) => send({ type: 'tool_use', id, name, input: args }),
    onToolResult: ({ id, ok, content }) => send({ type: 'tool_result', id, content, isError: !ok }),
  });
```

`args` is empty where they could not be read. A repeat gets a result of its own under its own id. `content` is the whole text the model reads; the `tool-call` and `tool-result` events carry the same `id` with `text` cut by `preview` to 2000 characters. Neither callback is awaited. A call stopped part-way gets no result, and one never run is not told. A handed-back call is told at the end of its turn ([handing calls back](hand-back.md)).

The result's `toolCalls` lists every call that was run as `{ id, name, ok }`.

## End the exchange from a tool

A tool whose call is the end of the job, such as handing off, answers with `end`. Aborting the signal from inside `dispatch` would be a failure instead.

```ts
import { type AgentLoopOptions, runAgentLoop } from '@cubicecho/agent-core';

export async function run(options: AgentLoopOptions): Promise<string> {
  const result = await runAgentLoop({
    ...options,
    dispatch: async (call, signal, report) =>
      call.name === 'hand_off'
        ? { text: 'Handed off. This run ends here.', end: { reason: String(call.args.to) } }
        : options.dispatch(call, signal, report),
  });
  return result.ended ? `handed off to ${result.ended.reason}` : result.turn.content;
}
```

The turn's other calls still run and are answered, whichever side of the end they were asked for on. No further request is sent, and the result has `ended`: `{ callId, name, reason }`. Where two calls end it, `ended` is the first in the order asked. An end in the last turn allowed resolves too.

Everything else is a finished exchange's, with `metrics.outcome` `ended`, and the `exchange-end` event carries the call. `turn` is the reply that made the call, so its `content` is often empty: the exchange's answer is what the ending tool took.

## Pass on a server's logs

`report.log(entry)` tells watchers of one message a server logged while a call ran, as a `server-log` event: `id` and `name` the call's, `level` the server's, `text` the data. The entry is MCP's `notifications/message` params, `{ level, logger?, data }`.

None of it reaches the transcript. A message heard after the call has answered is dropped. `runMetrics` counts `warning` as `serverWarnings`, and `error` and above as `serverErrors`.

## Broken arguments

Arguments go through `parseToolArguments`. JSON held in a string is opened, and single quotes, `True` and `None`, bare keys and trailing commas are repaired without touching what is inside a string. What still is not an object is a `ToolArgumentsError`, whose `kind` is `truncated` when the reply stopped at the ceiling (and the message tells the model so) and `malformed` otherwise. The model reads the message.

The transcript keeps the repaired JSON, and an unreadable call as `{}`, because a server that parses replayed arguments refuses the originals on every later request. `call.repaired` says reading took a repair.

## Calls written as text

A server whose tool-call parser was written for another template streams a call as plain text, and the exchange would end on it. A reply with no calls, some text, and tools to call is passed through `recoverToolCalls`, which finds:

- `<tool_call>` blocks (Hermes, Qwen, Qwen3-Coder's markup), `[TOOL_CALLS]` (Mistral, both spellings) and `<|python_tag|>` (Llama 3), after the last scratchpad closes;
- a reply that is only a JSON call, or holds one fenced one, naming a tool that exists.

Found calls run under ids of their own, the text is what is left, and a notice says so: the real fix is the server's parser. `recoverToolCalls: false` leaves such a reply as the answer.

## Call ids

Every id the loop makes up is nine characters from `[A-Za-z0-9]`, the strictest rule any server holds them to. A server's own id is kept as sent unless it is empty or the transcript already uses it, as a server that counts from zero on every turn does; it is then replaced once, before the message is stored, so the call and its result agree on every later request.

- `callIds: 'minted'` gives every call a minted id. Use it when you match answers to calls across exchanges: two exchanges with a server that counts from zero both hold a `call_0`.
- `mintCallId` takes the source of ids; `callIdMinter(seed)` gives a repeatable sequence for a test.
- `distinctCallIds` is the same check for an app with its own loop.

## One call per message

Llama 3.1 to 3.3's templates refuse an assistant message with several calls, and gpt-oss's HF template answers every result as the first. `singleCallMessages: true` on the config writes each call as a pair of its own and runs them one at a time, whatever `parallel` says:

```
assistant [A, B], tool A, tool B   ->   assistant [A], tool A, assistant [B], tool B
```

Every request also sends `parallel_tool_calls: false` beside its tools, and replays earlier messages split the same way. A server that refuses the field by name is sent none; an `extraBody` that sets it wins. `oneCallPerMessage` does the split for a stored transcript.

Without the option, the template's refusal (`only supports single tool-calls`) latches `multiCallMessages` off for that model, says so in a notice, and the request goes again split. The split is made as each call is written, so stored rows are already a transcript the model can be sent. `onMessage` hears the first piece with the reply and `written`, and the rest without.
