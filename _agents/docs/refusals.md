# Refusals

What the package does when a model server or a model refuses part of a request: which refusals it answers with a lesser request, which it remembers, which it passes on, and how to build a body that respects them.

- [Two levels](#two-levels)
- [Build a body from them](#build-a-body-from-them)
- [Reasoning efforts](#reasoning-efforts)
- [Fields that may be dropped](#fields-that-may-be-dropped)
- [What is passed on](#what-is-passed-on)
- [Tool schemas](#tool-schemas)
- [Forget a refusal](#forget-a-refusal)

## Two levels

A refusal arrives as an error string on a chat completion. `negotiate` reads it, latches off what was refused for the life of the process, tells `onNotice`, and sends the request again without it. `runTurn`, `runAgentLoop` and the side tasks all go through it.

`capabilitiesFor(config)` holds the facts about a **model server** (its URL, key and `fetch`):

| Flag | Off means |
| --- | --- |
| `strictSchemas` | it could not build a grammar, so tool schemas go out relaxed |
| `usageInStream` | it rejects `stream_options`, so token counts may be missing |

`modelCapabilitiesFor(supports, model)` holds the facts about a **model on that server**:

| Flag | Off means |
| --- | --- |
| `reasoningEffort` | it takes no `reasoning_effort` at all |
| `legacyTokenLimit` | it spells the ceiling `max_completion_tokens` |
| `chosenTemperature` | it runs only at its own temperature |
| `structuredOutput` | it does not take `response_format` |
| `reasoningContent` | it does not take its scratchpad back |
| `multiCallMessages` | its template renders one tool call per message ([tool calls](tool-calls.md#one-call-per-message)) |
| `assistantPrefill` | it does not continue a trailing assistant message; only `continueTurn` latches it |

`refusedEfforts`, `supportedEfforts` and `refusedFields` sit beside the flags. Both levels start optimistic, and one API key reaches every model a provider offers, which is why the second is keyed on the server and the model together.

**Pass `model`.** Without it, only the server's own refusals are answered and a model's are thrown.

## Build a body from them

Use `buildBody` where you can. To build one yourself, take each field from what has been refused:

```ts
import { capabilitiesFor, effortFor, getClient, negotiate, relaxTools, sanitizeTools, streamTurn } from '@cubicecho/agent-core';
import type OpenAI from 'openai';

const config = { baseUrl: 'https://api.openai.com/v1', apiKey: process.env.OPENAI_API_KEY ?? '' };
const name = 'gpt-5';
const tools: OpenAI.ChatCompletionTool[] = [];
const declared = sanitizeTools(tools);

const turn = await negotiate(
  capabilitiesFor(config),
  (supports, produced, model) => {
    const effort = effortFor(model, 'low');
    return streamTurn(
      getClient(config),
      {
        model: name,
        messages: [{ role: 'user', content: 'Say hello.' }],
        stream: true,
        ...(effort ? { reasoning_effort: effort as OpenAI.ReasoningEffort } : {}),
        ...(model?.legacyTokenLimit === false ? { max_completion_tokens: 512 } : { max_tokens: 512 }),
        ...(model?.chosenTemperature ? { temperature: 0.2 } : {}),
        ...(declared.length ? { tools: supports.strictSchemas ? declared : relaxTools(declared) } : {}),
      },
      { produced },
    );
  },
  { model: name, onNotice: (message) => console.warn(message) },
);
console.log(turn.content);
```

Test the ceiling with `=== false`. The other flags omit a field when absent, so truthiness is safe; both branches of the ceiling send one, and an absent model must read as `max_tokens`, the spelling older models and llama.cpp take.

## Reasoning efforts

`effortFor(model, asked)` is the effort to send: the empty string for a model that takes none, for `"off"` and for an absent setting.

When a model refuses an effort **by value**, `negotiate` latches that rung and sends the cheapest one above it that the model lists. Where the refusal lists nothing, it walks `EFFORT_LADDER` (`none`, `minimal`, `low`, `medium`, `high`, `xhigh`) one rung per refusal. A chat template's raise is read the same way, as llama.cpp's 500 or vLLM's 400: Qwen3.8 refusing `high` is sent `xhigh`.

It only steps upward, and only from a value on the ladder: answering a refused `xhigh` with `high` would quietly reason less than was asked. When the ladder runs out the refusal is thrown. Both latches ride in the [snapshot](process-state.md#keep-refusals-across-a-restart).

## Fields that may be dropped

A server that has never heard of a field may refuse the request by naming it. Give the names it may drop as `droppable` (with `model`), and `negotiate` latches each named one into `refusedFields` and sends again without it. `runAgentLoop` passes the keys of `extraBody`; side tasks pass theirs and their no-thinking hints.

A nested name is dropped at its top-level field. A refused field nobody said was droppable is thrown, since dropping it would change the request behind the caller's back.

## What is passed on

- **A refused value**, other than an effort: a `max_tokens` above the model's ceiling, a temperature out of range. Dropping the field would silently run at the model's default while the settings still show what was typed.
- **An error that names nothing the package reads.**
- **A refusal after the model has started answering.**
- **An overflow**, as `ContextOverflow` ([sizing requests](sizing-requests.md)).

What is worth sending again unchanged is a separate question, `isTransient`: a dropped connection, a silent server, 408, 409, 429 and any 5xx.

## Tool schemas

`sanitizeTools` makes an MCP tool schema something a strict or grammar-constrained server accepts: list types, nullable unions, root references and combinators, look-around patterns and bare type names are rewritten, and unused definitions dropped. `relaxTools` also strips `pattern` and `format`, for a server that could not build a grammar. `sanitizeSchema` and `relaxSchema` do the same for a schema that is not a tool's, and `isGrammarError` recognises the refusal. Both tool functions remember their answer per tool object and never write to it.

## Forget a refusal

Nothing latched unlatches on its own. A server upgraded behind the same URL keeps being sent the lesser request until `resetCapabilities(config)` or `expireCapabilities(maxAgeMs)` forgets it. See [process state](process-state.md#forget-refusals).
