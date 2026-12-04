import type OpenAI from 'openai';
import { ToolDiscovery } from '../core/config.ts';
import { isRecord } from '../core/guards.ts';
import { CallIds } from '../wire/call-ids.ts';
import type { AgentLoopOptions } from './agent-loop.ts';
import { ELICIT_TOOL } from './elicit.ts';
import { isNested, type RunEvent, type RunEventInput, RunEventKind, type RunVia } from './events.ts';

/**
 * Running against a remote agent: a model that runs a whole agent loop of its own behind the chat
 * completions API, and hands the app's tools back to it with `finish_reason: "tool_calls"`.
 *
 * Its turns happen on the server, so what they say comes back as the server's own run events,
 * carried beside the chunks under a field of their own, `PROGRESS_FIELD` unless the app names
 * another. The encoder is for that server and the decoder for `runAgentLoop`, so the wire shape
 * lives with `RunEvent` and the two ends cannot drift.
 */

/**
 * The body field a remote agent's progress travels under where the app names no other:
 * `{ progress: true }` on a request, `{ event }` on a streamed chunk, and `{ runId, events }` on
 * an answer that is not streamed.
 *
 * @remarks
 * agent-core's name, the one key for everything an app and an agent server say beyond a chat
 * request, so the request's other agent fields (`servers`) live under it too. Another server
 * names its own: `RemoteAgentParams.progressField` for the loop, and the last argument of each
 * encoder and decoder here. A standard client skips it on the way in, and a server that refuses it
 * on the way out has it dropped by name.
 */
export const PROGRESS_FIELD = 'agent_core' as const;

/** The header that makes a resent request the same request: one key per turn, kept across its retries. */
export const IDEMPOTENCY_HEADER = 'Idempotency-Key' as const;

/** What a streamed chunk calls itself. */
const CHUNK_OBJECT = 'chat.completion.chunk' as const;

/** What a notice about the options an exchange with a remote agent sets aside opens with, ahead of their names. */
export const REMOTE_AGENT_NOTICE = 'left to the remote agent, which runs its own: ' as const;

/** The kinds of event a remote agent's progress says of its turns, which the loop then does not say too. */
const SERVER_OWNED: ReadonlySet<string> = new Set([
  RunEventKind.Turn,
  RunEventKind.Thinking,
  RunEventKind.Output,
  RunEventKind.ToolCall,
  RunEventKind.ToolResult,
  RunEventKind.Usage,
]);

/**
 * The kinds of event a remote agent's progress says of its own run and exchange, which are not
 * forwarded: the loop's own start and end describe the app's exchange, and the run's end is the app's.
 */
const UNFORWARDED: ReadonlySet<string> = new Set([
  RunEventKind.Exchange,
  RunEventKind.ExchangeEnd,
  RunEventKind.Done,
  RunEventKind.Elicit,
  RunEventKind.ElicitAnswer,
]);

/**
 * Whether a server's event tells of the reserved call as a tool call, which would put what a person
 * typed into the app's stored events. The loop says the question and the answer itself.
 *
 * @param event - The server's event.
 * @returns True of a `tool-call` or `tool-result` naming `ELICIT_TOOL`, nested or not.
 */
const talksOfElicit = ({ kind, name }: RunEvent) =>
  name === ELICIT_TOOL && (kind === RunEventKind.ToolCall || kind === RunEventKind.ToolResult);

/** Every kind a `RunEvent` may be, for telling one off the wire from something else. */
const KINDS: ReadonlySet<string> = new Set(Object.values(RunEventKind));

/**
 * A streamed chunk that carries one of a remote run's events: no choices, and the event beside them.
 *
 * @typeParam F - The field the event is under.
 */
export type ProgressChunk<F extends string = typeof PROGRESS_FIELD> = OpenAI.ChatCompletionChunk & {
  [K in F]: { event: RunEvent };
};

/** What an answer that is not streamed carries beside `choices`: the run, and what it said. */
export interface RunProgress {
  /** The remote agent's own run id. */
  runId: string;
  /** Its events in order, numbered by the server. */
  events: RunEvent[];
}

/**
 * Whether a value off the wire is one hop of a nested event's `via`.
 *
 * @param value - Anything, usually just parsed.
 * @returns True of an object with a string `runId` and a string `callId`.
 */
function isRunVia(value: unknown): value is RunVia {
  return isRecord(value) && typeof value.runId === 'string' && typeof value.callId === 'string';
}

/**
 * Whether a value off the wire is a whole run event, as `stamp` makes one.
 *
 * @param value - Anything, usually just parsed.
 * @returns True of an object with a known `kind`, a `runId`, a whole `seq`, an `at`, and every other
 * always-present field of the right kind. `usage` is checked only for being an object or `null`, and
 * a `via`, where there is one, for being a list of hops.
 */
function isRunEvent(value: unknown): value is RunEvent {
  if (!isRecord(value)) {
    return false;
  }
  const { kind, runId, seq, at, text, name, exchange, ok, usage, id, via } = value;
  const isKnown = typeof kind === 'string' && KINDS.has(kind);
  return (
    isKnown &&
    typeof exchange === 'string' &&
    typeof runId === 'string' &&
    Number.isInteger(seq) &&
    typeof at === 'number' &&
    typeof text === 'string' &&
    typeof name === 'string' &&
    (ok === null || typeof ok === 'boolean') &&
    (usage === null || isRecord(usage)) &&
    (id === undefined || typeof id === 'string') &&
    (via === undefined || (Array.isArray(via) && via.every(isRunVia)))
  );
}

/**
 * A run event as a progress chunk, for a server streaming a remote agent's run.
 *
 * @typeParam F - The field the event goes under.
 * @param event - The event, whole, under the server's run id and numbering.
 * @param head - The chunk's `id`, `created` and `model`, the same as the stream's other chunks.
 * @param [field] - The field the event goes under.
 * @returns A new chunk with empty `choices`, the event under `field`.
 */
export function progressChunk<F extends string = typeof PROGRESS_FIELD>(
  event: RunEvent,
  head: Pick<OpenAI.ChatCompletionChunk, 'id' | 'created' | 'model'>,
  field: F = PROGRESS_FIELD as F,
): ProgressChunk<F> {
  const chunk: OpenAI.ChatCompletionChunk = { ...head, object: CHUNK_OBJECT, choices: [] };
  return Object.assign(chunk, { [field]: { event } }) as ProgressChunk<F>;
}

/**
 * An answer that is not streamed, with a remote run's events beside its `choices`.
 *
 * @typeParam T - The completion's own type.
 * @typeParam F - The field the run goes under.
 * @param completion - The `chat.completion` body. Not written to.
 * @param runId - The server's run id.
 * @param events - What the run said, in order.
 * @param [field] - The field the run goes under.
 * @returns A copy of `completion` with `{ runId, events }` under `field`.
 */
export function withProgress<T extends object, F extends string = typeof PROGRESS_FIELD>(
  completion: T,
  runId: string,
  events: readonly RunEvent[],
  field: F = PROGRESS_FIELD as F,
): T & { [K in F]: RunProgress } {
  const progress: RunProgress = { runId, events: [...events] };
  return { ...completion, [field]: progress } as T & { [K in F]: RunProgress };
}

/**
 * The run event a streamed chunk carries, where it carries one.
 *
 * @param chunk - One chunk of the stream, as parsed.
 * @param [field] - The field the event is under.
 * @returns The event as the server sent it, its `runId`, `seq`, `at` and `via` kept, or `undefined`
 * for a chunk with none, and for one whose event is malformed or of a kind this version does not know.
 */
export function progressEvent(chunk: unknown, field: string = PROGRESS_FIELD): RunEvent | undefined {
  const carried = isRecord(chunk) ? chunk[field] : undefined;
  const event = isRecord(carried) ? carried.event : undefined;
  return isRunEvent(event) ? event : undefined;
}

/**
 * The warnings a remote agent's answer carries, as plain sentences: the app's parts it dropped.
 *
 * @param answer - A streamed chunk or a whole `chat.completion`, as parsed.
 * @param [field] - The field the warnings are under.
 * @returns Each warning's `message`, in order; empty where there are none, and for any entry that
 * carries no message.
 *
 * @remarks
 * An agent server stacking an app's `agent_core.prompt` on its agent's parts drops a part that asks
 * for a mode the agent's part does not allow, and says so here, on the last chunk of a stream. The
 * loop raises each as a notice, the same as it does for the parts it stacks itself.
 */
export function progressWarnings(answer: unknown, field: string = PROGRESS_FIELD): string[] {
  const carried = isRecord(answer) ? answer[field] : undefined;
  const warnings = isRecord(carried) && Array.isArray(carried.warnings) ? carried.warnings : [];
  return warnings.flatMap((warning) =>
    isRecord(warning) && typeof warning.message === 'string' ? [warning.message] : [],
  );
}

/**
 * The run id and events an answer that is not streamed carries, where it carries them.
 *
 * @param completion - The `chat.completion` body, as parsed.
 * @param [field] - The field the run is under.
 * @returns The run and its events, less any that are malformed or of an unknown kind; `undefined`
 * where the answer carries no run id or no list of events.
 */
export function progressEvents(completion: unknown, field: string = PROGRESS_FIELD): RunProgress | undefined {
  const carried = isRecord(completion) ? completion[field] : undefined;
  if (!isRecord(carried) || typeof carried.runId !== 'string' || !Array.isArray(carried.events)) {
    return undefined;
  }
  return { runId: carried.runId, events: carried.events.filter(isRunEvent) };
}

/**
 * A remote agent's `extraBody`, with its progress asked for under what the app wrote.
 *
 * @param extraBody - The app's. Not written to.
 * @param field - The field progress is asked for under.
 * @param [artifactTool] - The app's artifact tool, for the server's loop to tell its model of.
 * @returns A new body whose `field` object says `progress: true`, and names `artifactTool` where
 * there is one, unless the app's own says otherwise, the app's other fields under it kept.
 */
function askingProgress(
  extraBody: Record<string, unknown>,
  field: string,
  artifactTool?: string,
): Record<string, unknown> {
  const own = extraBody[field];
  const asked = { progress: true, ...(artifactTool === undefined ? {} : { artifactTool }) };
  return { ...extraBody, [field]: { ...asked, ...(isRecord(own) ? own : {}) } };
}

/** How `remoteRun` reads and asks for the server's progress. */
interface RemoteRunOptions {
  /**
   * The field the server's progress travels under.
   *
   * @defaultValue `PROGRESS_FIELD`
   */
  field?: string;
  /**
   * Makes a turn's idempotency key.
   *
   * @defaultValue `crypto.randomUUID`
   */
  newKey?: () => string;
  /** The app's artifact tool, sent as `artifactTool` in the progress field. Absent sends none. */
  artifactTool?: string;
  /**
   * Hears each of the server's own `artifact` events, the nested ones aside, for the caller's
   * artifacts. The event is forwarded besides.
   */
  onArtifact?: (event: RunEvent) => void;
}

/** What an exchange with a remote agent adds to each turn of `runAgentLoop`. */
interface RemoteRun {
  /** The config's `extraBody` with progress asked for, unless the app turned it off. */
  extraBody: Record<string, unknown>;
  /** The loop's own events: those the server's progress already says are left out. */
  emit: (input: RunEventInput) => void;
  /** Reads a chunk for the server's event, and forwards it. */
  onChunk: (chunk: OpenAI.ChatCompletionChunk) => void;
  /** One turn's headers: a fresh `IDEMPOTENCY_HEADER`, which its retries send again. */
  turnHeaders: () => Record<string, string>;
  /** The server's run id, once an event has named it. */
  runId: () => string | undefined;
}

/**
 * The parts of an exchange that differ against a remote agent: progress asked for and forwarded,
 * the loop's own turn events left to the server, and a key per turn.
 *
 * @param extraBody - The config's `extraBody`. Not written to.
 * @param told - Hears every event the exchange emits, the server's and the loop's.
 * @param [options] - The progress field, where keys come from, the app's artifact tool, and who
 * hears the server's artifacts.
 * @returns The exchange's remote half.
 *
 * @remarks
 * With progress on, the server says the `turn`, `thinking`, `output`, `tool-call`, `tool-result`
 * and `usage` of each of its turns, its handed-back calls included, so the loop says none of those
 * itself. The server's `exchange`, `exchange-end` and `done` are not forwarded: the loop's own start
 * and end say the app's exchange, and the run's end is the app's to say. Neither are its words on a
 * request for input, which the loop says itself. A nested event, one with a `via`, is forwarded
 * whatever its kind, except a tool event of the reserved `ELICIT_TOOL` call. With progress off, the
 * loop's own events are all there is, and all are said. The server's own `artifact` events also go
 * to `onArtifact`, so what it made counts in the caller's artifacts.
 */
export function remoteRun(
  extraBody: Record<string, unknown> | undefined,
  told: (event: RunEventInput | RunEvent) => void,
  {
    field = PROGRESS_FIELD,
    newKey = () => globalThis.crypto.randomUUID(),
    artifactTool,
    onArtifact,
  }: RemoteRunOptions = {},
): RemoteRun {
  const asked = askingProgress(extraBody ?? {}, field, artifactTool);
  const options = asked[field];
  const isForwarding = isRecord(options) && options.progress === true;
  let runId: string | undefined;
  return {
    extraBody: asked,
    emit: (input) => {
      const isServerOwned = isForwarding && SERVER_OWNED.has(input.kind);
      if (isServerOwned === false) {
        told(input);
      }
    },
    onChunk: (chunk) => {
      for (const text of progressWarnings(chunk, field)) {
        told({ kind: RunEventKind.Notice, text });
      }
      const event = progressEvent(chunk, field);
      if (!event) {
        return;
      }
      runId = event.runId;
      // A nested event is a run inside the server's, under one of its calls, so its start and end
      // are that run's to show rather than the server's own.
      const isForwarded = talksOfElicit(event) === false && (isNested(event) || UNFORWARDED.has(event.kind) === false);
      if (isForwarded) {
        told(event);
      }
      const isOwnArtifact = event.kind === RunEventKind.Artifact && isNested(event) === false;
      if (isOwnArtifact) {
        onArtifact?.(event);
      }
    },
    turnHeaders: () => ({ [IDEMPOTENCY_HEADER]: newKey() }),
    runId: () => runId,
  };
}

/**
 * A remote run's id, to spread into what the loop hands back.
 *
 * @param [remote] - The exchange's remote half. Absent on a model that is not a remote agent.
 * @returns `{ remoteRunId }` once an event has named the run, and otherwise nothing.
 */
export function remoteRunOf(remote?: RemoteRun): { remoteRunId?: string } {
  const remoteRunId = remote?.runId();
  return remoteRunId === undefined ? {} : { remoteRunId };
}

/**
 * An exchange's options with what a remote agent does for itself set aside, where the config says it is one.
 *
 * @param options - What `runAgentLoop` was given. Not written to.
 * @returns `options` itself without `config.remoteAgent`, and otherwise a copy that loads tools
 * eagerly and does not compact, prune, preselect, continue, recover calls from text, mint call ids
 * or size requests against `contextLength`. One notice names whichever of those the app had asked
 * for.
 *
 * @remarks
 * Ignored rather than refused: the flag comes from the model entry and the options from the app's
 * code, written once for every model, so a refusal would have every app branch on the flag. Each
 * is the server's to do, and on the client would break the exchange: a compaction or prune rewrites
 * the transcript the server resumes by, `load_tools` hides the app's tools, and a preselection or a
 * continuation is one more remote run.
 */
export function asRemoteAgent(options: AgentLoopOptions): AgentLoopOptions {
  const { config } = options;
  if (config.remoteAgent !== true) {
    return options;
  }
  const discovery = config.toolDiscovery ?? ToolDiscovery.Eager;
  const isOnDemand = discovery !== ToolDiscovery.Eager && (options.catalog?.length ?? 0) > 0;
  const asked = [
    options.compact ? 'compact' : '',
    options.prune ? 'prune' : '',
    options.preselect ? 'preselect' : '',
    isOnDemand ? `toolDiscovery "${discovery}"` : '',
    (options.maxContinuations ?? 0) > 0 ? 'maxContinuations' : '',
    options.recoverToolCalls === true ? 'recoverToolCalls' : '',
    options.callIds === CallIds.Minted ? `callIds "${CallIds.Minted}"` : '',
  ].filter((name) => name !== '');
  if (asked.length > 0) {
    options.onEvent?.({ kind: RunEventKind.Notice, text: `${REMOTE_AGENT_NOTICE}${asked.join(', ')}` });
  }
  return {
    ...options,
    config: { ...config, toolDiscovery: ToolDiscovery.Eager, contextLength: 0 },
    compact: false,
    prune: false,
    preselect: false,
    maxContinuations: 0,
    recoverToolCalls: false,
  };
}
