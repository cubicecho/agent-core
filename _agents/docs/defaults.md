# Defaults

Where every chosen number lives, which group tunes what, and how to move one: each group is a frozen exported object, and a function that can be varied takes the setting as an option.

```ts
import { configureEvents, EVENT_BUS_DEFAULTS } from '@cubicecho/agent-core';

configureEvents({ retainUnendedMs: EVENT_BUS_DEFAULTS.retainUnendedMs * 2 });
```

| Group | Tunes | Moved by |
| --- | --- | --- |
| `CLIENT_POOL_DEFAULTS` | pooled clients, how long a listing miss stands, the lookup bound | `configureClients`, or a runtime's `clients` |
| `EVENT_BUS_DEFAULTS` | what the bus keeps of a run, and for how long | `configureEvents`, or a runtime's `events` |
| `HOOK_DEFAULTS` | the context hooks share, and the preface above it | `configureHooks`, a runtime's `hooks`, or per call |
| `MODEL_SERVER_DEFAULTS` | the first token, the probe's listing, a model loading | `firstTokenSeconds`, `limit`, `loadingTimeoutSeconds` |
| `RETRY_DEFAULTS` | the backoff between attempts | nothing |
| `REQUEST_SIZE_DEFAULTS` | sizing with no tokenizer, its calibration, the smallest window believed | `charsPerToken` per call |
| `CONTINUATION_DEFAULTS` | carrying on a cut-off answer | `maxContinuations` |
| `TOOL_CALL_DEFAULTS` | quoting a call back, and minting an id for one | nothing |
| `SIDE_TASK_DEFAULTS` | a side task's ceiling, temperature and retries | its options |
| `PRESELECT_DEFAULTS` | choosing tools before an exchange | its options |
| `TOOL_DISCOVERY_DEFAULTS` | tools a load takes and a conversation carries, a server's instruction budget | last arguments; `maxTokensPerServer` |
| `COMPACTION_DEFAULTS` | when to compact, how much to keep, what a summary may cost | its options |
| `PRUNE_DEFAULTS` | what a prune leaves whole and has to win back | its options |
| `TOKEN_LEDGER_DEFAULTS` | telling a kept prompt cache from a broken one | nothing |
| `AGENT_DEFAULTS` | what `resolveAgentSpec` gives a field no layer set; also on `@cubicecho/agent-core/spec` | a bottom layer |

The numbers and what each one means are in the groups' doc comments, in `dist/core/defaults.d.ts`. A unit is in each member's name.

The three process-wide groups are moved with a `Partial` of their settings, and each `configure` function returns what is in force. A field left out, or a number that is not above zero, keeps what it had. `maxRetries`, `contextLength` and `toolDiscovery` on a config you write by hand have no group: absent, they are none, unknown and eager.
