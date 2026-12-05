# Remote agents

How to run against a model that runs a whole agent loop of its own behind the chat completions API and hands your tools back: the flag, what it changes, answering its requests for input, passing them on, and serving one yourself.

- [Run against one](#run-against-one)
- [What the flag changes](#what-the-flag-changes)
- [Add to its prompt](#add-to-its-prompt)
- [Answer a request for input](#answer-a-request-for-input)
- [Pass a question on](#pass-a-question-on)
- [Serve one](#serve-one)

## Run against one

A router lists such a model as `"agent_core": { "kind": "agent" }`, which `probeEndpoint` and `listModels` read as `ModelInfo.remoteAgent`. Set the same flag on the config:

```ts
import { listModels, runAgentLoop } from '@cubicecho/agent-core';

const endpoint = { baseUrl: 'http://localhost:4000/v1', apiKey: process.env.ROUTER_KEY ?? '' };
const models = await listModels(endpoint);
const helper = models.find((model) => model.id === 'helper' && model.remoteAgent);
if (!helper) {
  throw new Error('no remote agent called helper');
}

const result = await runAgentLoop({
  // No temperature or maxTokens: the agent's own are used.
  config: { ...endpoint, model: helper.id, maxToolIterations: 20, remoteAgent: true },
  messages: [{ role: 'user', content: 'Tidy my notes.' }],
  dispatch: async ({ name }) => `ran ${name}`,
  onEvent: (event) => console.log(event.kind, event.text),
});
console.log(result.turn.content, result.remoteRunId);
```

## What the flag changes

- **Sampling is the agent's own.** `temperature` and `maxTokens` are optional, and absent sends none. Send only what was chosen for this call. `extraBody` is sent as given.
- **The server's work stays on the server.** `compact`, `prune`, `preselect`, on-demand and proxied loading, continuations, recovering calls from text and `callIds: 'minted'` are set aside, with one notice (`REMOTE_AGENT_NOTICE`) naming those you asked for. So is the context-window guard. A session still sends its header, but no slot is pinned.
- **Progress is asked for**, as `agent_core: { progress: true }` under your own `extraBody.agent_core`, and `progress: false` there turns it off. A server that reads another field names it as `progressField`. With `artifacts.tool` set, the field also names it as `artifactTool`, for the server's loop to tell its model of; the loop adds no prompt line of its own.
- **The server says its own turns.** Each progress event goes to `onEvent` whole, under the server's `runId` and `seq` (`'seq' in event` tells one from the loop's), and the loop says no `turn`, `thinking`, `output`, `tool-call`, `tool-result` or `usage` of its own. Its notices, `input`, and the `artifact` and `server-log` of your dispatches are still said. The server's `exchange`, `exchange-end` and `done` are not forwarded. The server's own `artifact` events also count in the result's `artifacts`, as what the server said they were. `emit` files a forwarded event under your run and numbering and keeps its `at`. With progress off, the loop says everything itself.
- **Call ids are kept as sent**, because the next request resumes the server's run by them.
- **Each turn carries an `Idempotency-Key`** (`IDEMPOTENCY_HEADER`), the same on every retry of a request lost before its first chunk and new on the next turn. A progress chunk does not count as the model answering, so it costs the turn no retry.
- **The server's run id** is the result's `remoteRunId`, and a failure's, read off the events. Without progress there are none; read `X-Run-Id` in the endpoint's `fetch` instead.

## Add to its prompt

To add prompt parts, send them as `extraBody: { agent_core: { prompt: [{ role, name, content }] } }`. For a remote agent the field is sent through, and the server stacks the parts and returns warnings about any it dropped, which are raised as notices. `ModelInfo.promptParts` lists the agent's parts and the modes each allows. The rules are in [agent documents](agent-spec.md#an-apps-own-parts).

## Answer a request for input

An MCP server behind a remote agent can ask for input in the middle of a call. The run ends its response with a handed-back call of the reserved name `agent_core_elicit` (`ELICIT_TOOL`), and `onElicit` answers it and the loop resumes by itself:

```ts
import { type AgentLoopOptions, type OnElicit, runAgentLoop } from '@cubicecho/agent-core';

const onElicit: OnElicit = async (agent, params, { signal }) => {
  const name = await askThePerson(`${agent} asks: ${params.message}`, signal);
  return name ? { action: 'accept', content: { name } } : { action: 'decline' };
};

async function askThePerson(question: string, signal: AbortSignal): Promise<string> {
  signal.throwIfAborted();
  console.log(question);
  return 'Ada';
}

export const run = (options: AgentLoopOptions) => runAgentLoop({ ...options, onElicit });
```

It has the signature of agent-mcp-pool's `ElicitHandler`, so one prompt serves your own servers and the agents behind a router. Its first argument is the agent's model name.

Each field of `content` holds what MCP allows (`ElicitFieldValue`): a string, a number, a boolean or a list of strings. An answer whose content holds anything else, such as a nested object, reaches the server as `cancel`.

- **With no `onElicit`,** every request is answered `decline`, so the server's tool carries on. So is a request with no readable `message`.
- A handler that throws, or returns no answer, is a `cancel`. Stopping the exchange rejects it even where the handler ignores its `signal`.
- **Each request costs a turn** of `maxToolIterations`.
- **The name is reserved.** A tool of that name is dropped with a notice, a model that is not a remote agent is told it cannot call it, and `handBack` is never asked about it.

What a person typed stays out of the run's events. The call is an `elicit` event with the question as `text`, then an `elicit-answer` with the action as `text` and the names of the fields filled in as `fields`: never a value, and never a `url`. It reaches no `onToolCall` or `onToolResult` and is not in `toolCalls`. **The answer is in the transcript**, because the server resumes from it, so an app storing `messages` stores it.

## Pass a question on

A router or a worker that carries a question between servers, rather than asking a person, uses the same types: a tool port takes an `OnElicit`, which a handler typed against MCP's SDK is assignable to, and hears a server through `ToolProgress`, a line of progress (`message`) or a step of the agent run the call is (`event`).

| Export | Does |
| --- | --- |
| `answerOf(text)` | reads an `ElicitAnswer` from the JSON an app answered with: `content` only on `accept`, and `DECLINED` for anything MCP's `ElicitResult` would refuse |
| `DECLINED` | the answer where nobody can be asked |
| `answeredFields(params, answer)` | the declared fields an answer filled in, which is all an event should say of it |

An MCP call's `_meta` carries what the two sides of a router tell each other, under keys both import from here:

| Key | Holds | Reader |
| --- | --- | --- |
| `AGENT_DEPTH_META_KEY` | how many agents deep the run a call would start is | `depthOf(meta)`: the depth, or `APP_RUN_DEPTH` (`0`) for anything else |
| `SESSION_META_KEY` | the session (the app's conversation) the run making the call belongs to; a label only | `sessionOf(meta)`: the `{ id }` value's id, trimmed, or null |
| `RUN_EVENT_META_KEY` | a `RunEvent`, on a progress notification | |
| `CLIENT_CAPABILITIES_META_KEY` | the caller's capabilities, MCP's `io.modelcontextprotocol/clientCapabilities` | `elicitModesOf(meta)`: the `ElicitMode`s it can answer in, `form` for an `elicitation` of `{}` |
| `CAN_ELICIT_META_KEY` | deprecated: `true` for form mode, read only where no capabilities are named | `elicitModesOf(meta)` |

## Serve one

The wire shape is one codec, so a server and the loop cannot drift:

| Function | Does |
| --- | --- |
| `progressChunk(event, head)` | an event as a chunk with empty `choices`, which a standard client skips |
| `withProgress(completion, runId, events)` | the run and its events beside an answer that is not streamed |
| `progressEvent`, `progressEvents` | reads them back, dropping an event that is malformed or of an unknown kind |
| `progressWarnings` | reads the warnings about an app's prompt parts |

Each takes the field as its last argument, `PROGRESS_FIELD` (`agent_core`) where it is left out. A server numbering its own events makes each with `stamp`. An event's `via` travels unchanged.
