# Sizing requests

How to refuse a request that cannot fit before sending it, find the context window a server is really serving, size text in tokens without a tokenizer, break a request down by what fills it, and list a model server that is not saved yet.

- [Guard a request](#guard-a-request)
- [Find the context window](#find-the-context-window)
- [Estimate tokens](#estimate-tokens)
- [What is filling the window](#what-is-filling-the-window)
- [List a server that is not saved](#list-a-server-that-is-not-saved)

## Guard a request

Give `runTurn` a `contextLimit`, or `runAgentLoop` a `config.contextLength`, and a request that cannot fit raises `ContextOverflow` instead of spending a round trip.

```ts
import { buildBody, capabilitiesFor, ContextOverflow, contextLimitFor, getClient, runTurn } from '@cubicecho/agent-core';

const config = { baseUrl: 'http://localhost:8080/v1', apiKey: '', model: 'qwen3', maxTokens: 1024, temperature: 0.2 };
const operatorsOwnNumber = 0; // zero: ask the server

try {
  const turn = await runTurn(
    getClient(config),
    capabilitiesFor(config),
    (supports, refused) => buildBody(config, supports, refused, [{ role: 'user', content: 'Say hello.' }]),
    { model: config.model, contextLimit: await contextLimitFor(config, operatorsOwnNumber) },
  );
  console.log(turn.content);
} catch (error) {
  if (error instanceof ContextOverflow) {
    console.error('too big:', error.message);
  } else {
    throw error;
  }
}
```

- **The loop never looks the window up.** Call `contextLimitFor` and put the answer in `config.contextLength`.
- **A limit under 8192 is not believed** and guards nothing, because it is far more often a placeholder than a real window. A request that overruns such a model is left to the server's own complaint.
- What is weighed is the prompt plus the reply ceiling in the body, because that is what the server weighs. A body with no ceiling reserves nothing. Do not subtract `maxTokens` from the window yourself: that reserves it twice.
- The body is sized once, not per attempt, and an overflow is never retried.
- Without a limit the server refuses instead, one round trip later, and `runTurn` raises the same `ContextOverflow` with the server's wording and the original error as `cause`. A rate limit that borrows those words is waited out as the 429 it is.

## Find the context window

`contextLimitFor(config, declared, { signal })` answers `declared` when it is above zero. Otherwise it asks, in order:

1. **The `/v1/models` listing.** A window at the top of the model's entry (`context_length`, `max_context_length`, `max_context_window`, `max_model_len`, `context_window` or `n_ctx`) is taken as the one being served, and nothing else is asked.
2. **The server's own API** (`servedWindow`): llama.cpp's `/props`, then LM Studio's `/api/v0/models`. This covers a model listed with no window, and one listed with only `meta.n_ctx_train`, the window it was trained with.
3. The trained window, only where neither native route gives a number.

Zero means unknown: no guard. **Ollama reports no window on any route this reads, and truncates an over-long prompt instead of refusing it, so on Ollama state `contextLength` yourself.** Do the same for a server that puts a trained window at the top of its listing.

What a native route answers is kept for `listingMissMs` (30 seconds), so a server restarted with another `-c` is sized by its new one. A server with neither route is not asked again. Neither route is sent a bearer where there is no key.

The lookup is bounded at ten seconds over all its requests (`lookupTimeoutMs`), or the server's request timeout where that is shorter. Past it `contextLimitFor` answers zero, as it does for an unreachable server, and `listModels` rejects with a `TimeoutError`. Nothing makes `contextLimitFor` reject but its `signal`, whose reason it rejects with; `listModels` and `servedWindow` take one too.

## Estimate tokens

There is no tokenizer. A request is sized as characters over a divisor, which is 4 until a reply has reported a prompt count. From then on it is learned per model server and model: every reply `runTurn` returns feeds `calibrate`, and `charsPerTokenFor` answers the highest of the model's last four readings, which is the lowest token count. A reading from a request with an image, or outside one to eight characters a token, is not taken.

`requestTokens`, `messageTokens`, `contextTokens`, `planCompaction` and `planPrune` all take `{ charsPerToken }`, so your own sizing can use the same number:

```ts
import { capabilitiesFor, charsPerTokenFor, messageTokens } from '@cubicecho/agent-core';

const config = { baseUrl: 'http://localhost:8080/v1', apiKey: '', model: 'qwen3' };
const charsPerToken = charsPerTokenFor(capabilitiesFor(config), config.model);
console.log(messageTokens({ role: 'user', content: 'How long is this?' }, { charsPerToken }));
```

The ratio is a measurement, not a refusal: it is not in `exportCapabilities`, and a restarted process learns it again from its first reply. For exact counts of what a transcript has cost, see [the token ledger](context-window.md#measure-what-messages-cost).

## What is filling the window

`contextTokens` cuts a request four ways, along the four levers there are:

| Part | Is | Shrink it by |
| --- | --- | --- |
| `system` | system and developer messages | shortening the prompt |
| `tools` | the declared schemas | loading them on demand |
| `toolResults` | the `tool` messages | `pruneToolResults` |
| `history` | everything else, call arguments included | compaction |

```ts
import { buildBody, capabilitiesFor, charsPerTokenFor, contextTokens, getClient, runTurn } from '@cubicecho/agent-core';

const config = { baseUrl: 'http://localhost:8080/v1', apiKey: '', model: 'qwen3', maxTokens: 64, temperature: 0.2 };
const supports = capabilitiesFor(config);
const body = buildBody(config, supports, undefined, [{ role: 'user', content: 'Say hello.' }]);
const turn = await runTurn(getClient(config), supports, () => body);

const { system, tools, history, toolResults, total } = contextTokens(body, {
  charsPerToken: charsPerTokenFor(supports, config.model),
  promptTokens: turn.usage.prompt, // optional: what the server said the prompt cost
});
console.log({ system, tools, history, toolResults, total });
```

The parts add up to the total exactly. With `promptTokens` every part is a share of what was charged; without it the total is `requestTokens`. The proportions are a guess either way, and `contextChars` has the exact characters.

An app on `runAgentLoop` has no body to pass and does not need one: each `usage` event's `turn.context` is this breakdown, and `onRequest` is handed the request ([run events](run-events.md#what-each-turn-reports)).

## List a server that is not saved

`listModels` pools a client per URL and remembers the answer. A settings form asking at each keystroke would leave a client behind for every half-typed URL, so it uses `probeEndpoint`, which makes one plain request and remembers nothing:

```ts
import { EndpointProbeError, type ModelInfo, probeEndpoint } from '@cubicecho/agent-core';

export async function modelsFor(baseUrl: string, apiKey: string): Promise<ModelInfo[] | { problem: string }> {
  try {
    return await probeEndpoint({ baseUrl, apiKey });
  } catch (error) {
    if (error instanceof EndpointProbeError) {
      // error.kind is one of `ProbeFailure`, and error.message is fit to show under the field.
      return { problem: error.message };
    }
    throw error;
  }
}
```

It refuses a URL `normalizeBaseUrl` refuses before asking anybody, follows no redirect (so a typed key is never carried to a host nobody typed), reads both OpenAI's `{ data: [...] }` and Ollama's native `{ models: [...] }`, and returns each id once, sorted, at most `limit` of them (500). It is bounded as a lookup is.

Each `ModelInfo` is `{ id, contextLength }`, plus what the entry states: `name`, `description`, and, for an entry a router lists as an agent (`"agent_core": { "kind": "agent" }`), `remoteAgent: true` and `promptParts`, the agent's parts by `name` and `allowedModes`. A field of the wrong type is left out. Run a model with `remoteAgent` as [a remote agent](remote-agents.md).
