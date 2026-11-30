# Handing calls back

How to leave a tool call unanswered for something outside the exchange, such as a person's approval or another program, store the waiting exchange, and go on when the answer arrives.

- [Hand a call back](#hand-a-call-back)
- [What a waiting exchange is](#what-a-waiting-exchange-is)
- [Go on with the answers](#go-on-with-the-answers)
- [Beside the other options](#beside-the-other-options)

## Hand a call back

`handBack: true` hands back every call to one of `hostTools`. A predicate is asked of every call that would reach `dispatch`, with the name and arguments it would be dispatched with. The exchange stops after the turn, with the calls in the result's `pending`.

```ts
import { type AgentLoopOptions, type AgentLoopResult, runAgentLoop } from '@cubicecho/agent-core';

export type Waiting = Pick<AgentLoopResult, 'messages' | 'ledger' | 'loaded'> & {
  pending: NonNullable<AgentLoopResult['pending']>;
};

const askPerson: NonNullable<AgentLoopOptions['hostTools']>[number] = {
  type: 'function',
  function: {
    name: 'ask_person',
    description: 'Ask the person a question and wait for the answer.',
    parameters: { type: 'object', properties: { question: { type: 'string' } }, required: ['question'] },
  },
};

export async function start(options: AgentLoopOptions, store: (waiting: Waiting) => Promise<void>): Promise<string> {
  const result = await runAgentLoop({ ...options, hostTools: [askPerson], handBack: true, callIds: 'minted' });
  const { pending, messages, ledger, loaded } = result;
  if (pending) {
    // [{ id, name, args, raw, repaired }], in the order the model asked.
    await store({ pending, messages, ledger, loaded });
    return 'waiting';
  }
  return result.turn.content;
}

export async function resume(
  options: AgentLoopOptions,
  waiting: Waiting,
  answers: ReadonlyMap<string, string>,
): Promise<AgentLoopResult> {
  return runAgentLoop({
    ...options,
    messages: [
      ...waiting.messages,
      // One tool message per pending call, in `pending` order.
      ...waiting.pending.map(({ id }) => ({
        role: 'tool' as const,
        tool_call_id: id,
        content: answers.get(id) ?? 'No answer.',
      })),
    ],
    ledger: waiting.ledger,
    loaded: waiting.loaded,
    hostTools: [askPerson],
    handBack: true,
    callIds: 'minted',
    preselected: [], // no second preselection
  });
}
```

`callIds: 'minted'` is for an app that finds the waiting exchange by the id an answer comes back with: many servers count ids from zero, so two waiting exchanges would both hold a `call_0`.

## What a waiting exchange is

- The turn's other calls run and are answered as usual. The handed-back ones are not dispatched, get no result and no `tool-result` event, and are not counted in `used` or `toolCalls`.
- Each is told as a `tool-call` event and to `onToolCall`, then one `wait` event, then an `exchange-end` with `outcome` `waiting` and the ids in `pending`. `wait` is not `done`: the run goes on under the same id, and `watch` keeps following it.
- `metrics.outcome` is `waiting`. The `afterExchange` hooks are not told, and under `reasoningReplay: 'tool-loop'` the scratchpads stay. A wait in the last turn allowed resolves like any other.
- `messages` ends in the results of the calls the loop ran, with the handed-back calls last in the assistant message. Answers appended in `pending` order therefore pair by position as well as by id.

## Go on with the answers

Call the loop again with the stored `messages` plus the answers, and the stored `ledger` and `loaded`; no rebase is needed. Keep whatever else you built the first call from: the system prompt, the tools and the config. A resume also needs:

- **No second preselection.** Pass `preselected: []`, or leave `preselect` out. A proxied shortlist would otherwise be written after the answers.
- **Hooks told once.** Fire only `afterExchange` and `beforeCompact`, with `hooks.question` the question as typed, and put the first call's `context` back with `withContext` ([hooks](hooks.md#keep-the-context-on-past-questions)).
- **The same `session`**, for the same slot and cache affinity.
- **Its own budget.** `maxToolIterations`, `usage` and `metrics` are per call. `runMetrics` over every stretch's events sums the run.
- **An estimate on its first turn.** The loop's own `prune` and `compact` plan the first turn of any call from an estimate. An app planning in `beforeTurn` can measure with `estimateFrom(window.ledger, messages)`.

## Beside the other options

- **`parallel`.** A handed-back call is never put to the predicate and is no barrier. A call asked for after it runs before the app has answered it.
- **`dedupeToolCalls`.** Never asked of a handed-back call. Two identical ones are both pending.
- **A call that ends the exchange wins.** The calls that would have been handed back are answered `Not needed: the task finished first.` and nothing is pending.
- **Arguments that do not parse** are answered by the loop with the parse error: a call is handed back only where it would have been dispatched.
