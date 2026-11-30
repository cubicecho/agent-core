# Side tasks

One-shot calls that support an exchange without being one, such as naming a chat, summarising or extracting JSON: `ask`, `askReply`, `askJson`, `tryAsk`, and `taskCall` for the settings an agent document gives each task.

- [Ask for text](#ask-for-text)
- [Ask for JSON](#ask-for-json)
- [Tell a finished reply from a cut-off one](#tell-a-finished-reply-from-a-cut-off-one)
- [Show an image](#show-an-image)
- [How one is sent](#how-one-is-sent)
- [Settings per task](#settings-per-task)
- [Tasks the loop runs itself](#tasks-the-loop-runs-itself)

## Ask for text

```ts
import { ask, tryAsk } from '@cubicecho/agent-core';

const config = { baseUrl: 'http://localhost:8080/v1', apiKey: '', requestTimeoutSeconds: 30 };
const signal = AbortSignal.timeout(60_000);
const onNotice = (message: string) => console.warn(message);

const title = await tryAsk(
  'title',
  () => ask(config, 'qwen3-1.7b', 'Name this chat in five words.', 'How do I prune roses?', { onNotice, signal }),
  { onNotice, signal },
);
console.log(title ?? 'Untitled'); // undefined where it failed, after its retries
```

`ask` throws like any request. `tryAsk` turns a failure into `undefined` and a notice, and lets an abort through. Nothing is printed without `onNotice`. `clean` and `listLines` strip the bullets and quotes models put around short answers.

Where the answer is empty once the scratchpad is stripped, `ask` falls back on a scratchpad the server sent in a field of its own, and otherwise returns `""`.

## Ask for JSON

```ts
import { askJson } from '@cubicecho/agent-core';

const config = { baseUrl: 'http://localhost:8080/v1', apiKey: '' };
const answer = await askJson<{ topic: string; urgent: boolean }>(
  config,
  'qwen3-1.7b',
  'Classify this message.',
  'The site is down again!',
  {
    type: 'object',
    properties: { topic: { type: 'string' }, urgent: { type: 'boolean' } },
    required: ['topic', 'urgent'],
    additionalProperties: false,
  },
  { name: 'classification' },
);
console.log(answer?.topic); // undefined when no JSON came back
```

- The schema goes out as `response_format` of type `json_schema`, which llama.cpp compiles into a grammar and vLLM, LM Studio, Ollama and OpenAI hold the reply to. It is normalised as a tool's parameters are, and relaxed where the server could not build a grammar.
- It also rides on the system prompt, and the reply goes through `parseJson`, which finds the JSON inside prose or a fence and repairs single quotes, `True` and `None`, bare keys and trailing commas.
- A model that refuses the field latches `structuredOutput` off and is asked in words from then on. A schema the server finds invalid is thrown, not latched.
- **The result is not checked against the schema.** `T` is your claim.
- `strict` defaults to true, which OpenAI takes to mean every property required and `additionalProperties: false`. Pass `strict: false` for a looser schema there.

## Tell a finished reply from a cut-off one

`ask` returns text alone, so a reply that ran into its ceiling reads like one that finished. Where the reply is the product, use `askReply`:

```ts
import { askReply, FinishReason } from '@cubicecho/agent-core';

const config = { baseUrl: 'http://localhost:8080/v1', apiKey: '' };
const { text, finishReason } = await askReply(config, 'qwen3-vl', 'You are an OCR engine.', 'Transcribe: ...', {
  maxTokens: 2048,
});
if (finishReason === FinishReason.Length) {
  throw new Error(`cut off after ${text.length} characters`);
}
```

`finishReason` is as the server sent it, or `undefined` where it sent none. Nothing is thrown for a cut-off reply. `askJson` needs no such variant: a reply cut off before its JSON closed comes back `undefined`.

## Show an image

`ask`, `askReply` and `askJson` take the user message as a string or as content parts. The parts are sent as given and nothing checks that the model can see, so pick a vision model.

```ts
import { readFile } from 'node:fs/promises';
import { ask, type SideTaskInput } from '@cubicecho/agent-core';

const png = (await readFile('page.png')).toString('base64');
const page: SideTaskInput = [
  { type: 'text', text: 'Transcribe this page.' },
  { type: 'image_url', image_url: { url: `data:image/png;base64,${png}` } },
];
const text = await ask({ baseUrl: 'http://localhost:8080/v1', apiKey: '' }, 'qwen3-vl', 'You are an OCR engine.', page);
console.log(text);
```

## How one is sent

One request through `runTurn`, as an exchange's turn is: streamed, negotiated, retried, waited out while a model loads, and measured for the next request's token estimate.

- Its ceiling is 512 tokens and its temperature 0.3 unless told otherwise. `maxTokens: 0` sends no ceiling.
- **A lost request** is sent again after a backoff, twice unless `maxRetries` says otherwise, so a side task can take longer than one round trip before it fails.
- **Thinking is turned off** by default, with `chat_template_kwargs: { enable_thinking: false }` and `reasoning_effort: "none"`. `reasoningEffort: "low"` or another level is sent in place of both; absent, `""` and `"off"` keep the hints.
- **A refusal** is answered by `negotiate` alone. A refusal that names nothing it reads fails the task.
- `extraBody` carries sampler fields such as `top_k` and `min_p`, merged in after the temperature. A field the server refuses by name is latched off for that model.

## Settings per task

An agent document's `tasks.<key>` configures a side task apart from the main model: its own model, model server, ceiling, temperature, reasoning effort and `extraBody`. `taskCall` turns one into the arguments `ask`, `askReply`, `askJson`, `summariser` and `preselect` take, so a setting added to a task later needs no change to your call.

```ts
import { ask, resolveAgentSpec, taskCall } from '@cubicecho/agent-core';

const config = resolveAgentSpec([
  {
    spec: 'cubicecho.agent/2',
    endpoint: { baseUrl: 'http://localhost:8080/v1' },
    model: { model: 'qwen3' },
    tasks: { title: { model: 'qwen3-1.7b', maxTokens: 32 } },
  },
]);

const title = taskCall(config.tasks.title, { signal: AbortSignal.timeout(30_000) }, config);
console.log(await ask(title.endpoint, title.model, 'Name this chat.', 'How do I prune roses?', title.options));
```

- **An absent setting is the side task's own default, never the agent's.** A titler under an agent at temperature 1.0 is still sent 0.3, and its ceiling is still `ask`'s 512, `summariser`'s 1024 or `preselect`'s 256. The agent's `model.extraBody` is never sent to a side task.
- What the task states wins over the same field in the options beside it, with `extraBody` laid over key by key. The options are where an app puts its own defaults.
- **Pass the agent as the third argument.** A task on the agent's own model server is then sent the agent's URL spelling, key and `fetch`, so both share one set of refusals. A task on another server is sent only its own key and `fetch`. Without the third argument the task's endpoint goes out as it stands, and a resolved document's key is always `""`.

## Tasks the loop runs itself

`runAgentLoop` reads two tasks, each only when asked to:

| Option | Task | Without the task |
| --- | --- | --- |
| `preselect: true` | `tasks.toolSelect`, else `toolSelectModel`, else the main model | the main model is asked |
| `compact: true` | `tasks.compaction` | **nothing is compacted, and nothing says so** |

See [tool discovery](tool-discovery.md#preselect-tools) and [the context window](context-window.md#compact).
