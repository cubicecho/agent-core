# Tool discovery

How tool definitions reach the model when there are many: the three modes, choosing tools before the first turn, the app's own tools, the order tools are declared in, what servers say about themselves, and carrying loaded tools between exchanges.

- [Choose a mode](#choose-a-mode)
- [On demand](#on-demand)
- [Proxied](#proxied)
- [The app's own tools](#the-apps-own-tools)
- [Preselect tools](#preselect-tools)
- [Choose by keywords](#choose-by-keywords)
- [Tool order and the prompt cache](#tool-order-and-the-prompt-cache)
- [Server instructions](#server-instructions)
- [Carry loaded tools](#carry-loaded-tools)

## Choose a mode

| `config.toolDiscovery` | Each request declares | Use it when |
| --- | --- | --- |
| `'eager'` (default) | every tool | there are few tools |
| `'ondemand'` | `load_tools` and what has been loaded | there are many tools, and the server does not cache prompts by prefix |
| `'proxy'` | `load_tools` and `call_tool`, never anything else | there are many tools on a server that caches by prefix, such as llama.cpp |

**On-demand and proxied modes need `catalog`, and are eager without it.** `catalog` is the same tools as names and descriptions, server by server:

```ts
import { type CatalogServer, runAgentLoop, type AgentLoopOptions } from '@cubicecho/agent-core';

const catalog: CatalogServer[] = [
  {
    id: 'files',
    label: 'Files',
    tools: [{ name: 'files__read_file', description: 'Read a file.' }],
    instructions: 'Paths are relative to the project root.',
  },
];

export const run = (options: AgentLoopOptions) =>
  runAgentLoop({
    ...options, // `tools` holds every definition, in every mode
    config: { ...options.config, toolDiscovery: 'ondemand' },
    catalog,
  });
```

## On demand

The catalogue's names ride on the system prompt, the same text on every turn. What is loaded is said in the tool array and in the `load_tools` result, not by marking the catalogue, so a load does not rewrite the head of the prompt.

- A load takes exact names, unambiguous bare names, or a trailing wildcard such as `files__*`. One call loads at most 12 tools. A broader request is refused with its matches listed, and a precise name that does not fit is deferred to the next step. The loop's own cap is fixed; `expandNames` takes one for a loop of your own.
- A model that calls a catalogued tool without loading it gets it loaded and run.
- `call_tool` is honoured here too, for a conversation switched out of proxied mode, unless the app has a tool of that name.
- The result's `loaded` and `used` are for [carrying tools](#carry-loaded-tools) to the next exchange.

## Proxied

A chat template renders the tool array at the head of the prompt, so on a server that caches by prefix an appended definition processes the whole transcript again. Proxied, every turn declares `PROXY_TOOLS` and nothing else.

- A load answers with each new tool's name, description and parameters as a line of JSON in the transcript. Asking again gets a pointer back, unless a `beforeTurn`, a prune or a compaction took the definition out, in which case it is sent again.
- `call_tool` takes `{ name, arguments }`, with `arguments` an object or JSON in a string, and is refused for a name outside the catalogue. It reaches `dispatch` as the tool it names, under the call's own id, so a dispatcher, a watcher and `used` see the same thing in every mode. The transcript keeps the `call_tool`.
- `loaded` comes back empty, and the `loaded` option is not read: what is loaded is what the history holds.
- A preselection is written into the transcript after the question, as a `load_tools` call the model did not make and its result. Both are in `messages`, told to the callbacks and counted.

## The app's own tools

`hostTools` are the app's own, such as a question for a person. They are declared on every turn in every mode and dispatched like any other call, but are never catalogued, loaded or reached through `call_tool`. Their place is after the loop's own definitions, after `tools` in eager mode, and after the shortlist on a preselected first turn. A name in `hostTools` is taken out of `catalog`, `loaded` and `preselected`, and declared once where `tools` has it too.

```ts
import { type AgentLoopOptions, runAgentLoop } from '@cubicecho/agent-core';

export const run = (options: AgentLoopOptions, ask: (question: string) => Promise<string>) =>
  runAgentLoop({
    ...options,
    hostTools: [
      {
        type: 'function',
        function: {
          name: 'ask_person',
          description: 'Ask the person a question.',
          parameters: { type: 'object', properties: { question: { type: 'string' } }, required: ['question'] },
        },
      },
    ],
    dispatch: (call, signal, report) =>
      call.name === 'ask_person' ? ask(String(call.args.question)) : options.dispatch(call, signal, report),
  });
```

To leave those calls for later instead, see [handing calls back](hand-back.md).

## Preselect tools

A small model can choose an exchange's tools before it starts. `preselect: true` has the loop ask `tasks.toolSelect`, else `toolSelectModel`, else the main model. It is off by default, does nothing in eager mode, and runs beside the hooks' gather.

- It asks about the last user message's text. **An app that put hook context on the question itself passes `preselectQuery`**, or tools are picked for what memory recalled.
- The pick is a notice before the first turn (`PRESELECTED_NOTICE` and the names), and the result's `preselected`. A failure is a notice and no preselection.
- Pass your own shortlist as `preselected`. An empty one is an app that has already decided, and nothing is asked.

On demand, a preselection shapes the first turn alone: those tools and the app's own, with no catalogue and no `load_tools`, because a model with the menu in front of it shops. Everything is back from the second turn. That first turn has a request head of its own, so a prompt cache misses twice. `preselectRouting: 'append'` loads the shortlist after whatever was carried and sends the first turn like every other, with the menu back. Which costs more has not been measured; `'exclusive'` is the default.

Called directly, `preselect(config, model, catalog, prompt, options)` reads an empty model as no preselection, words included, and says nothing:

```ts
import { type CatalogServer, preselect } from '@cubicecho/agent-core';

const catalog: CatalogServer[] = [
  { id: 'files', label: 'Files', tools: [{ name: 'files__read_file', description: 'Read a file.' }] },
];
const settings = { baseUrl: 'http://localhost:8080/v1', apiKey: '', model: 'qwen3', toolSelectModel: '' };

const names = await preselect(settings, settings.toolSelectModel || settings.model, catalog, 'Read notes.md', {
  keywords: true,
  onNotice: (message) => console.warn(message),
});
console.log(names);
```

`preselectSystem`, `preselectInput`, `PRESELECT_SCHEMA` and `preselection` are the prompt and the reading of the reply, for an app that makes the call itself. `preselectSystem` and `preselection` take the cap as their last argument.

## Choose by keywords

`keywords: true`, on `preselect` or as `runAgentLoop({ preselect: { keywords: true } })`, scores the request's own words first and spends the model only on what they cannot settle. `preselectByKeywords` is the matcher alone: BM25 over each tool's name, its server's label and its description, with English function words dropped.

Act on `confident`. It means something more distinctive than a word the catalogue shares matched (`minScore`), and the tools the cap left out score well below those it kept (`dropoff`). Matching nothing is not confident, since the words cannot tell a request that needs no tools from one the catalogue does not name. A catalogue of three or four tools rarely is.

## Tool order and the prompt cache

Every request declares its tools in name order, because the tool array is the first thing a prompt cache matches, and an array built from a map or from connection order differs on the next boot. `toolOrder: false` sends your order, and a comparator orders it another way. `orderTools` is the same for a loop of your own, and `buildBody` takes the order as its last argument.

With name order on demand, a newly loaded tool is sorted in and moves every definition after it. `toolOrder: false` keeps a carried array a strict prefix of the new one, with `hostTools` inside it. Proxied and eager, the array is one set for the whole exchange, so the order does not matter to the cache.

## Server instructions

`serverInstructions: true` writes each server's own `instructions` from the catalogue into the system prompt, after `systemPrompt` and before the catalogue: a section per server that said anything, under its label, inside an `untrusted` fence. The text is a third party's, so it is named rather than folded into your prompt.

It is off by default, reads `catalog` in every mode, eager included, and is the same text on every turn. A text over 1000 tokens is cut, and the cut is said after the fence: `serverInstructions: { maxTokensPerServer: 500 }` moves that, and zero keeps it whole. `serverInstructionsPrompt(catalog)` builds the block for an app that assembles its own prompt.

## Carry loaded tools

On demand, hand an exchange's `loaded` back on the next one, bounded with `carryOver` (16 tools unless given a `max`). Past the cap, the earliest names this exchange did not use fall off first.

```ts
import { type AgentLoopResult, carryOver } from '@cubicecho/agent-core';

export const nextLoaded = ({ loaded, used }: AgentLoopResult): string[] => carryOver(loaded, new Set(used));
```
