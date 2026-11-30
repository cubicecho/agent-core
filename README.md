<!-- AI agents: read llms.txt and _agents/docs/ for the full, version-matched API. -->

# @cubicecho/agent-core

The endpoint-agnostic half of an OpenAI-compatible agent loop.

An agent that talks to OpenAI, Ollama, llama.cpp, vLLM or OpenRouter through the same API ends up writing
the same plumbing: pooled clients, retries, streaming, tool schemas a server will accept, and working out
what each server refuses. This package is that plumbing, extracted from three servers that had each written
it and drifted apart, until a fix in one was a bug still live in another.

What it does not know is what a run is for. The prompt, the tools, and what a tool call does stay yours.

Site: <https://cubicecho.github.io/agent-core/>

## Install

```sh
npm install @cubicecho/agent-core openai
```

`openai` (version 6 or later) is a peer dependency, so the client this hands back is the one your code
already imports. ESM only, Node 22 or later.

## Quick start

Save this as `agent.mjs` and run `node agent.mjs`, with any OpenAI-compatible server at `BASE_URL`. The
model is shown one tool, calls it, and answers:

```js
import { runAgentLoop } from '@cubicecho/agent-core';

const { turn, usage } = await runAgentLoop({
  config: {
    baseUrl: process.env.BASE_URL ?? 'http://localhost:11434/v1',
    apiKey: process.env.API_KEY ?? '', // empty for a local server
    model: process.env.MODEL ?? 'qwen3',
    maxTokens: 0, // no ceiling on the reply
    temperature: 0.2,
    maxToolIterations: 8,
    maxRetries: 2,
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
  // What it returns is what the model reads.
  dispatch: async ({ args }) => `Sunny, 18 degrees in ${args.city}.`,
  onEvent: (event) => {
    if (event.kind === 'tool-call') {
      console.log('calling', event.name, event.text);
    }
  },
});

console.log(turn.content);
console.log(usage.totalTokens, 'tokens');
```

## What is here

| | |
| --- | --- |
| The loop | one exchange, turn by turn, with the tools between, until the model stops asking |
| One request | streaming, retries, silence timeouts, and a lesser request where a server refuses part of one |
| Tools | schemas made acceptable, loading on demand, preselection, broken calls repaired or recovered from text |
| Long conversations | pruning and compaction that keep the prompt cache, and a ledger of what messages cost |
| Side tasks | one-shot calls for titles, summaries and JSON |
| Watching | an event bus, and metrics for what a run cost |
| Agents as documents | a versioned JSON format that apps parse, layer and run |

## Documentation

How it works, in diagrams: [HOW-IT-WORKS.md](https://github.com/cubicecho/agent-core/blob/main/HOW-IT-WORKS.md)

- [Install and run one exchange](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/01-install.md)
- [The agent loop](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/agent-loop.md)
- [Tool calls](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/tool-calls.md)
- [Tool discovery](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/tool-discovery.md)
- [Handing calls back](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/hand-back.md) to a person or another program
- [Artifacts](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/artifacts.md)
- [The context window](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/context-window.md): pruning and compaction
- [Run events](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/run-events.md) and metrics
- [Hooks](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/hooks.md)
- [One request](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/one-request.md), without the loop
- [Refusals](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/refusals.md)
- [Sizing requests](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/sizing-requests.md)
- [Side tasks](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/side-tasks.md)
- [Remote agents](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/remote-agents.md)
- [Agent documents](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/agent-spec.md)
- [The config seam](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/config-seam.md)
- [Process state](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/process-state.md)
- [Defaults](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/defaults.md)
- [Common mistakes](https://github.com/cubicecho/agent-core/blob/main/_agents/docs/common-mistakes.md)
- [Every page and export](https://cdn.jsdelivr.net/npm/@cubicecho/agent-core/llms.txt), as `llms.txt`
- [Changelog](https://github.com/cubicecho/agent-core/blob/main/CHANGELOG.md)

## License

[MIT](https://github.com/cubicecho/agent-core/blob/main/LICENSE)
