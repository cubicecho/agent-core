# The config seam

What a configuration has to hold: the narrow interfaces each function reads, base URLs and which key a server gets, request fields the interface cannot spell, and answering a model server in process with your own `fetch`.

- [Structural interfaces](#structural-interfaces)
- [Base URLs](#base-urls)
- [Keys](#keys)
- [Fields the interface cannot spell](#fields-the-interface-cannot-spell)
- [A model server answered in process](#a-model-server-answered-in-process)

## Structural interfaces

No function asks for a whole configuration. Each takes the narrowest shape it reads, and a settings row, a resolved agent or a zod-inferred object satisfies it as it stands. No field has to be grown to call one.

| Interface | Holds |
| --- | --- |
| `Endpoint` | `baseUrl`, `apiKey`, `requestTimeoutSeconds?`, `firstTokenSeconds?`, `fetch?` |
| `ModelParams` | `model`, `maxTokens`, `temperature`, `reasoningEffort?`, `reasoningReplay?`, `singleCallMessages?`, `extraBody?` |
| `RemoteAgentParams` | the same for [a remote agent](remote-agents.md), with sampling optional |
| `ToolPolicy` | `toolDiscovery`, `toolSelectModel`, `maxToolIterations` |
| `RetryPolicy` | `maxRetries`, `loadingTimeoutSeconds?` |
| `AgentConfig` | all of them, plus `systemPrompt` and `contextLength`; no function needs it |

```ts
import { type Endpoint, getClient, type ModelParams } from '@cubicecho/agent-core';

const row = {
  id: 7, // whatever else the row holds
  baseUrl: 'http://localhost:8080/v1',
  apiKey: '',
  model: 'qwen3',
  maxTokens: 0, // zero or less sends no ceiling
  temperature: 0.2,
  reasoningEffort: 'off', // absent or "off" sends none
} satisfies Endpoint & ModelParams & { id: number };

const client = getClient(row); // pooled: the same model server hands back the same client
console.log(client.baseURL);
```

## Base URLs

`normalizeBaseUrl` is the rule by which two base URLs are one model server: http or https, no credentials, query or fragment, scheme and host in lower case, no default port and no trailing slash. Store what it returns, and refuse a URL it answers `null` for. Every cache here compares by it. A URL it refuses still equals itself, trimmed, so a row saved earlier keeps working. A path's case and a `/v1` are not ignored.

## Keys

An empty `apiKey` is sent as the placeholder `NO_KEY`, which a local server ignores. Which key a model server gets is your rule; `resolveApiKey` encodes the conservative one and is not applied for you:

```ts
import { resolveApiKey } from '@cubicecho/agent-core';

const settings = { baseUrl: 'https://api.openai.com/v1', apiKey: 'sk-settings' };
console.log(resolveApiKey({ baseUrl: 'http://box:8080/v1' }, settings)); // NO_KEY: another server
console.log(resolveApiKey({ baseUrl: 'https://API.openai.com/v1/' }, settings)); // sk-settings: the same one
```

A server's own key wins. One naming a base URL of its own, different from the settings it inherits from, gets `NO_KEY` rather than the operator's key or `$OPENAI_API_KEY`. Anything else inherits.

## Fields the interface cannot spell

`top_k`, `min_p`, `repeat_penalty`, llama.cpp's `cache_prompt` and the like go in `extraBody`, which `buildBody` merges in last. It can override `temperature`, but not `model`, `messages`, `stream` or `tools`.

- A field the server refuses by name is latched off for that model and the request sent again ([refusals](refusals.md#fields-that-may-be-dropped)).
- An agent document's `extraBody` cannot set `temperature`, `max_tokens`, `max_completion_tokens` or `reasoning_effort` either: `parseSpec` drops them with a warning.
- Ollama's `options` object is not read on its `/v1` route. Send sampling fields at the top level.
- `agent_core` in `extraBody` is read by the loop, not sent to a model that is not an agent ([agent documents](agent-spec.md#an-apps-own-parts)).

## A model server answered in process

`Endpoint.fetch` sends that model server's requests through your function: chat calls, the listing, the native routes and `probeEndpoint`. Use it for forwarding code, or to test with no server on a port.

```ts
import { runAgentLoop } from '@cubicecho/agent-core';

const chunk = (delta: object, finish: string | null) =>
  `data: ${JSON.stringify({ id: '1', object: 'chat.completion.chunk', created: 0, model: 'fake', choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`;

const forward: typeof fetch = async () =>
  new Response(`${chunk({ content: 'Hello.' }, null)}${chunk({}, 'stop')}data: [DONE]\n\n`, {
    headers: { 'content-type': 'text/event-stream' },
  });

const { turn } = await runAgentLoop({
  config: {
    baseUrl: 'http://in-process/v1',
    apiKey: '',
    model: 'fake',
    maxTokens: 0,
    temperature: 0,
    maxToolIterations: 1,
    fetch: forward,
  },
  messages: [{ role: 'user', content: 'Hello?' }],
  dispatch: async () => '',
});
console.log(turn.content); // Hello.
```

- It is runtime only: never in a document, never resolved, and not part of `endpointKey` or `endpointId`. Add it to the resolved config.
- Every cache of a model server is held once for the global `fetch` and once per function. Two endpoints with one URL and different functions never share a client, a listing or a refusal. **Keep one function, not one per run**, or each run learns every refusal again.
- A side task on the agent's own model server is given its `fetch` by `taskCall`, and so by the loop's `preselect` and `compact`. One on another server never is, since your function may add credentials. To answer every server yourself, set it on each task's endpoint too.
- Pass the endpoint to `exportCapabilities` and `importCapabilities` to read or write the refusals learned through it.

```ts
import { type ResolvedAgent, runAgentLoop } from '@cubicecho/agent-core';

export function run(resolved: ResolvedAgent, forward: typeof fetch, question: string) {
  const tasks = Object.fromEntries(
    Object.entries(resolved.tasks).map(([key, task]) => [
      key,
      { ...task, endpoint: { ...task.endpoint, fetch: forward } },
    ]),
  );
  return runAgentLoop({
    config: { ...resolved, tasks, fetch: forward },
    messages: [{ role: 'user', content: question }],
    dispatch: async () => '',
  });
}
```
