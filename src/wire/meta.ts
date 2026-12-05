import { isRecord } from '../core/guards.ts';

/**
 * The keys an MCP request's `_meta` carries between an agent router, its callers and the servers it
 * calls, and the readers of what they say.
 *
 * A router that sends a key and one that reads it import the same constant from here, so the two
 * cannot be spelled apart. The readers take `_meta` as `unknown`, since it arrives from the far side
 * of a request, and answer something safe for anything they cannot read.
 */

/**
 * The `_meta` key a run's tool call carries its depth under: how many agents deep the agent it would
 * start is. Only the number is sent, never a run's id.
 */
export const AGENT_DEPTH_META_KEY = 'cubicecho.com/agent-depth' as const;

/**
 * The `_meta` key a call names the session it was made in under, as `{ id }`: the conversation, kept
 * by the app, that the run making the call belongs to. It is the `com.cubicecho/session` extension's
 * id, which `@cubicecho/mcp-host` exports as `SESSION_EXTENSION_ID`. A router files the run the call starts under it, so one
 * session's runs group together however many agents they passed through.
 *
 * @remarks
 * Only a label, as `SESSION_HEADER` is on a model request: it grants nothing and changes no answer.
 */
export const SESSION_META_KEY = 'com.cubicecho/session' as const;

/** The `_meta` key a progress notification carries one of the run's `RunEvent`s under. */
export const RUN_EVENT_META_KEY = 'cubicecho.com/run-event' as const;

/**
 * The `_meta` key a request names its client's capabilities under, as MCP's 2026-07-28 revision
 * has it, so a stateless server learns on each call whether the caller can answer its questions.
 */
export const CLIENT_CAPABILITIES_META_KEY = 'io.modelcontextprotocol/clientCapabilities' as const;

/**
 * The `_meta` key a tool call said its caller can answer questions in form mode under, before MCP
 * named `CLIENT_CAPABILITIES_META_KEY`.
 *
 * @deprecated Send {@link CLIENT_CAPABILITIES_META_KEY}. `elicitModesOf` still reads this one where
 * that is absent.
 */
export const CAN_ELICIT_META_KEY = 'cubicecho.com/can-elicit' as const;

/** The ways a server may ask a question: a form the client fills in, or a URL it opens. */
export const ElicitMode = {
  /** A form, whose fields the request's schema declares. */
  Form: 'form',
  /** A page the person is sent to. */
  Url: 'url',
} as const;

/** Any one of the modes in `ElicitMode`. */
export type ElicitMode = (typeof ElicitMode)[keyof typeof ElicitMode];

/** The depth of a run nothing but an app started: no agent's call named one. */
export const APP_RUN_DEPTH = 0;

/**
 * How many agents deep the run a call would start is, from the call's `_meta`.
 *
 * @param meta - The call's `_meta`, as it arrived.
 * @returns The depth under `AGENT_DEPTH_META_KEY` where it is a whole number of zero or more;
 * `APP_RUN_DEPTH` for anything else, which is a call from an app rather than an agent.
 */
export function depthOf(meta: unknown): number {
  const named = isRecord(meta) ? meta[AGENT_DEPTH_META_KEY] : undefined;
  const isDepth = typeof named === 'number' && Number.isInteger(named) && named >= APP_RUN_DEPTH;
  return isDepth ? named : APP_RUN_DEPTH;
}

/**
 * The session a call was made in, from the call's `_meta`, in the `com.cubicecho/session` extension's
 * shape: `{ id }` under `SESSION_META_KEY`.
 *
 * @param meta - The call's `_meta`, as it arrived.
 * @returns The `id` under `SESSION_META_KEY`, trimmed; null for anything else, and for one that is
 * empty once trimmed. A reader that stores it applies its own length and character rules.
 */
export function sessionOf(meta: unknown): string | null {
  const named = isRecord(meta) ? meta[SESSION_META_KEY] : undefined;
  const id = isRecord(named) ? named.id : undefined;
  const session = typeof id === 'string' ? id.trim() : '';
  return session === '' ? null : session;
}

/**
 * The modes in which a call's client can answer a server's questions, from the capabilities its
 * `_meta` names.
 *
 * @param meta - The call's `_meta`, as it arrived.
 * @returns The modes, in `ElicitMode`'s order; empty where the client can answer none.
 *
 * @remarks
 * An `elicitation` that names neither mode (`{}`) means form, as the spec says. Where
 * `CLIENT_CAPABILITIES_META_KEY` names no `elicitation` object, the deprecated `CAN_ELICIT_META_KEY`
 * set to `true` still means form.
 */
export function elicitModesOf(meta: unknown): ElicitMode[] {
  if (isRecord(meta) === false) {
    return [];
  }
  const capabilities = meta[CLIENT_CAPABILITIES_META_KEY];
  const elicitation = isRecord(capabilities) ? capabilities.elicitation : undefined;
  if (isRecord(elicitation)) {
    const named = Object.values(ElicitMode).filter((mode) => isRecord(elicitation[mode]));
    return named.length === 0 ? [ElicitMode.Form] : named;
  }
  return meta[CAN_ELICIT_META_KEY] === true ? [ElicitMode.Form] : [];
}
