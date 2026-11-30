# The context window

How to keep a long exchange inside its context window: stubbing old tool results, summarising the oldest stretch, doing both without losing the prompt cache every turn, storing a compaction beside an untouched transcript, and measuring what messages cost.

- [Let the loop do it](#let-the-loop-do-it)
- [Prune](#prune)
- [Compact](#compact)
- [Compact for yourself](#compact-for-yourself)
- [Store a compaction, keep the transcript](#store-a-compaction-keep-the-transcript)
- [Vetoes](#vetoes)
- [Measure what messages cost](#measure-what-messages-cost)

**Both rewrite the prefix.** A prompt cache matches from the first token, so a transcript whose early messages change is processed whole again. Run them rarely and together. Pruning on every turn is the expensive way to save tokens.

## Let the loop do it

```ts
import { resolveAgentSpec, runAgentLoop } from '@cubicecho/agent-core';

const config = resolveAgentSpec([
  {
    spec: 'cubicecho.agent/2',
    endpoint: { baseUrl: 'http://localhost:8080/v1' },
    model: { model: 'qwen3', contextLength: 32768 }, // without it, nothing is pruned or compacted
    tasks: { compaction: { model: 'qwen3-1.7b' } }, // without it, nothing is compacted
  },
]);

const result = await runAgentLoop({
  config,
  messages: [{ role: 'user', content: 'Read every file and summarise the project.' }],
  dispatch: async () => 'a long file',
  prune: true,
  compact: true,
});
console.log(result.messages.length);
```

Each move is a `notice`. The stubs and the summary stay in the result's `messages`, so an app that keeps its transcript append-only uses `planPrune` and `runCompaction` in its own `beforeTurn` instead.

Order within a turn: `beforeTurn`, then `prune`, then `compact`, which plans from what is left, so a prune that brings the request under the line spares it the summary. After a compaction the loop prunes again, since the cache is already lost.

## Prune

`pruneToolResults(messages, { keepLast, maxChars })` replaces every tool result but the latest five with a stub, `[result cleared, 10,412 chars]`. Results of 256 characters or fewer stay, and so does a proxied `load_tools` result that carries definitions, the only copy of the schema the model has (`holdsDefinitions` is the test). It keeps the transcript's indexes.

Applied every turn it is a sliding window: each new result rewrites an older message, and the cache misses once per tool call. `planPrune` plans a boundary instead. Store its `through` and send `pruneThrough(messages, through)` on every request; between moves each request only extends the last.

```ts
import { type AgentLoopOptions, planPrune, pruneNotice, pruneThrough } from '@cubicecho/agent-core';

type Message = AgentLoopOptions['messages'][number];

export function pruned(messages: Message[], stored: number, window: number, used?: number) {
  const plan = planPrune(messages, window, { through: stored, used });
  if (plan) {
    console.log(pruneNotice(plan)); // cleared 4 old tool results (~9,120 tokens) as the context window filled
  }
  const through = plan?.through ?? stored;
  return { through, sent: pruneThrough(messages, through) };
}
```

The boundary never moves backwards. It moves to the earliest of the latest `keepLast` (5) results, once the window is past `at` (three quarters, by the larger of `used` and the estimate), and only when what it clears is at least `minShare` (a tenth) of the window. `compacted: true`, beside a compaction, skips both gates. `from` leaves out results a compaction has already taken. `at: 0` with a larger `minShare` is a pure hysteresis on what is won back. `runAgentLoop`'s `prune` takes an object that moves `at`, `minShare`, `keepLast` and `maxChars`.

## Compact

`planCompaction(messages, { limit, used })` says where to replace the oldest stretch with a summary, once `used` (or the estimate) is past three quarters of `limit`. The kept tail fills at most 35% of it and starts on a user message. Leading system prompts are never compacted, and an earlier summary is continued rather than summarised.

- The summary is written as conversation, not as a second system prompt: a `user` message opening with `SUMMARY_LEAD`, then an assistant reply, `SUMMARY_ACK`. Some templates refuse a `system` message after the first, and others two user messages in a row; and the system prompt keeps its cached prefix.
- **An exchange that is one question and a long tool loop** has no user message to cut at, so the plan cuts inside the loop: the question is kept whole (the plan's `question`), and the calls and results after it are compacted up to an assistant message, every result still after its call.
- `target` is the share of the window the whole request should come down to, counting the system prompt, tools and summary that `keepRatio` does not. The plan's `after` says what the cut leaves. Where no cut reaches it, the plan goes as far as the last user message.

An app that numbers messages across exchanges passes `hooks.offset`, the stored index of the exchange's first message, so the ids `beforeCompact` is told match its own.

## Compact for yourself

```ts
import {
  type AgentLoopOptions,
  compactTranscript,
  planCompaction,
  pruneToolResults,
  runAgentLoop,
  summariser,
} from '@cubicecho/agent-core';

export const run = (options: AgentLoopOptions) =>
  runAgentLoop({
    ...options,
    beforeTurn: async (messages, _turn, { used, limit }) => {
      const transcript = [...messages];
      const plan = planCompaction(transcript, { limit, used });
      if (!plan) {
        return undefined; // keep the transcript
      }
      const { config, signal } = options;
      // Pruning keeps the indexes, so the plan still applies.
      return compactTranscript(pruneToolResults(transcript), plan, summariser(config, config.model, { signal }));
    },
  });
```

`summariser(config, model, { system, maxTokens })` asks `model` with `SUMMARY_PROMPT` under a 1024-token ceiling. `limit` is `config.contextLength`; zero plans nothing.

## Store a compaction, keep the transcript

`runCompaction` is `compactTranscript` without the rewrite. It returns `{ summary, through, question?, at }`, or `undefined` when a hook vetoed or the summary came back empty. `applyCompaction` builds the request from the untouched transcript and that record.

```ts
import {
  type AgentLoopOptions,
  applyCompaction,
  type CompactionRecord,
  planCompaction,
  runCompaction,
  summariser,
} from '@cubicecho/agent-core';

export interface Session {
  messages: AgentLoopOptions['messages']; // append-only
  fold?: CompactionRecord;
}

export async function request(session: Session, config: AgentLoopOptions['config'], used: number) {
  const plan = planCompaction(session.messages, {
    limit: config.contextLength ?? 0,
    used,
    from: session.fold?.through ?? 0, // where the last compaction ended
    previous: session.fold?.summary,
  });
  if (plan) {
    session.fold = (await runCompaction(session.messages, plan, summariser(config, config.model))) ?? session.fold;
  }
  return applyCompaction(session.messages, session.fold);
}
```

Without `from` and `previous`, `planCompaction` scans: it skips the leading `system` messages and reads an earlier summary back out of a `SUMMARY_LEAD` message among them.

**Two numberings.** A stored transcript keeps its indexes and a compacted request does not. `requestIndex(index, fold)` maps a stored index onto the request, for `withContext` or a range shown to a hook. `turnMessages` takes an `offset`, the stored index of the array's first message, so a message keeps its uuid across a compaction; `turnIndex` takes one for the exchanges taken out. Planning over the stored transcript, as above, sidesteps both.

## Vetoes

A hook asks for a compaction not to happen by setting `veto` on its outcome.

- **`runAgentLoop({ compact: true })` honours it by default:** its hooks run ahead of the summary, and a veto leaves the exchange uncompacted, with a notice. `hooks.honourVeto: false` runs them beside the summary and reads none.
- **`compactTranscript` and `runCompaction` do not, by default.** Pass `honourVeto: true` in their `hooks`; the summary then waits on the hooks. A hook that failed vetoes nothing.
- `forced: true`, after a request was refused as too big, goes ahead regardless: a veto there only trades the summary for a `ContextOverflow`.
- `consult` is the same wait for an app that compacts its own way.

## Measure what messages cost

An estimate fixes only an average. A request that only appended to the one before it differs from it by exactly the cost of what was appended, so `runAgentLoop` keeps a ledger: one `{ through, prompt, epoch }` per request, as `result.ledger`, on every `usage` event, and in `beforeTurn`. It is plain JSON; store it and pass it back as `ledger`.

```ts
import { type AgentLoopOptions, compactTranscript, estimateFrom, planCompaction, runAgentLoop, summariser } from '@cubicecho/agent-core';

export const run = (options: AgentLoopOptions) =>
  runAgentLoop({
    ...options,
    beforeTurn: async (messages, _turn, { used, limit, ledger }) => {
      const transcript = [...messages];
      const plan = planCompaction(transcript, {
        limit,
        used,
        target: 0.5,
        estimate: estimateFrom(ledger, transcript),
      });
      return plan && compactTranscript(transcript, plan, summariser(options.config, options.config.model));
    },
  });
```

- `tokensBetween(ledger, from, to, messages)` is the cost of `messages.slice(from, to)`: exact between two boundaries recorded in one epoch, divided by character share inside a group, and the calibrated estimate where nothing covers it. Boundaries fall after a question and after each turn's tool results.
- `estimateFrom(ledger, messages)` is the same one message at a time.
- A new epoch starts whenever a request did more than append: a compaction, a prune, a system prompt that moved, a tool array that grew. The first request of every exchange starts one.
- When `beforeTurn` returns a different transcript the loop moves the entries with `rebaseLedger(ledger, before, after)`, which an app that compacts between exchanges calls itself.
- A turn whose prompt was not reported has no entry. A difference of zero or less, and a prompt smaller than its own cache count, are not trusted.
- `recordRequest` keeps one for an app with its own loop.
