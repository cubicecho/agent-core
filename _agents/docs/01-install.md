# Install and run one exchange

Which package to install, which of the three entry points to import from, the smallest complete agent loop, and which page to read next.

```sh
npm install @cubicecho/agent-core openai
```

`openai` is a required peer dependency (`>=6`), so the client this package hands back is the one your code already imports and `instanceof` works across both. ESM only, Node 22 or later. Install from npm: a git install has no `dist/`.

- [Entry points](#entry-points)
- [The smallest loop](#the-smallest-loop)
- [What the package does not do](#what-the-package-does-not-do)
- [Pick a page](#pick-a-page)

## Entry points

| Import from | For | Runs in a browser |
| --- | --- | --- |
| `@cubicecho/agent-core` | Everything: the loop, requests, side tasks, events, hooks, and the two below | No, it needs `node:crypto` and `node:async_hooks` |
| `@cubicecho/agent-core/spec` | Agent documents: parse, layer, export, stack prompt parts | Yes |
| `@cubicecho/agent-core/spec/columns` | Mapping a stored database row onto an agent document and back | Yes |

TypeScript needs `moduleResolution` set to `bundler`, `node16` or `nodenext` to see the subpath types.

## The smallest loop

`runAgentLoop` runs one exchange: it sends the question, runs the tools the model asks for, and repeats until a reply asks for none.

```ts
import { runAgentLoop } from '@cubicecho/agent-core';

const result = await runAgentLoop({
  config: {
    baseUrl: 'http://localhost:8080/v1', // any OpenAI-compatible server
    apiKey: '', // empty for a local server
    model: 'qwen3',
    maxTokens: 0, // the reply's ceiling; 0 sends none
    temperature: 0.2,
    maxToolIterations: 8,
    maxRetries: 2, // absent is no retries at all
  },
  systemPrompt: 'Answer in one sentence.',
  messages: [{ role: 'user', content: 'What is the weather in Oslo?' }],
  tools: [
    {
      type: 'function',
      function: {
        name: 'get_weather',
        description: 'The current weather in a city.',
        parameters: {
          type: 'object',
          properties: { city: { type: 'string' } },
          required: ['city'],
        },
      },
    },
  ],
  // What it returns is what the model reads. What it throws, the model reads too.
  dispatch: async ({ name, args }) => {
    if (name === 'get_weather') {
      return `Sunny, 18 degrees in ${String(args.city)}.`;
    }
    throw new Error(`no such tool: ${name}`);
  },
  onEvent: (event) => {
    if (event.kind === 'output') {
      process.stdout.write(event.text ?? '');
    }
  },
});

console.log(result.turn.content, result.usage.totalTokens, result.metrics.outcome);
```

`config` is structural: any object with those fields will do, such as a settings row or a resolved agent document. See [the config seam](config-seam.md).

## What the package does not do

It does not know what a run is for. The prompt, the tools, what a tool call does, storage and orchestration are the app's. It speaks no MCP: `@cubicecho/agent-mcp-pool` is a tool runner and hook runner whose shapes fit `dispatch`, `catalog` and `hooks.run`, and neither package imports the other.

## Pick a page

| The app | Reads |
| --- | --- |
| Runs an agent with tools | [The agent loop](agent-loop.md), then [tool calls](tool-calls.md) |
| Has more tools than a model chooses well from | [Tool discovery](tool-discovery.md) |
| Hands some calls to a person or another program | [Handing calls back](hand-back.md) |
| Lists the files and documents a run made | [Artifacts](artifacts.md) |
| Runs long conversations | [The context window](context-window.md), [sizing requests](sizing-requests.md) |
| Shows a run while it happens | [Run events](run-events.md) |
| Sends one request, with no loop | [One request](one-request.md), [refusals](refusals.md) |
| Names chats, classifies, summarises, extracts JSON | [Side tasks](side-tasks.md) |
| Stores agents as documents, or imports them | [Agent documents](agent-spec.md) |
| Talks to a model that runs its own loop | [Remote agents](remote-agents.md) |
| Injects memory or context | [Hooks](hooks.md) |
| Has tenants, tests or long-lived processes | [Process state](process-state.md) |
| Configures model servers, or runs llama.cpp with `--parallel` | [The config seam](config-seam.md), [defaults](defaults.md) |

Read [common mistakes](common-mistakes.md) in every case: most of them fail silently.
