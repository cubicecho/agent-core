## [9.1.1](https://github.com/cubicecho/agent-core/compare/v9.1.0...v9.1.1) (2026-12-05)


### Bug Fixes

* **wire:** read the session in the extension's { id } shape ([c557f40](https://github.com/cubicecho/agent-core/commit/c557f402b86b33c76681190875335e5f6c394e70))

# [9.1.0](https://github.com/cubicecho/agent-core/compare/v9.0.0...v9.1.0) (2026-12-05)


### Features

* **wire:** name a run's session in MCP _meta ([9b35eee](https://github.com/cubicecho/agent-core/commit/9b35eee452e8d72f2e5392200e20bde5c5c015d8)), closes [cubicecho/mcp#3](https://github.com/cubicecho/mcp/issues/3)

# [9.0.0](https://github.com/cubicecho/agent-core/compare/v8.0.0...v9.0.0) (2026-12-04)


* feat(run)!: let whoever runs a call say what it made, and drop record_artifact ([12dc257](https://github.com/cubicecho/agent-core/commit/12dc2570a02ec26658738ec9ad68eddccebd81ad))


### BREAKING CHANGES

* `artifacts.declare`, `RECORD_ARTIFACT`,
`RECORD_ARTIFACT_TOOL` and `declaredArtifact` are gone. An app that wants
the model to name artifacts offers its own tool, names it as
`artifacts.tool`, and answers it with `ToolAnswer.artifacts`. A declaration
is no longer checked against the locations the exchange's calls touched.

# [8.0.0](https://github.com/cubicecho/agent-core/compare/v7.5.0...v8.0.0) (2026-12-04)


* feat!: hold an answer's content to the values MCP allows ([012d25d](https://github.com/cubicecho/agent-core/commit/012d25d3b3a0f8953ab40ac8722e4b2ba2da9310)), closes [#257](https://github.com/cubicecho/agent-core/issues/257)


### Features

* export what the routers copy for passing questions on ([f84b6e9](https://github.com/cubicecho/agent-core/commit/f84b6e94ef4da9f42e261df339dd98d790d0b051)), closes [#256](https://github.com/cubicecho/agent-core/issues/256) [#257](https://github.com/cubicecho/agent-core/issues/257) [#258](https://github.com/cubicecho/agent-core/issues/258) [#259](https://github.com/cubicecho/agent-core/issues/259)


### BREAKING CHANGES

* ElicitAnswer.content is Record<string, ElicitFieldValue>.
An onElicit that returns other values, such as nested objects, no longer
type-checks, and at run time its answer reaches the server as cancel.

# [7.5.0](https://github.com/cubicecho/agent-core/compare/v7.4.0...v7.5.0) (2026-11-30)


### Features

* ship agent docs in the package ([e6b9d17](https://github.com/cubicecho/agent-core/commit/e6b9d175cb835e15f31f87a82948988a459c6939))

# [7.4.0](https://github.com/cubicecho/agent-core/compare/v7.3.1...v7.4.0) (2026-11-23)


### Features

* **run:** answer a remote agent's request for input with onElicit ([93959a3](https://github.com/cubicecho/agent-core/commit/93959a3fac38368b529f344c26e2cde1ff231966)), closes [#250](https://github.com/cubicecho/agent-core/issues/250)

## [7.3.1](https://github.com/cubicecho/agent-core/compare/v7.3.0...v7.3.1) (2026-11-22)


### Bug Fixes

* **context:** read a changed developer message as the system prompt changing (B46) ([f354ae3](https://github.com/cubicecho/agent-core/commit/f354ae3f4cea71091162714473a37c8c04a9be7e))
* **endpoint:** read a named field before a mentioned response_format (B45) ([2ecb0d3](https://github.com/cubicecho/agent-core/commit/2ecb0d36db640d0b84585ce44093c88d85534a7f))
* **run:** time a run's wallMs by its own events alone (B43) ([8c07af6](https://github.com/cubicecho/agent-core/commit/8c07af6dfc17cd958a7f07e8837b10b6e22b017c))
* **spec:** name a bundled server by one rule everywhere (B44) ([a48260b](https://github.com/cubicecho/agent-core/commit/a48260b7a3dc27060195d9c95e9a44bd5d36e889))

# [7.3.0](https://github.com/cubicecho/agent-core/compare/v7.2.0...v7.3.0) (2026-11-21)


### Features

* **run:** nest one run's events inside another's with RunEvent.via ([aae32e0](https://github.com/cubicecho/agent-core/commit/aae32e04051080bb7b4a3127db39b4e4d02e591a)), closes [#247](https://github.com/cubicecho/agent-core/issues/247)

# [7.2.0](https://github.com/cubicecho/agent-core/compare/v7.1.0...v7.2.0) (2026-11-21)


### Features

* **spec:** let an agent lock sampling settings a layer above may not change ([451d470](https://github.com/cubicecho/agent-core/commit/451d470579f3142937b60ed7fd592f10d988ab59)), closes [#245](https://github.com/cubicecho/agent-core/issues/245)
* **spec:** refuse or drop a request's locked fields, and skip unset ones ([839b507](https://github.com/cubicecho/agent-core/commit/839b5076aed3a0eef75581f30e8fbc33b59ac46d))
* **spec:** rename model.locked to lockedFields and follow the revised issue ([b5619d0](https://github.com/cubicecho/agent-core/commit/b5619d0e44509bb17e3d080b53a519659e3d13db)), closes [#245](https://github.com/cubicecho/agent-core/issues/245)

# [7.1.0](https://github.com/cubicecho/agent-core/compare/v7.0.0...v7.1.0) (2026-11-20)


### Features

* **endpoint:** read a listing entry's name, description and agent card ([84c0bbe](https://github.com/cubicecho/agent-core/commit/84c0bbe5ae5e620acb88a59553b7285d1ce67fe8))

# [7.0.0](https://github.com/cubicecho/agent-core/compare/v6.0.1...v7.0.0) (2026-11-20)


* feat(run)!: carry remote runs' fields under agent_core (A17) ([3948bd5](https://github.com/cubicecho/agent-core/commit/3948bd5001e1f11f7a1f81f61b3d573d42fb4b64))
* feat(run)!: name the loop's prompt option systemPrompt (A15) ([7311813](https://github.com/cubicecho/agent-core/commit/731181397370dec9466dfee95c602360fc9dd41d))
* feat(spec)!: extend or replace a part with a part of its own, by its mode (F1) ([d14b243](https://github.com/cubicecho/agent-core/commit/d14b243c56078ed6d837a0aeae0206bc3797d091))
* feat(spec)!: write parts like chat messages, in version 2 of the document (A16) ([e1cee2c](https://github.com/cubicecho/agent-core/commit/e1cee2ca3cf7f263dd3d5fa0231140aade93485b))


### Bug Fixes

* **hooks:** fence the text of hook context blocks (B41) ([4365dc4](https://github.com/cubicecho/agent-core/commit/4365dc469605530115b27bcdf95bb29da5343575))
* **hooks:** write hook context as hook_context blocks (B42) ([81256ff](https://github.com/cubicecho/agent-core/commit/81256fff6e189c2f6ab29d4234b76fd1acbf276e))
* **spec:** close a code block a part's content leaves open (F3) ([0c2cafa](https://github.com/cubicecho/agent-core/commit/0c2cafa248c38d599f8ed7ff1221786052dec080))


### Features

* **run:** stack and lay out the prompt in the loop (F2, F4, F5) ([732c390](https://github.com/cubicecho/agent-core/commit/732c39052d5051bd3ea509caecb4d164e34971f6))
* **spec:** name the prompt's modes, layouts, owners and stacked parts ([f37de3d](https://github.com/cubicecho/agent-core/commit/f37de3d883f85c4cff44d3c70fa56f8840b4e52a))
* **spec:** serve the layout writers on the ./spec subpath ([91d84a5](https://github.com/cubicecho/agent-core/commit/91d84a5fa3517c0c98bc18de98d983ed98cc7e24))
* **spec:** stack an app's parts on an agent's with stackAppParts (F2) ([ca9c644](https://github.com/cubicecho/agent-core/commit/ca9c64497e170d47c781994757004c930ec32b83))
* **spec:** write prompt parts in the xml and markdown layouts (F3) ([ab54e29](https://github.com/cubicecho/agent-core/commit/ab54e299c2dab24d98f4aa6981c80cad0de05325))
* **tools:** write server instructions and the catalogue in each layout (F4) ([0bfbb3c](https://github.com/cubicecho/agent-core/commit/0bfbb3c9c674fabd8358f36cb84a51c8792c98f7))
* **wire:** fence every tag the prompt's layout writes (R50) ([28bb7eb](https://github.com/cubicecho/agent-core/commit/28bb7eb804faf18a4e69829cbcd0442a5372e4db))


### BREAKING CHANGES

* ResolvedAgent.prompt is readonly StackedPart[]: each part
carries owner "agent", and a part added by a mode carries its mark.
* AGENT_SPEC is cubicecho.agent/2, and a version 1 document is
refused; run it through upgradeSpec first. PromptPart is { role, name,
content, mode?, allowedModes? } in place of { id, text?, ref? }, and REF_FILE
and REF_URL are removed. ResolvedAgent gains promptLayout. A column's
prompt.<name> path writes { role: "system", name, content }.
* `PROGRESS_FIELD` is now `"agent_core"`, and remote mode
writes and reads `agent_core` instead of `ai_router`. Move an app's own
`extraBody.ai_router` fields to `extraBody.agent_core`, and upgrade the
agent server in the same release; nothing reads the old name. A server
that still uses `ai_router` can be named with `progressField`.
* `AgentLoopOptions.system` is now `systemPrompt`. Rename
the option where `runAgentLoop` is called; the text it takes and what the
loop sends are unchanged.

## [6.0.1](https://github.com/cubicecho/agent-core/compare/v6.0.0...v6.0.1) (2026-11-18)


### Bug Fixes

* **spec:** a prompt part's text or reference replaces the one below it (B39) ([ea0850b](https://github.com/cubicecho/agent-core/commit/ea0850bbd40c1fb1ad166ee092f8db06d15f3120))

# [6.0.0](https://github.com/cubicecho/agent-core/compare/v5.0.0...v6.0.0) (2026-11-18)


* feat!: drop the hooks' names from before 5.0.0 ([39e87c7](https://github.com/cubicecho/agent-core/commit/39e87c7cd8c40a575734276d0dc0b47417edaa1b))
* feat!: drop the no-thinking-hints flag kept for old snapshots (R49) ([381b4aa](https://github.com/cubicecho/agent-core/commit/381b4aa7e656bfb547b3c83f77037f88e8bcc3ab))
* feat!: export the default groups in place of the lone constants ([c5e4428](https://github.com/cubicecho/agent-core/commit/c5e4428b1bee0fedfa9d210f667f78dbdd54be5c))
* feat!: honour a beforeCompact veto in the loop's own compaction ([1d7a346](https://github.com/cubicecho/agent-core/commit/1d7a34624ec9760b862c9cc64d527eb1d7f5bd87))
* feat!: name how an exchange ended ExchangeOutcome ([e1bd44d](https://github.com/cubicecho/agent-core/commit/e1bd44d84b60b786c0d6a7cf16d86340f6c514d0))
* feat!: name the result's hook notes afterExchange ([c440a67](https://github.com/cubicecho/agent-core/commit/c440a67b667fcf930aa4584b27b63bbf0c3cb0c8))
* feat!: rename the public names that meant two things ([0d3c247](https://github.com/cubicecho/agent-core/commit/0d3c247feb6a854a864c8c8cea5fccaa44a98dd3))
* feat!: send a side task through runTurn, as a turn is sent ([86264e9](https://github.com/cubicecho/agent-core/commit/86264e94883ec0b74408c66326e1d4f2e119950d))
* feat!: send an exchange's start and end from the loop ([9e7991d](https://github.com/cubicecho/agent-core/commit/9e7991dca09740d3b60e03843f35a1808fe3c3fe))
* feat!: stop reading run events stored before 5.0.0 ([18e115c](https://github.com/cubicecho/agent-core/commit/18e115c7be141d3f6912d1df338ba88fc0435489))
* feat!: write the model's and the app's text in plain words ([eb680a4](https://github.com/cubicecho/agent-core/commit/eb680a4f05193d09f9ff3512607889e567bf4cee))
* fix!: key every model-server cache on its URL, key and fetch ([82c50b3](https://github.com/cubicecho/agent-core/commit/82c50b3194fa4606f296b61034129f74614fdd13))


### Bug Fixes

* **endpoint:** read a refused field in Mistral's and Groq's wordings ([ab8e380](https://github.com/cubicecho/agent-core/commit/ab8e380458fac3d16d6bf5a01ec2cf75102bbfd8))
* forget a served context window on the slot count's timer ([9beedba](https://github.com/cubicecho/agent-core/commit/9beedba3d2c360c83babc267afe8ed0c546314ac))
* ignore keys that are not settings in the configure functions ([39d27d1](https://github.com/cubicecho/agent-core/commit/39d27d10f0b2725f080c78a44e1f51427df8b1d1))
* keep the text of a prompt part that also has a ref ([41aeb32](https://github.com/cubicecho/agent-core/commit/41aeb327b0fce7ed938d96cc3befa4b59dbd4462))
* keep tool-call recovery out of every scratchpad ([5f47709](https://github.com/cubicecho/agent-core/commit/5f477096e2e33946121ceeb8c10e47cadb62c2b2))
* let gather survive an onNote that throws ([a49c6f7](https://github.com/cubicecho/agent-core/commit/a49c6f7a7916dd10c10a59d23e77a1ad1fd691d4))
* name every option a remote agent sets aside in its notice ([f9d9c22](https://github.com/cubicecho/agent-core/commit/f9d9c221335bbc8ebed9d82ac5dcd7b1d7fe37ad))
* quote a task key that holds a dot in parseSpec's warnings ([0b130bb](https://github.com/cubicecho/agent-core/commit/0b130bb1b2a214bee700757170725437d96d5923))


### BREAKING CHANGES

* these exports are removed. Read the member instead:
- COMPACT_AT -> COMPACTION_DEFAULTS.compactAtShare
- KEEP_RATIO -> COMPACTION_DEFAULTS.keepShare
- PRUNE_SHARE -> PRUNE_DEFAULTS.minShare
- HOOK_CONTEXT_TOKENS -> HOOK_DEFAULTS.contextTokens
- HOOK_PREFACE -> HOOK_DEFAULTS.preface
- SMALLEST_LIKELY_WINDOW -> REQUEST_SIZE_DEFAULTS.smallestLikelyWindowTokens
- SERVER_INSTRUCTION_TOKENS -> TOOL_DISCOVERY_DEFAULTS.serverInstructionTokens
- RESOLVED_DEFAULTS -> AGENT_DEFAULTS, from the main entry and from
  @cubicecho/agent-core/spec
The values are unchanged. AGENT_DEFAULTS is frozen and typed
Readonly<AgentSettings>, where RESOLVED_DEFAULTS was an as-const
literal, so its members widen to number and the ToolDiscovery union.
* ModelCapabilities.thinkingHints is gone, and
CAPABILITY_SNAPSHOT_VERSION is 2. importCapabilities refuses a version 1
snapshot (it returns false), so the latches in it are learned again on
the next requests. Read a model's refusal of the hints as
refusedFields.has('chat_template_kwargs').
* renamed, with no aliases:
- compact (wire/tokens.ts, the token-count formatter) -> formatTokens
- firstTokenMs(config) (the first-chunk limit) -> firstTokenLimitMs(config);
  TurnUsage.firstTokenMs, the measured wait, keeps its name
- timeoutMs(config) (the idle timeout) -> idleTimeoutMs(config)
- StreamTurnOptions.startInReasoning -> startInScratchpad
- FenceSplitterOptions.startInside -> startInScratchpad
* capabilitiesFor takes the model server as one object,
capabilitiesFor({ baseUrl, apiKey, fetch }), in place of
capabilitiesFor(baseUrl, apiKey). A whole Endpoint will do. An app that
sends through its own fetch passes it to exportCapabilities and
importCapabilities to keep its latches across a restart; without it,
those latches are no longer in the snapshot.
* a side task is a streamed request (`stream: true`, and
`stream_options` where the server takes it), so an `Endpoint.fetch` that
answers one in process must answer it as a stream. It now retries a lost
request (a dropped connection, a 429 or 5xx, a silent server) twice by
default and waits up to two minutes for a loading model, so it can take
longer before it fails. Its first chunk is waited for for
`requestTimeoutSeconds`, between chunks too. The latching rules change: a
refusal that names nothing is no longer retried without the hints and the
effort, and fails the side task (`tryAsk` makes that no answer and a
notice); the hints are latched only when a refusal names them, into
`refusedFields`, and no longer into `ModelCapabilities.thinkingHints`,
which is only read now, for a snapshot that set it. The notice for a
refused hint is `negotiate`'s ("m does not take chat_template_kwargs;
retrying without it"), and a snapshot shows the latch in `refusedFields`.
* runAgentLoop emits `exchange` first and `exchange-end`
last. An app that emitted its own `exchange` event around a loop, or set
`exchange` on its events by hand, passes `exchange: '<name>'` to
runAgentLoop instead and stops sending them, or each exchange is counted
twice. RunEventKind gains `ExchangeEnd` ('exchange-end'), and RunEvent
gains optional `outcome` and `pending`: exhaustive switches over the kind
add a case. runMetrics' outcome now comes from `exchange-end` events: a
`done` naming a tool no longer reads as `ended`, a `done` after a turn no
longer reads as `answered` or `truncated`, and a `wait` alone no longer
reads as `waiting`; events with no `exchange-end` have no outcome unless a
`done` was not ok. An app that sent `done` with the ending call for
runMetrics' sake can drop those fields.
* AgentLoopResult.afterTurn is renamed afterExchange, with
no alias. Replace `await result.afterTurn` with
`await result.afterExchange`; the promise and its notes are unchanged.
* RunOutcome is renamed ExchangeOutcome, with no alias.
Replace `RunOutcome` with `ExchangeOutcome` in imports, values and types;
the string values are unchanged. A switch over the outcome gains a
`stopped` case.
* fold and runMetrics no longer rename a `step` event or
field, and progressEvent and progressEvents reject an event that has no
`exchange` string. An app that keeps 4.x events renames them as it reads
them back: `kind: 'step'` becomes `kind: 'exchange'`, and the `step` field
becomes `exchange`.
* `HookEvent.BeforeTurn` and `HookEvent.AfterTurn` are
gone: use `HookEvent.BeforeExchange` and `HookEvent.AfterExchange`.
`runAgentLoop`'s `beforeStep` option is gone: use `beforeTurn`, which takes
the same arguments. The `StepWindow` type is gone: use `TurnWindow`.
parseSpec no longer reads `beforeTurn` or `afterTurn` as a hook's `on`, and
resolveAgentSpec and exportSpec no longer rename them: a hook bound to one
is dropped as an unknown event. Stored agent documents and hook rows need
a one-time rename of `beforeTurn` to `beforeExchange` and `afterTurn` to
`afterExchange`.
* with `compact` and hooks that fire `beforeCompact`, the
loop now waits for those hooks before writing a summary, and a hook whose
outcome carries `veto` stops the compaction. To keep the old behaviour
(hooks run beside the summary, no veto read), pass
`hooks: { ..., honourVeto: false }` to runAgentLoop.
* the text the model is sent changes. The placeholder
results and the record_artifact definition are part of the prompt, so a
transcript or tool list cached under the old wording misses the prompt
cache once. Apps that match the old notice or placeholder text must
match the new wording.

# [5.0.0](https://github.com/cubicecho/agent-core/compare/v4.30.0...v5.0.0) (2026-11-18)


* feat!: call a turn a turn, not a step ([4582bd6](https://github.com/cubicecho/agent-core/commit/4582bd64e0b10125839b88ac654a0202cc6bd102))
* feat!: name the events that mark exchanges after exchanges ([7f5bd1d](https://github.com/cubicecho/agent-core/commit/7f5bd1db65ea1fca62d6e1c92d159724a1b89221))
* feat!: name the exchange's hook events beforeExchange and afterExchange ([79d61c8](https://github.com/cubicecho/agent-core/commit/79d61c865ded503ee332eb4473db3cce47dea8e2))
* feat!: retire the deprecated usage names and the hooks' events option ([4593a50](https://github.com/cubicecho/agent-core/commit/4593a50c82253c198bd93a9f7ee2a0d4dd861078))


### BREAKING CHANGES

* RunEventKind.Step, RunEvent.step and RunMetrics.steps
are gone, and the bus, watch, history and stamp produce
`kind: 'exchange'` and an `exchange` field instead of `kind: 'step'` and
`step`. Migrate by emitting RunEventKind.Exchange and setting `exchange`
where `step` was set, reading `event.exchange` and `metrics.exchanges`,
and matching the raw string 'exchange' where code matched 'step'. Events
stored or relayed under the old names need no migration for fold,
runMetrics, progressEvent and progressEvents; code that reads a stored
event's `step` field itself must read `exchange` and fall back to
`step` for old rows. Upgrade task_server and ai-router together.
* hook runners are now called with 'beforeExchange' and
'afterExchange' instead of 'beforeTurn' and 'afterTurn', and HOOK_EVENTS
and INJECT_EVENTS hold the new strings. Code comparing against
HookEvent.BeforeTurn or HookEvent.AfterTurn keeps working; code
comparing against the raw strings 'beforeTurn' or 'afterTurn' (in a
runner, in a list passed to gather or hooks.fire, or in parseSpec's
`events` option) no longer matches. Migrate by using
HookEvent.BeforeExchange and HookEvent.AfterExchange, or the strings
'beforeExchange' and 'afterExchange'. AgentLoopResult.afterTurn keeps
its name.
* `LoopUsage` is `UsageTotals`, and `AgentLoopHooks.events`
is gone.

- `result.usage` and a failed exchange's `usage` (`failedRun(error).usage`,
  `AgentLoopError.usage`, `AgentLoopOverflow.usage`) no longer carry
  `prompt`, `completion`, `total` and `cached`. Read `promptTokens`,
  `completionTokens`, `totalTokens` and `cachedTokens`, the same numbers,
  and `cacheReported` for whether a cache count was reported. A turn's own
  `TurnUsage` keeps its short names.
- `hooks.events` is no longer read. Without `fire` the loop fires
  `beforeTurn`, `beforeCompact` and `afterTurn`, as `events` left out did.
  An app that passed `events: [...]` passes
  `fire: [...events, HookEvent.BeforeCompact, HookEvent.AfterTurn]`
  instead, leaving out whichever of the two it fires itself.
* the turn number is `turn` where it was `step`.

Aliased, deprecated, and still working:
- `beforeStep` is read where `beforeTurn` is not given. Rename the option
  to `beforeTurn`; it is handed the same arguments.
- `StepWindow` is a type alias of `TurnWindow`. Rename the import.

Not aliased (fields of objects the loop hands over):
- `AgentLoopRequest.step` is `AgentLoopRequest.turn`. In `onRequest`,
  read `request.turn` for `request.step`.
- `RunArtifact.step` is `RunArtifact.turn`, on `result.artifacts` and on
  `failedRun(error).artifacts`. Read `artifact.turn` for `artifact.step`.

Positional parameters, renamed in the types only: the second argument of
`beforeTurn`, `onTurn` and `onMessage` is named `turn` (was `step`), and
the `Turn` they are handed beside it is named `reply` (`onTurn`'s first,
`onMessage`'s third; was `turn`). Same positions and values, so a callback
needs no change.

# [4.30.0](https://github.com/cubicecho/agent-core/compare/v4.29.0...v4.30.0) (2026-11-18)


### Bug Fixes

* **endpoint:** a slot allocator reads the pool as it is now (B14) ([e7b668e](https://github.com/cubicecho/agent-core/commit/e7b668e66c050db05b1de3c92926567884157be0))
* **events:** keep a waiting run's stream until its done (B15) ([15023f2](https://github.com/cubicecho/agent-core/commit/15023f214aeb950a68e90296dfb9f75603dda840))
* **events:** pair a tool's result with its call by id (B13) ([68c3b8d](https://github.com/cubicecho/agent-core/commit/68c3b8d7c5117ded72caf9bdad2982e293dc70cd))
* **hooks:** notify and consult never reject when onNote throws (B7) ([4c974a6](https://github.com/cubicecho/agent-core/commit/4c974a6f6205f5933f203a8980718145da41244b))
* **spec:** an empty id, name or description overrides the layer below (B10) ([1632605](https://github.com/cubicecho/agent-core/commit/1632605d9fc46bfb580efd0dc13354fd0a477332))
* **spec:** an empty prompt-part text deletes the part, ref included (B9) ([2f2ff14](https://github.com/cubicecho/agent-core/commit/2f2ff14d305e6cf3fa9d99a19dec0dba5328395e))
* **spec:** quote a dropped path's key that holds a dot (B18) ([f6656b7](https://github.com/cubicecho/agent-core/commit/f6656b797a273cb4a693b38ddd28d8d3bb7bfab7))
* **spec:** re-check a hook's inject and veto after layers merge (B8) ([168e6ba](https://github.com/cubicecho/agent-core/commit/168e6babac9c4fd5cfd760dca7328d9392bdbda5))
* **spec:** resolving drops the extraBody fields something else sets (B11) ([a7109e1](https://github.com/cubicecho/agent-core/commit/a7109e1cfccbc46c143af5b3169f376c07e3768e)), closes [#222](https://github.com/cubicecho/agent-core/issues/222)
* **turn:** leave latching a refused reasoning effort to negotiate (B20) ([64ed163](https://github.com/cubicecho/agent-core/commit/64ed163db173bd0c08b77ed21d0e6f1c554c40cd))
* **wire:** keep Turn.reasoning in arrival order (B19) ([90a83b1](https://github.com/cubicecho/agent-core/commit/90a83b116f56ac31e5aaf0c667838b88493e94db))
* **wire:** recoverToolCalls skips every DEFAULT_FENCES scratchpad (B12) ([21b3266](https://github.com/cubicecho/agent-core/commit/21b32665c7fe49433d97136078d1b19f1bbf4942))


### Features

* export OnNotice and EndpointIdentity from the package root (A4) ([d522ecd](https://github.com/cubicecho/agent-core/commit/d522ecd83eb45e028057a996a424087a2912e644))

# [4.29.0](https://github.com/cubicecho/agent-core/compare/v4.28.0...v4.29.0) (2026-11-18)


### Bug Fixes

* **run:** a handed-back call is not counted in used ([0289741](https://github.com/cubicecho/agent-core/commit/02897419da440707f43ae9740f0b4984d756d052))


### Features

* **run:** hand calls back to the host and wait, instead of ending the run ([097641a](https://github.com/cubicecho/agent-core/commit/097641ac5dd225e860495aacebd9f8c95bc26b78)), closes [#227](https://github.com/cubicecho/agent-core/issues/227)

# [4.28.0](https://github.com/cubicecho/agent-core/compare/v4.27.0...v4.28.0) (2026-11-18)


### Features

* export stamp, for hosts that number and store run events themselves ([0cfb689](https://github.com/cubicecho/agent-core/commit/0cfb6894a90e3fdff643b26ad03dbaa10ebfe44d)), closes [#229](https://github.com/cubicecho/agent-core/issues/229)
* **loop:** name the field a remote agent's progress travels under ([0b11ad2](https://github.com/cubicecho/agent-core/commit/0b11ad29daf54aff349363ab21aef2135e9aa908))
* **loop:** run against a remote agent, with a progress-chunk codec and a retry idempotency key ([4f56b66](https://github.com/cubicecho/agent-core/commit/4f56b661de4f0e6ebd7f711f45323414a19d3847)), closes [#223](https://github.com/cubicecho/agent-core/issues/223)

# [4.27.0](https://github.com/cubicecho/agent-core/compare/v4.26.1...v4.27.0) (2026-11-18)


### Features

* **loop:** mint every tool call id, as an option, for hosts that match answers across runs ([cf3c3c6](https://github.com/cubicecho/agent-core/commit/cf3c3c6cfffbffc053dc20693259ffaf389e5024)), closes [#228](https://github.com/cubicecho/agent-core/issues/228)

## [4.26.1](https://github.com/cubicecho/agent-core/compare/v4.26.0...v4.26.1) (2026-11-18)


### Bug Fixes

* **spec:** drop the body fields a document spells elsewhere from its extraBody ([024852e](https://github.com/cubicecho/agent-core/commit/024852e561c4db24703a7a019d5e163f3aebe8f0)), closes [#222](https://github.com/cubicecho/agent-core/issues/222)

# [4.26.0](https://github.com/cubicecho/agent-core/compare/v4.25.0...v4.26.0) (2026-11-18)


### Features

* **endpoint:** an optional fetch, so a host answers an endpoint's requests in process ([2d433c8](https://github.com/cubicecho/agent-core/commit/2d433c880a34761962d5f34d01160ddee8d727a7)), closes [#224](https://github.com/cubicecho/agent-core/issues/224)

# [4.25.0](https://github.com/cubicecho/agent-core/compare/v4.24.0...v4.25.0) (2026-11-11)


### Features

* **loop:** take a person's input mid-run with takeInput ([64c717a](https://github.com/cubicecho/agent-core/commit/64c717a5f897c25446bf939c8732aba540acb240))

# [4.24.0](https://github.com/cubicecho/agent-core/compare/v4.23.9...v4.24.0) (2026-11-11)


### Features

* **hooks:** tell afterTurn the question as typed, in the host's numbering ([d6c3554](https://github.com/cubicecho/agent-core/commit/d6c35549be3c7f6b371e1d384484352358c67508)), closes [#218](https://github.com/cubicecho/agent-core/issues/218)

## [4.23.9](https://github.com/cubicecho/agent-core/compare/v4.23.8...v4.23.9) (2026-11-11)


### Bug Fixes

* **run:** keep proxied loads a rewrite left in place, and give a failure its ledger ([8334eeb](https://github.com/cubicecho/agent-core/commit/8334eeb6e4ea8165e40cedba9b2731f4d4efa41b)), closes [#217](https://github.com/cubicecho/agent-core/issues/217)

## [4.23.8](https://github.com/cubicecho/agent-core/compare/v4.23.7...v4.23.8) (2026-11-11)


### Bug Fixes

* replay one tool call per message for templates that render no more ([70681de](https://github.com/cubicecho/agent-core/commit/70681de77a0aaf5c98ceb99f77c9fe096bb247bb)), closes [#206](https://github.com/cubicecho/agent-core/issues/206)

## [4.23.7](https://github.com/cubicecho/agent-core/compare/v4.23.6...v4.23.7) (2026-11-11)


### Bug Fixes

* send gemini thought signatures and openrouter reasoning blocks back ([85a8470](https://github.com/cubicecho/agent-core/commit/85a8470c712effd80e66f4a63ccc975d1a0a5e81)), closes [#204](https://github.com/cubicecho/agent-core/issues/204)

## [4.23.6](https://github.com/cubicecho/agent-core/compare/v4.23.5...v4.23.6) (2026-11-11)


### Bug Fixes

* **run:** mark a failed tool call in its text, and never send it empty ([2933a41](https://github.com/cubicecho/agent-core/commit/2933a41534a4550734bba6cae51ea70e500931d4)), closes [#207](https://github.com/cubicecho/agent-core/issues/207)

## [4.23.5](https://github.com/cubicecho/agent-core/compare/v4.23.4...v4.23.5) (2026-11-11)


### Bug Fixes

* **endpoint:** step a template's refused reasoning effort up the ladder ([7d3671a](https://github.com/cubicecho/agent-core/commit/7d3671ade31048fb8e5cd0efa7505e121463ec4e)), closes [#205](https://github.com/cubicecho/agent-core/issues/205)

## [4.23.4](https://github.com/cubicecho/agent-core/compare/v4.23.3...v4.23.4) (2026-11-11)


### Bug Fixes

* **turn:** send vLLM the fields that make a continuation a prefill ([3bf9da3](https://github.com/cubicecho/agent-core/commit/3bf9da3aa0f2d12081c5cf8a464c7160321f0390)), closes [#203](https://github.com/cubicecho/agent-core/issues/203)

## [4.23.3](https://github.com/cubicecho/agent-core/compare/v4.23.2...v4.23.3) (2026-11-11)


### Bug Fixes

* **run:** never write an assistant message with neither text nor calls ([dacf665](https://github.com/cubicecho/agent-core/commit/dacf665df30a10ced9c36322f959bd336a409937)), closes [#202](https://github.com/cubicecho/agent-core/issues/202)

## [4.23.2](https://github.com/cubicecho/agent-core/compare/v4.23.1...v4.23.2) (2026-11-11)


### Bug Fixes

* mint every made-up tool-call id as nine alphanumerics, unique in the run ([dc9cd47](https://github.com/cubicecho/agent-core/commit/dc9cd47b8d1e3935b79a7ff831949110e877938b)), closes [#201](https://github.com/cubicecho/agent-core/issues/201)

## [4.23.1](https://github.com/cubicecho/agent-core/compare/v4.23.0...v4.23.1) (2026-11-11)


### Bug Fixes

* send a fold's summary as conversation, never as a second system message ([8005d76](https://github.com/cubicecho/agent-core/commit/8005d768b74c4f765a9372aa95b7c47c4743d0da)), closes [#200](https://github.com/cubicecho/agent-core/issues/200)

# [4.23.0](https://github.com/cubicecho/agent-core/compare/v4.22.0...v4.23.0) (2026-11-11)


### Features

* **run:** echo reasoning in the field it came in, and replay all of it ([2276903](https://github.com/cubicecho/agent-core/commit/2276903c9c78bc499a32af9024cca1079c5dfad3)), closes [#197](https://github.com/cubicecho/agent-core/issues/197)

# [4.22.0](https://github.com/cubicecho/agent-core/compare/v4.21.0...v4.22.0) (2026-11-11)


### Features

* **run:** replay the model's reasoning as reasoning_content ([a3e5277](https://github.com/cubicecho/agent-core/commit/a3e5277a34d7fe9cbf173d92c2b6b6dc38a8c336)), closes [#197](https://github.com/cubicecho/agent-core/issues/197)

# [4.21.0](https://github.com/cubicecho/agent-core/compare/v4.20.0...v4.21.0) (2026-11-11)


### Features

* **run:** collect declared and detected artifacts, opt-in ([7c67348](https://github.com/cubicecho/agent-core/commit/7c673486cabba7ef05b1708f1a21d9fce2d5e7ef)), closes [#165](https://github.com/cubicecho/agent-core/issues/165) [#180](https://github.com/cubicecho/agent-core/issues/180)

# [4.20.0](https://github.com/cubicecho/agent-core/compare/v4.19.0...v4.20.0) (2026-11-11)


### Features

* **run:** hand hosts the model's raw tool arguments and message ([74c57cc](https://github.com/cubicecho/agent-core/commit/74c57ccd6901697ea632885dcf80097f10959ceb)), closes [#179](https://github.com/cubicecho/agent-core/issues/179)

# [4.19.0](https://github.com/cubicecho/agent-core/compare/v4.18.0...v4.19.0) (2026-11-11)


### Features

* **run:** one usage spelling, a cacheReported flag, and metrics complete across loops ([d0524b6](https://github.com/cubicecho/agent-core/commit/d0524b6ff538aee7f44e82eb1b6632ee5493ab5f)), closes [#178](https://github.com/cubicecho/agent-core/issues/178)

# [4.18.0](https://github.com/cubicecho/agent-core/compare/v4.17.0...v4.18.0) (2026-11-11)


### Features

* **run:** keep the in-flight reply on AgentLoopFailure as partial ([dc7283f](https://github.com/cubicecho/agent-core/commit/dc7283f5ba3d570516d479482048a42cc5b9d7a9)), closes [#121](https://github.com/cubicecho/agent-core/issues/121) [#177](https://github.com/cubicecho/agent-core/issues/177)

# [4.17.0](https://github.com/cubicecho/agent-core/compare/v4.16.0...v4.17.0) (2026-11-11)


### Features

* **run:** declare a host's own tools in every discovery mode ([e9ab891](https://github.com/cubicecho/agent-core/commit/e9ab8919c63615c8b41653bf2f551e76a0476f00)), closes [#176](https://github.com/cubicecho/agent-core/issues/176)

# [4.16.0](https://github.com/cubicecho/agent-core/compare/v4.15.0...v4.16.0) (2026-11-11)


### Features

* **context:** plan a prune boundary that keeps the prompt cache ([c86aca0](https://github.com/cubicecho/agent-core/commit/c86aca00b686d510e81c3fb7b2466ecf0937cbb9)), closes [#175](https://github.com/cubicecho/agent-core/issues/175)

# [4.15.0](https://github.com/cubicecho/agent-core/compare/v4.14.0...v4.15.0) (2026-11-11)


### Features

* **run:** let a host choose which hook events runAgentLoop fires ([0f0156e](https://github.com/cubicecho/agent-core/commit/0f0156ed34019d1544662eb37e08b8148ddb1beb)), closes [#174](https://github.com/cubicecho/agent-core/issues/174)

# [4.14.0](https://github.com/cubicecho/agent-core/compare/v4.13.0...v4.14.0) (2026-11-11)


### Features

* **run:** preselect on the question as written, beside the hooks' gather ([bf86b8f](https://github.com/cubicecho/agent-core/commit/bf86b8fd302e3aae111f666a7a130c3cbfabe038)), closes [#173](https://github.com/cubicecho/agent-core/issues/173)

# [4.13.0](https://github.com/cubicecho/agent-core/compare/v4.12.0...v4.13.0) (2026-11-11)


### Features

* **spec:** a column table from a stored row to a spec layer and back ([1a5c934](https://github.com/cubicecho/agent-core/commit/1a5c934a47682c78d0d81eddf22896fc6120d21b)), closes [#172](https://github.com/cubicecho/agent-core/issues/172)

# [4.12.0](https://github.com/cubicecho/agent-core/compare/v4.11.0...v4.12.0) (2026-11-11)


### Features

* **endpoint:** one base-url rule, probeEndpoint, and two probe fixes ([1617867](https://github.com/cubicecho/agent-core/commit/16178672fe2c787019a9f89a79acf51265368b2a)), closes [#171](https://github.com/cubicecho/agent-core/issues/171)

# [4.11.0](https://github.com/cubicecho/agent-core/compare/v4.10.0...v4.11.0) (2026-11-11)


### Features

* **run:** let a tool call end the run cleanly, without an abort ([975fb4b](https://github.com/cubicecho/agent-core/commit/975fb4bd27a34815d765bd5403f1ef0088889384)), closes [#170](https://github.com/cubicecho/agent-core/issues/170)

# [4.10.0](https://github.com/cubicecho/agent-core/compare/v4.9.0...v4.10.0) (2026-11-11)


### Features

* a server-log run event, and a report argument on dispatch to emit it ([93c1712](https://github.com/cubicecho/agent-core/commit/93c17121a789bec5db38d80c9ad3c4ba452df882)), closes [#169](https://github.com/cubicecho/agent-core/issues/169)

# [4.9.0](https://github.com/cubicecho/agent-core/compare/v4.8.0...v4.9.0) (2026-11-10)


### Features

* **run:** pin each session to a llama.cpp slot ([275c1fd](https://github.com/cubicecho/agent-core/commit/275c1fd40c724242adc90ddb6b42ecf7025e2565)), closes [#168](https://github.com/cubicecho/agent-core/issues/168)

# [4.8.0](https://github.com/cubicecho/agent-core/compare/v4.7.0...v4.8.0) (2026-11-10)


### Features

* **tools:** put the servers' instructions in the system prompt ([21d761e](https://github.com/cubicecho/agent-core/commit/21d761ebe025c95c7c215e2228046b19213ad319)), closes [#167](https://github.com/cubicecho/agent-core/issues/167)

# [4.7.0](https://github.com/cubicecho/agent-core/compare/v4.6.0...v4.7.0) (2026-11-10)


### Features

* **run:** let parallel take a predicate, running reads together ([f670375](https://github.com/cubicecho/agent-core/commit/f6703759c8ae2197ef800db99bd0b489bd6512d6)), closes [#166](https://github.com/cubicecho/agent-core/issues/166)

# [4.6.0](https://github.com/cubicecho/agent-core/compare/v4.5.0...v4.6.0) (2026-11-10)


### Features

* **run:** let dispatch return resource links, and collect them as artifacts ([6ed9bdf](https://github.com/cubicecho/agent-core/commit/6ed9bdf4c185013369953dab997cf03bbac96127)), closes [#180](https://github.com/cubicecho/agent-core/issues/180) [#165](https://github.com/cubicecho/agent-core/issues/165)

# [4.5.0](https://github.com/cubicecho/agent-core/compare/v4.4.0...v4.5.0) (2026-10-29)


### Features

* **compaction:** fold inside a single question's tool loop ([655326e](https://github.com/cubicecho/agent-core/commit/655326e21affa2fc70bbfc594b6c39d022a0e641)), closes [#163](https://github.com/cubicecho/agent-core/issues/163)

# [4.4.0](https://github.com/cubicecho/agent-core/compare/v4.3.0...v4.4.0) (2026-10-27)


### Features

* **side-task:** add askReply, which returns the reply's finish_reason ([7105bc8](https://github.com/cubicecho/agent-core/commit/7105bc82181de7a0526a92af28b08e8ce85a664a)), closes [#161](https://github.com/cubicecho/agent-core/issues/161)

# [4.3.0](https://github.com/cubicecho/agent-core/compare/v4.2.0...v4.3.0) (2026-10-27)


### Features

* let side tasks send sampler fields through an extraBody ([2e788eb](https://github.com/cubicecho/agent-core/commit/2e788eb7ba01abf1c68bbcc374aeeed9f9fd3172)), closes [#159](https://github.com/cubicecho/agent-core/issues/159)

# [4.2.0](https://github.com/cubicecho/agent-core/compare/v4.1.0...v4.2.0) (2026-10-12)


### Features

* **spec:** say where an export may still hold a credential ([91ab933](https://github.com/cubicecho/agent-core/commit/91ab9331269f6ccf1a22ff918a9d0bbe65fd37b1)), closes [#152](https://github.com/cubicecho/agent-core/issues/152)

# [4.1.0](https://github.com/cubicecho/agent-core/compare/v4.0.0...v4.1.0) (2026-10-12)


### Bug Fixes

* **endpoint:** bound the window lookup on its own, not by the request timeout ([0ce3402](https://github.com/cubicecho/agent-core/commit/0ce34025d3a3795507171ac4044715f041e85375)), closes [#151](https://github.com/cubicecho/agent-core/issues/151)


### Features

* **endpoint:** the window lookup takes an abort signal ([1cbcac2](https://github.com/cubicecho/agent-core/commit/1cbcac29e257af643766f96e3565829493bfc86a)), closes [#151](https://github.com/cubicecho/agent-core/issues/151)
* **run:** say what the loop preselected ([933c056](https://github.com/cubicecho/agent-core/commit/933c056eaeec36bbcc4db341a79df2b7b4e19a24)), closes [#150](https://github.com/cubicecho/agent-core/issues/150)

# [4.0.0](https://github.com/cubicecho/agent-core/compare/v3.0.0...v4.0.0) (2026-10-02)


* refactor!: four helpers are no longer exported from the package ([b5b47a3](https://github.com/cubicecho/agent-core/commit/b5b47a352f8b7f43b52f2490ba0e48138dc7355f))


### BREAKING CHANGES

* summaryInput, isContinuable, sleep and toolsChars are
no longer exported. A summariser is handed the text summaryInput built;
continueTurn already leaves a turn that cannot be continued as it was;
contextChars(body).tools is what toolsChars returned.

# [3.0.0](https://github.com/cubicecho/agent-core/compare/v2.25.1...v3.0.0) (2026-10-02)


* refactor!: eight tuning constants are no longer exported from the package ([bc6bbf9](https://github.com/cubicecho/agent-core/commit/bc6bbf9559597a2ae5d83c0875b1e49202836fa6))


### BREAKING CHANGES

* CHARS_PER_TOKEN, FIRST_TOKEN_FACTOR, KEYWORD_DROPOFF,
KEYWORD_MIN_SCORE, LOADING_POLL_MS, LOADING_TIMEOUT_MS, MAX_CARRIED and
MAX_PER_LOAD are no longer exported. Pass the option each one was the
default of instead.

## [2.25.1](https://github.com/cubicecho/agent-core/compare/v2.25.0...v2.25.1) (2026-10-02)


### Bug Fixes

* a side task asks the signal whether it was cancelled, not only the error ([2472cd5](https://github.com/cubicecho/agent-core/commit/2472cd526d23a649431b6b4786552c74aa13d0e5))
* a side task lets through an abort that lands between attempts (B2) ([06e7d5e](https://github.com/cubicecho/agent-core/commit/06e7d5e7209cfa7de85752466151144359b16a9c))
* the keyword pass cannot pick more tools than preselect's ceiling (B5) ([a89dd86](https://github.com/cubicecho/agent-core/commit/a89dd86055206b06b2270ca6f4e7cfb0c81d6449))
* the model listing and a ranking tie order by code unit, not by locale (B1) ([bcfa50e](https://github.com/cubicecho/agent-core/commit/bcfa50e34a21842717079a3272d391a6e7f4c755))

# [2.25.0](https://github.com/cubicecho/agent-core/compare/v2.24.0...v2.25.0) (2026-10-02)


### Features

* the words the wire and the bus are written in have names (R17) ([9f1313d](https://github.com/cubicecho/agent-core/commit/9f1313d8b44ab4c9b15c4b2599f1cb27a88b03e2))

# [2.24.0](https://github.com/cubicecho/agent-core/compare/v2.23.0...v2.24.0) (2026-10-02)


### Bug Fixes

* compaction reads a multi-part message as the hooks do ([cc319b1](https://github.com/cubicecho/agent-core/commit/cc319b18ca354efc666968f6bf110d6cc05851bc))


### Features

* parseJson repairs the almost-JSON a local model writes ([96296d4](https://github.com/cubicecho/agent-core/commit/96296d42b5e583702dbf5dbbf33ff9d22989f888))
* sanitizeSchema and relaxSchema, for a schema that is not a tool's ([44481e5](https://github.com/cubicecho/agent-core/commit/44481e56ef36d3da5599f45459274d663430d895))

# [2.23.0](https://github.com/cubicecho/agent-core/compare/v2.22.0...v2.23.0) (2026-10-02)


### Features

* createRuntime(), a set of the package's caches of its own ([d241220](https://github.com/cubicecho/agent-core/commit/d2412204e9111bab39436954d7f7ded6d733b721)), closes [#96](https://github.com/cubicecho/agent-core/issues/96)

# [2.22.0](https://github.com/cubicecho/agent-core/compare/v2.21.1...v2.22.0) (2026-10-02)


### Features

* honour a side task's own settings from the agent spec ([5eb6ac9](https://github.com/cubicecho/agent-core/commit/5eb6ac932da0502aa54b42f5393ef982fec8056a))

## [2.21.1](https://github.com/cubicecho/agent-core/compare/v2.21.0...v2.21.1) (2026-10-01)


### Bug Fixes

* read the window from /v1/models first, and stop asking /api/v0/models once it errors ([c724827](https://github.com/cubicecho/agent-core/commit/c72482723a5aed5a6b5f83ffdcf229bd44f00dfe)), closes [#135](https://github.com/cubicecho/agent-core/issues/135)

# [2.21.0](https://github.com/cubicecho/agent-core/compare/v2.20.0...v2.21.0) (2026-10-01)


### Features

* hand a host each message as the loop appends it, and the run as it stood when it throws ([2f7fc0f](https://github.com/cubicecho/agent-core/commit/2f7fc0f70897ed052602a85a691dc83c1497c6d3)), closes [#121](https://github.com/cubicecho/agent-core/issues/121)

# [2.20.0](https://github.com/cubicecho/agent-core/compare/v2.19.0...v2.20.0) (2026-10-01)


### Features

* a proxied tool-discovery mode, with a tool array that is load_tools and call_tool for the whole run ([b4fb1cb](https://github.com/cubicecho/agent-core/commit/b4fb1cb16f87f7a1a6b0b360a0b012ee9077985a)), closes [#120](https://github.com/cubicecho/agent-core/issues/120)

# [2.19.0](https://github.com/cubicecho/agent-core/compare/v2.18.1...v2.19.0) (2026-10-01)


### Bug Fixes

* hand back the hooks' context and preface, so a past question can be sent again as it was ([dd9a2df](https://github.com/cubicecho/agent-core/commit/dd9a2dfae5c496aca78712d2371202cd25328cf6)), closes [#123](https://github.com/cubicecho/agent-core/issues/123)


### Features

* call ids and whole results for every tool call, the ones the loop answers itself included ([6ccbc7a](https://github.com/cubicecho/agent-core/commit/6ccbc7a1bcc836a7b19d002d857aea49ed1a93e2)), closes [#122](https://github.com/cubicecho/agent-core/issues/122)
* hand a host each step's request from runAgentLoop, and its context breakdown on the usage event ([8246c78](https://github.com/cubicecho/agent-core/commit/8246c783446309e7619e941da8d31113ff415fc0)), closes [#108](https://github.com/cubicecho/agent-core/issues/108) [#125](https://github.com/cubicecho/agent-core/issues/125)
* keep a ledger of reported prompt tokens, and plan compaction from measured costs ([c2ab9f4](https://github.com/cubicecho/agent-core/commit/c2ab9f40f8e4a6ffea0a4a1daeb5e8eb9af7cac2)), closes [#126](https://github.com/cubicecho/agent-core/issues/126)
* let a preselection be appended, so step 0 keeps the request head of every other step ([2c1bbe1](https://github.com/cubicecho/agent-core/commit/2c1bbe127b28312f52de662f84057e67c7808ccb)), closes [#124](https://github.com/cubicecho/agent-core/issues/124)

## [2.18.1](https://github.com/cubicecho/agent-core/compare/v2.18.0...v2.18.1) (2026-09-25)


### Bug Fixes

* carry tools between turns in place, so the next turn's tool array keeps the prompt cache ([5934d4d](https://github.com/cubicecho/agent-core/commit/5934d4d38e27dccfcc358366c0c515fd16aee2af))

# [2.18.0](https://github.com/cubicecho/agent-core/compare/v2.17.0...v2.18.0) (2026-09-18)


### Features

* an agent as a versioned JSON document ([851de22](https://github.com/cubicecho/agent-core/commit/851de2204d23ad0880249a0fc038e3d2c2e5141e)), closes [#110](https://github.com/cubicecho/agent-core/issues/110)

# [2.17.0](https://github.com/cubicecho/agent-core/compare/v2.16.0...v2.17.0) (2026-09-18)


### Features

* pick tools from the catalogue by the request's own words ([6773500](https://github.com/cubicecho/agent-core/commit/677350064b02ee2aeebf6ada0246e0516dc8a560)), closes [#92](https://github.com/cubicecho/agent-core/issues/92)

# [2.16.0](https://github.com/cubicecho/agent-core/compare/v2.15.0...v2.16.0) (2026-09-18)


### Features

* step a refused reasoning_effort up to one the model takes ([b80fbeb](https://github.com/cubicecho/agent-core/commit/b80fbebe3df24405e9cd0b9d1d2a04bec4126f67)), closes [#42](https://github.com/cubicecho/agent-core/issues/42) [#94](https://github.com/cubicecho/agent-core/issues/94)

# [2.15.0](https://github.com/cubicecho/agent-core/compare/v2.14.0...v2.15.0) (2026-09-18)


### Features

* dedupe identical tool calls on both paths, per step, with an opt-out ([8e1eb71](https://github.com/cubicecho/agent-core/commit/8e1eb71f14baf482f13021fb5cc939c505a485d2))

# [2.14.0](https://github.com/cubicecho/agent-core/compare/v2.13.0...v2.14.0) (2026-09-18)


### Features

* break a request's tokens into the four parts a consumer can shrink ([8a07073](https://github.com/cubicecho/agent-core/commit/8a0707393db225ec50f317d6d78dedcebb657a0b)), closes [#108](https://github.com/cubicecho/agent-core/issues/108)
* forget one endpoint's latched capabilities, or let them expire ([0271c91](https://github.com/cubicecho/agent-core/commit/0271c91fc830b27dc6bdf5d0abbdd100f7cee3b2)), closes [#95](https://github.com/cubicecho/agent-core/issues/95)

# [2.13.0](https://github.com/cubicecho/agent-core/compare/v2.12.0...v2.13.0) (2026-09-17)


### Bug Fixes

* write the tool-dedupe separator as \0 rather than a raw NUL byte ([5ae3489](https://github.com/cubicecho/agent-core/commit/5ae34896a34b3d250071771f4554c92b05a29d10))


### Features

* compaction as a stored fold record, not only a rewritten array ([97fde6a](https://github.com/cubicecho/agent-core/commit/97fde6a52b9d5fbc8fcb4bb974db0d292f02ed46))
* declare tools in a stable order, so the same set meets the same cache ([98254fa](https://github.com/cubicecho/agent-core/commit/98254fa9696c3fd3dc88841e5a53b7bea7acc23b))

# [2.12.0](https://github.com/cubicecho/agent-core/compare/v2.11.0...v2.12.0) (2026-09-17)


### Features

* calibrated token estimates, per-turn and per-run metrics, and continuing a cut-off answer ([8b361c2](https://github.com/cubicecho/agent-core/commit/8b361c24435106be39f86a7674ecc231d468ac9d)), closes [#90](https://github.com/cubicecho/agent-core/issues/90) [#91](https://github.com/cubicecho/agent-core/issues/91) [#93](https://github.com/cubicecho/agent-core/issues/93)
* let a beforeCompact hook veto a compaction when the host asks ([b71aaf1](https://github.com/cubicecho/agent-core/commit/b71aaf1a936f4821c6f8d9e9de0857c7af183c8a)), closes [#83](https://github.com/cubicecho/agent-core/issues/83)

# [2.11.0](https://github.com/cubicecho/agent-core/compare/v2.10.0...v2.11.0) (2026-09-17)


### Features

* ask and askJson take the content parts a vision model reads ([a940930](https://github.com/cubicecho/agent-core/commit/a9409300a97434fd2c8a4e7994c2bd434259263e))

# [2.10.0](https://github.com/cubicecho/agent-core/compare/v2.9.0...v2.10.0) (2026-09-15)


### Features

* export endpointKey and endpointId, and configureClients({ maxClients, listingMissMs }) ([fd68fca](https://github.com/cubicecho/agent-core/commit/fd68fcaa8bc89fb710ad2b14442fd6854ea31eb5)), closes [#97](https://github.com/cubicecho/agent-core/issues/97)

# [2.9.0](https://github.com/cubicecho/agent-core/compare/v2.8.1...v2.9.0) (2026-09-15)


### Features

* configureHooks({ preface }) sets the preface for every call that does not give its own ([4780ddc](https://github.com/cubicecho/agent-core/commit/4780ddc8c69e8879789a70a63e5cb0d9ca37f72a)), closes [#98](https://github.com/cubicecho/agent-core/issues/98)

## [2.8.1](https://github.com/cubicecho/agent-core/compare/v2.8.0...v2.8.1) (2026-09-15)


### Bug Fixes

* keep the on-demand catalogue fixed so a load does not bust the prompt cache ([d7ed508](https://github.com/cubicecho/agent-core/commit/d7ed5086ff0f3864863dae1fde83b18038640c87)), closes [#63](https://github.com/cubicecho/agent-core/issues/63)

# [2.8.0](https://github.com/cubicecho/agent-core/compare/v2.7.0...v2.8.0) (2026-09-15)


### Bug Fixes

* keep streamed tool calls apart on a server that sends no index ([f5af0d7](https://github.com/cubicecho/agent-core/commit/f5af0d70f9d4315af692e3c398e4ae76b100e615)), closes [#73](https://github.com/cubicecho/agent-core/issues/73)
* start runAgentLoop's usage total with cached at zero ([00d666c](https://github.com/cubicecho/agent-core/commit/00d666c695a6af457ae2ffdb8b23b68a4c57de39))


### Features

* keep a turn's reasoning, and count it when it is passed back ([aebf31c](https://github.com/cubicecho/agent-core/commit/aebf31cbb62d46d4676228404d90f432ba93c60f)), closes [#69](https://github.com/cubicecho/agent-core/issues/69)
* take a scratchpad fenced in content out of the answer ([f1e418d](https://github.com/cubicecho/agent-core/commit/f1e418d8d6176c0101c682d379dd0288975715ba)), closes [#70](https://github.com/cubicecho/agent-core/issues/70)

# [2.7.0](https://github.com/cubicecho/agent-core/compare/v2.6.0...v2.7.0) (2026-09-15)


### Bug Fixes

* start runAgentLoop's usage total with cached at zero ([e6c1e0f](https://github.com/cubicecho/agent-core/commit/e6c1e0fb5adb746de626ae675c1d940140b5968b))


### Features

* find the window llama.cpp and LM Studio are actually serving ([ab04c51](https://github.com/cubicecho/agent-core/commit/ab04c51e26b4b0536fc5cb8ddea96873c51ebe7c)), closes [#67](https://github.com/cubicecho/agent-core/issues/67)
* give a streamed turn's first token its own wait ([a942154](https://github.com/cubicecho/agent-core/commit/a9421541899105847aa7e5cad22649f56defedd8)), closes [#71](https://github.com/cubicecho/agent-core/issues/71)
* wait for a local server that is still loading the model ([ebb645a](https://github.com/cubicecho/agent-core/commit/ebb645aad93ca54d0a4bb7398f4eb59c31d7bfae)), closes [#72](https://github.com/cubicecho/agent-core/issues/72)

# [2.6.0](https://github.com/cubicecho/agent-core/compare/v2.5.0...v2.6.0) (2026-09-15)


### Bug Fixes

* start runAgentLoop's usage total with cached at zero ([8ff028c](https://github.com/cubicecho/agent-core/commit/8ff028c43651a9ae0c8fa996b7444288bb8ab224))


### Features

* untrusted() and UNTRUSTED_PREFACE for fencing text nobody vouched for ([fc1b449](https://github.com/cubicecho/agent-core/commit/fc1b44935e0df148a9b188136969b24e3e1e15a1)), closes [#64](https://github.com/cubicecho/agent-core/issues/64)

# [2.5.0](https://github.com/cubicecho/agent-core/compare/v2.4.0...v2.5.0) (2026-09-15)


### Bug Fixes

* latch the no-thinking hints only once dropping them worked ([576b402](https://github.com/cubicecho/agent-core/commit/576b4022d2dfa64fab334e9333a1613d1ca1aee8)), closes [#61](https://github.com/cubicecho/agent-core/issues/61)
* reserve the reply ceiling in runTurn's pre-flight guard ([83ea11d](https://github.com/cubicecho/agent-core/commit/83ea11de992efd0ed34695db1a4d2166b8f25104)), closes [#68](https://github.com/cubicecho/agent-core/issues/68)
* start runAgentLoop's usage total with cached at zero ([7ceaa15](https://github.com/cubicecho/agent-core/commit/7ceaa150d0fc25de226cc250a4a48e6e2e2975c1))


### Features

* agent loop, extraBody latch, and compaction ([#82](https://github.com/cubicecho/agent-core/issues/82)) ([c12137a](https://github.com/cubicecho/agent-core/commit/c12137a204fe94f2418d86176d785693e999f9b5)), closes [#78](https://github.com/cubicecho/agent-core/issues/78) [#80](https://github.com/cubicecho/agent-core/issues/80) [#79](https://github.com/cubicecho/agent-core/issues/79)
* askJson, structured side tasks negotiated through response_format ([f3d148b](https://github.com/cubicecho/agent-core/commit/f3d148bb27dd7b37ef25452160b28d961882ee8f)), closes [#77](https://github.com/cubicecho/agent-core/issues/77)
* export and import latched capabilities across restarts ([b949b9c](https://github.com/cubicecho/agent-core/commit/b949b9c0da5662f58a0e4719366b4ad8dca4f701)), closes [#74](https://github.com/cubicecho/agent-core/issues/74)
* extraBody on ModelParams, and a latch for the fields a model refuses by name ([3532580](https://github.com/cubicecho/agent-core/commit/3532580242def919b92c2ef3e5f728eb74b37413)), closes [#78](https://github.com/cubicecho/agent-core/issues/78)
* repair tool arguments and recover tool calls written as text ([4b6e858](https://github.com/cubicecho/agent-core/commit/4b6e858819abb24d2bcee8986def71ffa4d2fa86)), closes [#75](https://github.com/cubicecho/agent-core/issues/75) [#76](https://github.com/cubicecho/agent-core/issues/76)
* report cached prompt tokens in turn usage ([bd98d18](https://github.com/cubicecho/agent-core/commit/bd98d182870a420e32f9a260802476d9fbf9ed4c)), closes [#62](https://github.com/cubicecho/agent-core/issues/62)
* runAgentLoop, buildBody, preselect, preview and resolveApiKey ([343f161](https://github.com/cubicecho/agent-core/commit/343f161db0835034ad4c9b9c23fc9707cdb04ac0)), closes [#80](https://github.com/cubicecho/agent-core/issues/80)
* tool-result pruning and transcript compaction ([6c80ca0](https://github.com/cubicecho/agent-core/commit/6c80ca03bc012991d1e34d2caa6bbe0d973c8f9c)), closes [#79](https://github.com/cubicecho/agent-core/issues/79)

# [2.4.0](https://github.com/cubicecho/agent-core/compare/v2.3.0...v2.4.0) (2026-09-13)


### Features

* let the hooks' context budget be configured or passed in ([35b0f59](https://github.com/cubicecho/agent-core/commit/35b0f59e80a3d722a822bafdab8ab88b84c2871a))

# [2.3.0](https://github.com/cubicecho/agent-core/compare/v2.2.4...v2.3.0) (2026-09-13)


### Features

* host-side lifecycle hooks, and caches keyed on the whole endpoint ([e10663c](https://github.com/cubicecho/agent-core/commit/e10663ccb0eaaaa11824673e64d26543699f48e6))

## [2.2.4](https://github.com/cubicecho/agent-core/compare/v2.2.3...v2.2.4) (2026-09-07)


### Bug Fixes

* tell a refused temperature from a refused value ([#58](https://github.com/cubicecho/agent-core/issues/58)) ([#60](https://github.com/cubicecho/agent-core/issues/60)) ([f31bfee](https://github.com/cubicecho/agent-core/commit/f31bfee102106d921fd75ef4660819076cc2912c))

## [2.2.3](https://github.com/cubicecho/agent-core/compare/v2.2.2...v2.2.3) (2026-09-07)


### Bug Fixes

* latch produced on what a chunk carried, not on its arrival ([#57](https://github.com/cubicecho/agent-core/issues/57)) ([#59](https://github.com/cubicecho/agent-core/issues/59)) ([fe35c9a](https://github.com/cubicecho/agent-core/commit/fe35c9accdb5d4fd9654ddac919c6aec4c8292f6))

## [2.2.2](https://github.com/cubicecho/agent-core/compare/v2.2.1...v2.2.2) (2026-09-07)


### Bug Fixes

* charge a content part its own envelope ([#55](https://github.com/cubicecho/agent-core/issues/55)) ([#56](https://github.com/cubicecho/agent-core/issues/56)) ([fb75ad8](https://github.com/cubicecho/agent-core/commit/fb75ad8eb9df1ade6bc3b8f30f508a5cc474e634)), closes [#52](https://github.com/cubicecho/agent-core/issues/52)

## [2.2.1](https://github.com/cubicecho/agent-core/compare/v2.2.0...v2.2.1) (2026-09-07)


### Bug Fixes

* count the keys only some messages carry ([#52](https://github.com/cubicecho/agent-core/issues/52)) ([#54](https://github.com/cubicecho/agent-core/issues/54)) ([28c001d](https://github.com/cubicecho/agent-core/commit/28c001d5052bf0093c06f53312e3b2894707840b)), closes [#47](https://github.com/cubicecho/agent-core/issues/47)
* name the model in the no-thinking-hints notice ([#51](https://github.com/cubicecho/agent-core/issues/51)) ([#53](https://github.com/cubicecho/agent-core/issues/53)) ([0437e42](https://github.com/cubicecho/agent-core/commit/0437e42b504e204465ecfaaf067ffd1488130db1))

# [2.2.0](https://github.com/cubicecho/agent-core/compare/v2.1.2...v2.2.0) (2026-09-07)


### Features

* name the model in the notices that are about one ([#43](https://github.com/cubicecho/agent-core/issues/43)) ([#50](https://github.com/cubicecho/agent-core/issues/50)) ([dded90e](https://github.com/cubicecho/agent-core/commit/dded90e3651b5ced9bf4f1b98a1be8b50da73edd))

## [2.1.2](https://github.com/cubicecho/agent-core/compare/v2.1.1...v2.1.2) (2026-09-07)


### Bug Fixes

* let a side task answer what the model refuses ([#45](https://github.com/cubicecho/agent-core/issues/45)) ([#46](https://github.com/cubicecho/agent-core/issues/46)) ([67249ef](https://github.com/cubicecho/agent-core/commit/67249ef7362b42fdcf6f7af6bfa15a0b30157af1))

## [2.1.1](https://github.com/cubicecho/agent-core/compare/v2.1.0...v2.1.1) (2026-09-07)


### Bug Fixes

* tell the effort being refused from the field being refused ([#42](https://github.com/cubicecho/agent-core/issues/42)) ([#44](https://github.com/cubicecho/agent-core/issues/44)) ([a2f14de](https://github.com/cubicecho/agent-core/commit/a2f14de5a787790a25b18094dbbb1a080fd90c4b))

# [2.1.0](https://github.com/cubicecho/agent-core/compare/v2.0.8...v2.1.0) (2026-09-07)


### Features

* negotiate what the model refuses, not only the endpoint ([#38](https://github.com/cubicecho/agent-core/issues/38)) ([#39](https://github.com/cubicecho/agent-core/issues/39)) ([77fd8a0](https://github.com/cubicecho/agent-core/commit/77fd8a0c24572e20c7d68ec122973a776f2e8e4a))

## [2.0.8](https://github.com/cubicecho/agent-core/compare/v2.0.7...v2.0.8) (2026-09-07)


### Bug Fixes

* stop sending the definitions nothing points at any more ([#37](https://github.com/cubicecho/agent-core/issues/37)) ([9ce7111](https://github.com/cubicecho/agent-core/commit/9ce71114d7d2e8bf8ede2723657e501d99aae8e9))

## [2.0.7](https://github.com/cubicecho/agent-core/compare/v2.0.6...v2.0.7) (2026-09-07)


### Bug Fixes

* resolve the union branch that arrives as a reference ([#35](https://github.com/cubicecho/agent-core/issues/35)) ([#36](https://github.com/cubicecho/agent-core/issues/36)) ([f4dfbd8](https://github.com/cubicecho/agent-core/commit/f4dfbd8905880eb2e4f6079191625708005ac862))

## [2.0.6](https://github.com/cubicecho/agent-core/compare/v2.0.5...v2.0.6) (2026-09-07)


### Bug Fixes

* strip the reasoning fence that never opens ([#33](https://github.com/cubicecho/agent-core/issues/33)) ([604edd2](https://github.com/cubicecho/agent-core/commit/604edd21f0d46dc7a7258f7599ca26624126fe75))

## [2.0.5](https://github.com/cubicecho/agent-core/compare/v2.0.4...v2.0.5) (2026-09-07)


### Bug Fixes

* tell a model the call is full instead of calling its name over-broad ([#32](https://github.com/cubicecho/agent-core/issues/32)) ([0c875f5](https://github.com/cubicecho/agent-core/commit/0c875f52db498732f662516845776e0ffe783853))

## [2.0.4](https://github.com/cubicecho/agent-core/compare/v2.0.3...v2.0.4) (2026-09-07)


### Bug Fixes

* do not fail the run that lost the capability race ([#31](https://github.com/cubicecho/agent-core/issues/31)) ([fe46bc1](https://github.com/cubicecho/agent-core/commit/fe46bc1b2d0ad3f8c09deea25544d7d8e7fdb7fd))

## [2.0.3](https://github.com/cubicecho/agent-core/compare/v2.0.2...v2.0.3) (2026-09-07)


### Bug Fixes

* stop deleting event streams something still depends on ([#30](https://github.com/cubicecho/agent-core/issues/30)) ([b838089](https://github.com/cubicecho/agent-core/commit/b8380891fd9e413f7afeff5cb88483c81638212f))

## [2.0.2](https://github.com/cubicecho/agent-core/compare/v2.0.1...v2.0.2) (2026-09-07)


### Bug Fixes

* fold a root anyOf/oneOf in rather than deleting the arguments ([#29](https://github.com/cubicecho/agent-core/issues/29)) ([71b724e](https://github.com/cubicecho/agent-core/commit/71b724e567e57d4908a99bad08a0fb7c1ec34948))

## [2.0.1](https://github.com/cubicecho/agent-core/compare/v2.0.0...v2.0.1) (2026-09-07)


### Bug Fixes

* **events:** release what a stalled watcher drops, and seq the gap inside it ([93a486e](https://github.com/cubicecho/agent-core/commit/93a486e367f91fb2bb4309c13f38e7745f9226d9))

# [2.0.0](https://github.com/cubicecho/agent-core/compare/v1.3.0...v2.0.0) (2026-09-07)


* feat!: v2 API, and stop the event bus scaling badly per token ([f272ab0](https://github.com/cubicecho/agent-core/commit/f272ab07f7f9d1ac9a67942989a2974991f2d088))


### Features

* size a request against an opt-in contextLimit in runTurn ([cfae8fc](https://github.com/cubicecho/agent-core/commit/cfae8fcdc586a0728439649dfaf849fec922a8e9))


### Performance Improvements

* cache relaxTools, and size a request without serialising it ([f81ecda](https://github.com/cubicecho/agent-core/commit/f81ecda6299cc7b12d6b06285bf417095197aaee))


### BREAKING CHANGES

* `reset` is renamed `resetEvents`; `RunEvent.at` is epoch
milliseconds rather than a `Date`; `tryAsk` takes an options argument and
neither it nor `ask` writes to the console — pass `onNotice` to be told;
`LOAD_TOOLS_DEFINITION` is frozen. `Endpoint.requestTimeoutSeconds` becoming
optional is source-compatible for callers and widens the shape for implementors.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01MDW8PWYhkMRpZS7D6Wxid8

# [1.3.0](https://github.com/cubicecho/agent-core/compare/v1.2.0...v1.3.0) (2026-09-07)


### Features

* runTurn, the whole turn loop rather than its parts ([c06fb17](https://github.com/cubicecho/agent-core/commit/c06fb1777f10883e79eb39ba9870c557305e3821)), closes [#18](https://github.com/cubicecho/agent-core/issues/18)

# [1.2.0](https://github.com/cubicecho/agent-core/compare/v1.1.0...v1.2.0) (2026-09-07)


### Bug Fixes

* **capabilities:** hand send the produced flag instead of expecting two ([78a3a72](https://github.com/cubicecho/agent-core/commit/78a3a7264118175d4d777a8d846f267545d3ac9d))


### Features

* one call that forgets every cache and latch ([307c486](https://github.com/cubicecho/agent-core/commit/307c486a7a73a96c18ad8d6ad21d85154bac5eed))

# [1.1.0](https://github.com/cubicecho/agent-core/compare/v1.0.0...v1.1.0) (2026-09-07)


### Bug Fixes

* **client:** re-list an endpoint that has not named this model ([8bfd4df](https://github.com/cubicecho/agent-core/commit/8bfd4df895496f85a08e11802529c8916061d897)), closes [#10](https://github.com/cubicecho/agent-core/issues/10)
* **events:** hold the ordering guarantee, and stop leaking streams ([21eabc4](https://github.com/cubicecho/agent-core/commit/21eabc42d077062c8b04df3f566d4220cb3021a4))
* **retry,side-task:** stop two classifiers disagreeing about one error ([75ea65a](https://github.com/cubicecho/agent-core/commit/75ea65a43a5a6d70f380ecff9057c219ceda25aa))
* **schema-compat:** stop losing arguments to the root rewrites ([ab81c6d](https://github.com/cubicecho/agent-core/commit/ab81c6decbc0dea386202ca0d041de835d844640))
* **tool-loading:** budget the whole load call, and drop empty servers ([d6450c4](https://github.com/cubicecho/agent-core/commit/d6450c4f9a2f9fd52fab237dc8af55157d7206c0))


### Features

* **capabilities:** remember what an endpoint refused, per endpoint ([0ae6c09](https://github.com/cubicecho/agent-core/commit/0ae6c098a6ee1f7787a0010e3a70341b5de3e3f2)), closes [#8](https://github.com/cubicecho/agent-core/issues/8) [#9](https://github.com/cubicecho/agent-core/issues/9)
* **stream:** export streamTurn, the loop EndpointSilent was exported for ([fb8fa7c](https://github.com/cubicecho/agent-core/commit/fb8fa7c3d3bf247a2f192e1647e94c794cc58e8e)), closes [#6](https://github.com/cubicecho/agent-core/issues/6) [#7](https://github.com/cubicecho/agent-core/issues/7)

# 1.0.0 (2026-09-07)


### Bug Fixes

* key the no-thinking refusal by endpoint, and only on a 4xx ([bfd49c0](https://github.com/cubicecho/agent-core/commit/bfd49c0ec44b53dea1e7f089abb1954598380031))


### Features

* cover the retry rules and side tasks, and neutralise the prompt wording ([40fc6ed](https://github.com/cubicecho/agent-core/commit/40fc6ed09d51aeb9eebda5c69ee113e865d14f8b))
* extract the shared agent runner from kanban_server, task_server and min-agent ([04a003c](https://github.com/cubicecho/agent-core/commit/04a003ca4789a364800a3c550f0f901fbf2b36d1))
