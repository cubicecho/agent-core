# The agent loop

How `runAgentLoop` runs one exchange: its turns, the callbacks an app hears, storing the transcript, input that arrives while it runs, replies that go wrong, and what it throws.

- [One exchange](#one-exchange)
- [Carry a conversation on](#carry-a-conversation-on)
- [Store each message](#store-each-message)
- [Failures](#failures)
- [Input while it runs](#input-while-it-runs)
- [Empty and cut-off replies](#empty-and-cut-off-replies)
- [Change the transcript between turns](#change-the-transcript-between-turns)
- [Keep a llama.cpp slot warm](#keep-a-llamacpp-slot-warm)

## One exchange

An exchange is one question and the turns that answer it. Each turn is one `runTurn` with the body from `buildBody`, then the turn's tool calls, until a reply asks for no tools. [The smallest loop](01-install.md#the-smallest-loop) is a complete one.

`config` is `Endpoint` and `ModelParams`, plus:

| Field | Absent means |
| --- | --- |
| `maxToolIterations` | required: how many turns before `ToolIterationLimit` is thrown |
| `maxRetries` | no retries of a lost request |
| `contextLength` | no size guard, and `compact` and `prune` do nothing. The loop never looks it up |
| `toolDiscovery` | `'eager'`: every tool on every request |
| `loadingTimeoutSeconds` | two minutes for a model that says it is loading |
| `tasks`, `toolSelectModel` | no side-task settings ([side tasks](side-tasks.md#tasks-the-loop-runs-itself)) |
| `promptLayout` | `'plain'` |

`systemPrompt` is a string, used as it is, or a resolved agent's `prompt` parts ([agent documents](agent-spec.md#run-a-document)). An app's leading `system` messages are merged with it into one, because some chat templates refuse a second. A `system` message further down the transcript is sent where the app put it.

The result holds `turn` (the last reply), `messages`, `usage`, `toolCalls`, `artifacts`, `loaded`, `used`, `preselected`, `context`, `preface`, `notes`, `afterExchange`, `metrics`, `ledger`, and where they apply `ended`, `pending` and `remoteRunId`. `metrics.outcome` is always set: `answered`, `truncated`, `filtered`, `ended` or `waiting`.

| Callback | Hears | Awaited |
| --- | --- | --- |
| `onEvent` | everything, as [run events](run-events.md) | no |
| `onMessage` | each message as it joins the transcript | yes |
| `onTurn` | each reply, before its tools run | no |
| `onToolCall`, `onToolResult` | every call and its whole answer | no |
| `onRequest` | each turn's request as first built; read only | no, and what it throws ends the exchange |

## Carry a conversation on

`messages` is not written to. The result's `messages` is the same transcript plus what the exchange added, with no system prompt, so pass it back with the next question on the end:

```ts
import { type AgentLoopOptions, type AgentLoopResult, runAgentLoop } from '@cubicecho/agent-core';

export interface Conversation {
  messages: AgentLoopOptions['messages'];
  ledger: AgentLoopResult['ledger'];
  loaded: string[];
}

export async function answer(
  conversation: Conversation,
  question: string,
  options: Pick<AgentLoopOptions, 'config' | 'tools' | 'dispatch' | 'signal' | 'onEvent'>,
): Promise<string> {
  const result = await runAgentLoop({
    ...options,
    messages: [...conversation.messages, { role: 'user', content: question }],
    ledger: conversation.ledger, // what earlier requests cost
    loaded: conversation.loaded, // tools loaded on demand
  });
  conversation.messages = result.messages;
  conversation.ledger = result.ledger;
  conversation.loaded = result.loaded;
  return result.turn.content;
}
```

With hooks, also keep `context` and `preface` beside the question ([hooks](hooks.md#keep-the-context-on-past-questions)). Bound `loaded` with `carryOver` ([tool discovery](tool-discovery.md#carry-loaded-tools)).

## Store each message

An app that stores a row per message gets each one as the loop appends it. `onMessage` is awaited, so the row is written before the tools run and before the next request.

```ts
import { type AgentLoopOptions, ContextOverflow, failedRun, runAgentLoop, ToolIterationLimit } from '@cubicecho/agent-core';

type Message = AgentLoopOptions['messages'][number];

export async function run(
  options: Omit<AgentLoopOptions, 'onMessage'>,
  store: { add(message: Message): Promise<void>; close(how: string, partial?: string): Promise<void> },
): Promise<void> {
  try {
    await runAgentLoop({ ...options, onMessage: (message) => store.add(message) });
    await store.close('answered');
  } catch (error) {
    const run = failedRun(error); // the exchange as it stood, or undefined
    if (options.signal?.aborted) {
      await store.close('stopped', run?.partial?.content);
    } else if (error instanceof ContextOverflow) {
      await store.close('too big'); // compact, then ask again
    } else if (error instanceof ToolIterationLimit) {
      await store.close('out of turns');
    } else {
      throw error; // an AgentLoopError: the message is the cause's, and the cause is on `cause`
    }
  }
}
```

- The assistant message `onMessage` hears is the one replayed: arguments repaired, recovered calls made into calls. Its fourth argument, `{ raw }`, is the message as the model wrote it. **Store or show `raw` to keep what the model said; replay `message`.** The loop's own messages, such as a proxied preselection, come without it.
- What it returns is ignored, and what it throws ends the exchange. `beforeTurn` is the one way to rewrite the transcript.
- Under `reasoningReplay: 'tool-loop'`, run `dropReasoning` over the rows once the answer is in ([one request](one-request.md#send-the-scratchpad-back)).

## Failures

Everything the loop throws carries the exchange, which `failedRun` reads off any of them: `messages`, `partial`, `usage`, `toolCalls`, `artifacts`, `loaded`, `used`, `preselected`, `ledger`, `remoteRunId`.

| Thrown | When |
| --- | --- |
| `ToolIterationLimit` | `maxToolIterations` is spent. It is an `AgentLoopError` |
| `AgentLoopOverflow` | the request is too big for the window, however that was found out. It is a `ContextOverflow` and **not** an `AgentLoopError` |
| `AgentLoopError` | anything else, a stop included. `cause` is what was caught |

Recognise a stop by the signal you aborted: what is thrown is the `AgentLoopError` around its reason, not the reason itself.

A failure while tools run leaves a transcript that can be sent again. Results that came back are kept, a call the exchange was stopped during is answered `Stopped before this call finished.`, and one never reached `Not run: stopped before this call started.`

The reply in flight when an exchange fails is not in `messages`, because a server will not take it back. It is on the failure as `partial`: the `content`, `reasoning` and begun `toolCalls` that had arrived. Whether half an answer belongs in the history is the app's call.

## Input while it runs

`takeInput` is how the loop hears a person who types while it is working. It is asked at the top of every turn, after the last turn's calls have all answered, and once more when the model answers without calls.

```ts
import { type AgentLoopOptions, runAgentLoop } from '@cubicecho/agent-core';

const inbox: string[] = [];
export const type = (text: string) => inbox.push(text);

export const run = (options: AgentLoopOptions) =>
  runAgentLoop({
    ...options,
    // Several go as one message: some chat templates refuse two user messages in a row.
    takeInput: () => (inbox.length ? { role: 'user', content: inbox.splice(0).join('\n\n') } : undefined),
  });
```

What it returns is appended, told to `onMessage` and as an `input` event, and the exchange goes on with it. A call already running is never cut short, and an answer the input arrived during is followed by another turn. Input that comes when no turn is left, after a call that ended the exchange, or with calls handed back stays in your inbox: send it as an exchange of its own.

## Empty and cut-off replies

- **Nothing to say** is the answer, stored with `content: ""` (`null` only beside calls, since Ollama refuses a bare `null`), with the notice `the model ended its turn with no answer`.
- **A content filter** (`finish_reason: "content_filter"`) is a notice, and `metrics.outcome` is `filtered`.
- **Said it was calling tools and sent none:** with nothing said either, the same request is sent once more, unwritten, while a turn is left. A second one is taken as the answer, with a notice. Calls are run from their presence, never from the finish reason.
- **Cut off at `maxTokens`** is a notice, and the outcome is `truncated`. `maxContinuations` above zero continues it first ([one request](one-request.md#carry-on-a-cut-off-answer)).

## Change the transcript between turns

`beforeTurn(messages, turn, { used, limit, ledger })` is called before each request and may return a replacement transcript. `used` is the prompt the exchange's last request reported, absent before the first turn and where none was reported; `limit` is `config.contextLength` or zero. This is where an app compacts for itself ([the context window](context-window.md)).

The question the hooks were gathered onto is still found after a rewrite, by reference, or by role where the app rebuilt the objects.

## Keep a llama.cpp slot warm

On a llama.cpp server started with `--parallel`, pass `session` (a conversation id) and the exchange is pinned to a slot of its own: every request carries `id_slot` and `cache_prompt: true` until the loop returns or throws.

- The slot is the one that session last held where it is free. More sessions than slots run unpinned rather than wait, and so does a second loop under a key that already holds one. A notice says `pinned to slot 0 of 4`, or that none was free.
- Each turn on a server with slots reports `pinned`, which `runMetrics` counts as `unpinnedTurns`.
- An `extraBody` that names `id_slot` is the app pinning by hand and is left alone. A server that refuses the field is latched off it.
- On a server without `total_slots` no slot is pinned. The session still goes out as an `X-Session-Id` header (`SESSION_HEADER`), for a router's sticky affinity.

The slot helps only while the prefix stays the same from turn to turn: compacting or pruning on every turn loses it.
