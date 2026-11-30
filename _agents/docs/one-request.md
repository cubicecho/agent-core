# One request

How to send one streamed chat completion without the loop: `runTurn` with retries, `negotiate` around `streamTurn` without them, what the reply holds, the silence timeouts, and how a model's scratchpad is split out and sent back.

- [Send a request](#send-a-request)
- [Write the retry yourself](#write-the-retry-yourself)
- [Read the reply](#read-the-reply)
- [Timeouts](#timeouts)
- [Scratchpads in the text](#scratchpads-in-the-text)
- [Send the scratchpad back](#send-the-scratchpad-back)
- [Carry on a cut-off answer](#carry-on-a-cut-off-answer)

## Send a request

`runTurn` is the whole of one request: a retry loop around the negotiation around the stream. It answers a refused capability with a lesser request ([refusals](refusals.md)), waits out a lost one and a model still loading, and never sends anything again once the model has started answering.

```ts
import { buildBody, capabilitiesFor, firstTokenLimitMs, getClient, idleTimeoutMs, runTurn } from '@cubicecho/agent-core';

const config = {
  baseUrl: 'http://localhost:8080/v1',
  apiKey: '',
  model: 'qwen3',
  maxTokens: 1024,
  temperature: 0.2,
  requestTimeoutSeconds: 60,
};

const turn = await runTurn(
  getClient(config),
  capabilitiesFor(config),
  // Called again per attempt, because what has been refused changes what is sent.
  (supports, refused) => buildBody(config, supports, refused, [{ role: 'user', content: 'Say hello.' }]),
  {
    model: config.model, // without it, refusals that are about the model are not answered
    maxRetries: 2,
    idleMs: idleTimeoutMs(config),
    firstChunkMs: firstTokenLimitMs(config),
    onOutput: (text) => process.stdout.write(text),
    onNotice: (message) => console.warn(message),
  },
);

console.log(turn.finishReason, turn.usage.prompt, turn.usage.completion);
```

`buildBody(config, supports, refused, messages, tools, order)` is the one place a body is decided from a config and the refusals so far. It sanitises the tools, puts them in name order, spells the ceiling the way the model takes it, and merges `extraBody` in last.

Pass the key to `capabilitiesFor` along with the URL: a router may send two keys to two different backends, so what one of them refused says nothing of the other. An absent key and an empty one are the same model server.

## Write the retry yourself

`negotiate` around `streamTurn` is the same request with no retry of lost ones. `send` is a callback because the body has to be rebuilt from what has been latched off.

```ts
import {
  capabilitiesFor,
  getClient,
  idleTimeoutMs,
  negotiate,
  relaxTools,
  sanitizeTools,
  streamTurn,
} from '@cubicecho/agent-core';
import type OpenAI from 'openai';

const config = { baseUrl: 'http://localhost:8080/v1', apiKey: '', requestTimeoutSeconds: 60 };
const messages: OpenAI.ChatCompletionMessageParam[] = [{ role: 'user', content: 'List my files.' }];
const tools: OpenAI.ChatCompletionTool[] = [
  { type: 'function', function: { name: 'list_files', parameters: { type: 'object', properties: {} } } },
];
const declared = sanitizeTools(tools);

const turn = await negotiate(capabilitiesFor(config), (supports, produced) =>
  streamTurn(
    getClient(config),
    {
      model: 'qwen3',
      messages,
      stream: true,
      ...(supports.usageInStream ? { stream_options: { include_usage: true } } : {}),
      tools: supports.strictSchemas ? declared : relaxTools(declared),
    },
    { produced, idleMs: idleTimeoutMs(config) },
  ),
);
console.log(turn.toolCalls);
```

- `produced` is one box per attempt. `streamTurn` sets it on the first chunk that carries text, scratchpad or a piece of a tool call; the content-free `{"role":"assistant"}` most servers open with does not set it, so a server that primes the stream and then wedges is still retried. Pass a box of your own (`{ produced }`) and read it to decide whether a failure is worth another attempt.
- `inFlight` is the other box, for what an attempt had said when it threw: each call sets its `read` as it starts, so after a retry it reads the latest attempt alone. `runTurn` and `continueTurn` pass it through.

## Read the reply

`Turn` is `content`, `toolCalls`, `usage`, `finishReason` and `reasoning`, with `reasoningField` naming the delta field the scratchpad came in and `reasoningDetails` holding OpenRouter's blocks, where there were any.

**Read `finishReason`.** A reply cut off at the token ceiling looks like a finished one: truncated prose, or a tool call whose `arguments` stop mid-JSON. It is `"length"` there, and `""` where the server never said. `FinishReason` names the values.

`usage` always has `prompt`, `completion`, `total` and `cached`, zero where the server sent nothing. Every other field is present only when something measured it:

| Field | From |
| --- | --- |
| `uncached` | the prompt less `cached`, only where a cache count was reported, so a cold cache and no report read differently |
| `reasoningTokens` | `completion_tokens_details.reasoning_tokens`; never estimated from the streamed scratchpad |
| `promptMs`, `promptTokensPerSecond`, `predictedMs`, `tokensPerSecond`, `draftTotal`, `draftAccepted` | llama.cpp's `timings`, which also stands in for `cached` (`cache_n`) where the usage has no cache count |
| `firstTokenMs` | `streamTurn`: from the request to the first chunk that carried something |
| `wallMs`, `retries`, `timeouts` | `runTurn`: the whole request with its backoff, the lost requests sent again, and how many of those went silent |
| `continuations` | `continueTurn` |
| `cacheExpected`, `cacheBroken`, `cacheBreakReason`, `toolsDeclared`, `toolSchemaTokens`, `context`, `pinned` | `runAgentLoop`; see [run events](run-events.md#what-each-turn-reports) |

## Timeouts

`idleMs` is silence, not a deadline. The timer is rearmed on every chunk, so a model still talking is never cut off, and one that has stopped raises `EndpointSilent`. `idleTimeoutMs(config)` is `undefined` for a `requestTimeoutSeconds` of zero or absent, which waits forever: what a slow local model needs.

The first chunk has an allowance of its own, `firstChunkMs`, because that wait is prefill: tens of seconds for a long prompt on a GPU, minutes on a CPU, longer when the server loads the model on demand. It holds until a chunk carries something. `firstTokenLimitMs(config)` reads `firstTokenSeconds`, and is five times `requestTimeoutSeconds` where that is absent; zero is no limit. With either armed, the SDK's own timer is off for the stream.

`requestTimeoutSeconds` also bounds calls that do not stream, such as model listings. A side task waits `requestTimeoutSeconds` for its first chunk as well as between chunks.

**A model still loading** is waited for on its own clock. llama.cpp answers 503 `Loading model` until the weights are mapped, which the ordinary backoff would give up on. `isModelLoading` recognises it, and `runTurn` polls every three seconds for up to `loadingTimeoutMs` (two minutes; zero turns it off) without spending `maxRetries`, with one notice. `runAgentLoop` reads it as `loadingTimeoutSeconds` off the config. Any other 503 stays on the ordinary backoff.

## Scratchpads in the text

A server without a reasoning parser leaves the scratchpad in `content`, fenced. `streamTurn` routes text inside a fence to `onThinking` and `reasoning` instead.

- `DEFAULT_FENCES` is `<think>`, gpt-oss harmony's analysis channel served raw, and Kimi's `◁think▷`: none of which a model writes as an answer. `ALL_FENCES` adds `<thinking>` and `<reasoning>`, which a model may be quoting; side tasks strip those too.
- `fences: []` reads `content` as all answer.
- A reply cut off inside a fence has an empty `content`.
- A template that opens `<think>` in the prompt leaves only the closing tag, so everything before it is moved to `reasoning` when it arrives. `startInScratchpad: true` says so up front, and then `onOutput` is never told it.

`FenceSplitter` does the same for a stream of your own, and `stripThinking` for a whole reply.

## Send the scratchpad back

Some models want their scratchpad back on later requests. `runAgentLoop` writes it onto the assistant message under the field it arrived in (`reasoningField`), because llama.cpp reads back only `reasoning_content`, Ollama's `/v1` only `reasoning`, and vLLM and OpenRouter either. One split out of fenced `content` goes back as `reasoning_content`. No scratchpad writes no field, never `null` or `""`: llama.cpp throws on those.

`reasoningReplay` on the config says which messages carry it:

| `reasoningReplay` | Carries it | For |
| --- | --- | --- |
| `'all'` (default) | every assistant message, the answer included, never dropped | letting the chat template decide, which is where each model's rule already lives |
| `'tool-loop'` | each message that ends in tool calls, until the answer is written; then the result's `messages` drop it from the question on | gpt-oss's harmony rule written client-side, for a server that renders whatever it is sent |
| `'none'` | nothing | a model that does not want it, since it is context paid for on every turn |

The default is `'all'` because stripping it client-side breaks models: DeepSeek's API in thinking mode with `tools` refuses a request that leaves any out, Qwen3.8 and GLM-5.3 keep every turn's, and the templates that want less drop it themselves. A prefix cache also matches on rendered tokens, so a replay that differs from what was generated is processed again from that message on.

- A server that refuses the field on a message (Groq, Mistral and `deepseek-reasoner` validate strictly) is latched off for that model as `reasoningContent`, and the request is sent again without it.
- `requestTokens`, `planCompaction` and the ledger count it as part of the message it is on.
- An app storing rows from `onMessage` gets the message as replayed, field included. Under `'tool-loop'` run `dropReasoning(rows, from)` over the stored copy once the answer is in, as the result's `messages` already have. History before the question is sent as the app gave it.

Two providers hand back opaque state that has to return byte for byte, and the loop returns it. OpenRouter's `reasoning_details` (summary, signed and encrypted blocks) come back as `reasoningDetails` and are replayed under the same `reasoningReplay` policy. Gemini's `extra_content.google.thought_signature` on a call stays on the call under every policy, because Gemini refuses a replay without it. The keys a call keeps are an allowlist, `CALL_EXTRA_KEYS`, so nothing else a server adds is sent to a stricter one.

## Carry on a cut-off answer

`continueTurn` sends the transcript again with the answer so far as a trailing assistant message, which the model carries on from.

```ts
import { buildBody, capabilitiesFor, continueTurn, getClient, runTurn } from '@cubicecho/agent-core';

const config = { baseUrl: 'http://localhost:8080/v1', apiKey: '', model: 'qwen3', maxTokens: 256, temperature: 0.2 };
const client = getClient(config);
const supports = capabilitiesFor(config);
const build: Parameters<typeof runTurn>[2] = (latched, refused) =>
  buildBody(config, latched, refused, [{ role: 'user', content: 'Write a long story.' }]);

const first = await runTurn(client, supports, build, { model: config.model });
const whole = await continueTurn(client, supports, build, first, { model: config.model, maxContinuations: 2 });
console.log(whole.content, whole.usage.continuations);
```

- Only an answer begun and cut off is continued. A reply cut off in its scratchpad is left alone, since llama.cpp refuses a prefill on a template with thinking on, and so is one ending in a tool call.
- It sends `continue_final_message: true` and `add_generation_prompt: false`, which vLLM needs. A server that refuses either by name stops being sent both, and the continuation is tried again without them.
- The scratchpad is on the prefill under the field it arrived in; `replayReasoning: false` leaves it off.
- The pieces come back as one reply: content and scratchpad joined, token counts summed, rates weighted, and a field only one piece reported dropped.
- Whether it works is latched per model as `assistantPrefill`. A 400 or 422 latches it off, and so does a continuation that starts the answer over word for word, as hosted OpenAI does. Then, and on any failure but a stop, the cut-off answer is kept with a notice.
- The default is one continuation here and none in `runAgentLoop`, where `maxContinuations` turns it on.
