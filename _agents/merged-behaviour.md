# Where the merged behaviour came from

The package was extracted from three servers that had each written it: `kanban_server`,
`task_server` and `min-agent`. This says which one each behaviour came from, where they differed.

- `schema-compat`: `kanban_server` and `task_server`'s version, which strips **every** sibling of a
  `$ref` rather than only `default`. `min-agent`'s did the latter, which leaves `nullable` beside
  the surviving `$ref` on `anyOf: [{$ref}, {type: "null"}]`, the shape a schema-generated server
  emits at every optional argument, and a strict validator rejects the tool.
- `tool-loading`: theirs, plus `min-agent`'s `carryOver` and its cap
  (`TOOL_DISCOVERY_DEFAULTS.maxCarried`), which bounds the tool array across the exchanges of a
  conversation. Both suites' assertions are kept.
- `events`: `kanban_server`'s `usage` totals **and** `task_server`'s exchange grouping, including
  its `fold` fix: two blocks in different stages are not one block.
- `retry`: `kanban_server`'s, the only one of the three with the `ContextOverflow` guard.
  `min-agent` had no retry layer at all.
- `agent-loop`: `task_server`'s `length` notice and abort checks, `min-agent`'s parallel dispatch
  with its dedupe (as an option) and its handling of nameless call fragments and empty stored
  arguments, and the ceiling test `task_server` and `kanban_server` agreed on rather than
  `min-agent`'s inverted one.
- `compaction`: `min-agent`'s arithmetic and `SUMMARY_PROMPT`, the only implementation of the
  three. Pruning had none.

## Why the config is not one interface

The three did not agree on the fields. `task_server`'s settings row has no `contextLength`, and
`min-agent` spells it `contextLimit` and carries no retry budget. One interface would have forced
two of them to grow columns they have no use for. The seam is not finished: `idleTimeoutMs` narrows
to the one field it reads, and `getClient` still asks for the whole of `Endpoint`.

The three also spelled "an agent" incompatibly, which is why the agent document exists:
`maxTokens: 0` meant no ceiling in one, inherit in the next and a real ceiling of zero in the third,
and an empty server list meant no tools in one and every tool in another.

## Why exact token counts are not asked for

llama.cpp's `/tokenize` would count exactly, but only after `/apply-template` renders the prompt:
two round trips before every guarded request, on one server. So a request is sized by a measured
ratio instead.
