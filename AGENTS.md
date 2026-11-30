# AGENTS.md

`@cubicecho/agent-core`: the parts of an OpenAI-compatible agent loop that are the same everywhere.
Client pooling, capability negotiation, retry, streaming, tool loading, run events.

## Commands

| | |
| --- | --- |
| `npm ci` | installs exactly what the lockfile says |
| `npm run check` | `check:biome`, then `check:types` |
| `npm run check:biome` | biome, writing its fixes; CI runs `npx biome ci .`, which writes none |
| `npm run check:types` | `tsc --noEmit` over src, tests and bench |
| `npm test` | vitest, one pass |
| `npm run build` | emits `dist/` |
| `npm run llms` | writes `llms.txt` and `_agents/docs/exports/` from the pages and the exports; gitignored |
| `npm run docs:check` | page sizes, links, the README pointer, and what ships; run `llms` first |

`prepack` runs `build` and `llms`, so the package is built when it is packed or published, not on
`npm ci`, and the published `llms.txt` always matches. An install from a git URL gets no `dist/`:
install from npm.

`tsconfig.json` checks everything and emits nothing; `tsconfig.build.json` is the only config that
emits.

## Stack

Node >= 22, ESM only, strict TypeScript, Biome, Vitest. `openai` is a peer dependency. The site in
`site/` is Eleventy with its own lockfile, and is deployed by `pages.yml`.

## Layout

`src/` has one folder for each concept the package is about, and a module lives in the folder of
the concept it is part of. `tests/` has the same folders: the test for `src/endpoint/client.ts` is
`tests/endpoint/client.test.ts`.

| Folder | The concept |
| --- | --- |
| `src/core` | what every other folder shares, and no concept of its own |
| `src/wire` | what is sent, what comes back, and how it fails |
| `src/endpoint` | one server, and what it turned out to support |
| `src/turn` | one request, negotiated and retried |
| `src/tools` | which tools the model is shown, and what their servers say of them |
| `src/hooks` | what a host is told, and what it may inject |
| `src/context` | keeping a run inside its window |
| `src/run` | the loop, and watching it |
| `src/runtime` | the process's state: scoping it, clearing it, saving it |
| `src/spec` | an agent as a document, and how its prompt is stacked and written |
| `bench` | vitest benchmarks, run by `npm run bench` and not in CI |
| `docs` | the agent document format, argued out; does not ship |
| `_agents/docs` | pages for agents using the package; they ship with it |

`src/index.ts` is the main re-exporter. The one other is `src/spec/entry.ts`, the browser-safe
`./spec` subpath, which re-exports the spec modules and `AGENT_DEFAULTS`, because the fallbacks it
resolves with live in `core/defaults.ts`. `./spec/columns` is the module itself. A folder has no
`index.ts` of its own. Biome sorts the exports in `index.ts` by path, so they are grouped by folder,
and the export index lists them in that order.

`tests/helpers.ts` and `tests/refusals.ts` are at the root of `tests/` because every folder uses
them. A test that covers two modules sits with the one that calls the other.

## Always

- Run `npm run check` and `npm test` before a commit, and `npm run llms` and `npm run docs:check`
  after a docs change.
- Update `_agents/docs/` with an API change. The README keeps only the pitch, the install and one
  quick start, with absolute links.
- Make the first sentence of a doc comment stand alone, because `agent-docs llms` takes it verbatim
  as the index entry for that export. It names any export without one.
- Use the words of `_agents/domain-model.md` in code, tests, docs and commits.
- Import another module by its full path (`../core/guards.ts`).
- Put every chosen number in `core/defaults.ts`, as a member of a group named for what it tunes.

## Ask first

- A public API change or a new dependency.
- Moving or rewriting the format designs in `docs/`.
- Adding to `build` or `prepack`: both run at publish time, so keep unstable APIs out of them.

## Never

- Import anything that needs Node from a module `src/spec/` reaches: `./spec` and `./spec/columns`
  load in a browser.
- Import a config type from a consumer, or ask for more of a config than the function reads.
- Commit `llms.txt` or `_agents/docs/exports/`, or edit the version or `CHANGELOG.md`; releases
  write those. Keep the version out of prose.

## Pointers

- `_agents/domain-model.md` is the domain model: the four levels (session, run, exchange, turn), the
  actors, lifecycles, invariants and a glossary.
- `_agents/coding-standards-todos.md` is the refactor ledger.
- `_agents/merged-behaviour.md` says which server each behaviour was taken from.
- `HOW-IT-WORKS.md` draws the package as it is today.

The generic rules (TypeScript, Biome, doc comments, commits and releases) are in the
`cubicecho_typescript` skill, how a refactor is run is in the `coding-standards` skill, and the docs
rules are in the `agent-docs-standards` skill. This file holds only what is true of this repo.
