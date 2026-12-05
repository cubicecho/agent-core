import { describe, expect, it } from 'vitest';
import {
  AGENT_DEPTH_META_KEY,
  APP_RUN_DEPTH,
  CAN_ELICIT_META_KEY,
  CLIENT_CAPABILITIES_META_KEY,
  depthOf,
  ElicitMode,
  elicitModesOf,
  SESSION_META_KEY,
  sessionOf,
} from '../../src/wire/meta.ts';

describe('depthOf', () => {
  it('reads the depth an agent named', () => {
    expect(depthOf({ [AGENT_DEPTH_META_KEY]: 2 })).toBe(2);
    expect(depthOf({ [AGENT_DEPTH_META_KEY]: 0 })).toBe(0);
  });

  it("reads anything else as an app's run", () => {
    const metas = [
      undefined,
      null,
      [],
      {},
      ...[-1, 1.5, '2', Number.NaN, Infinity].map((d) => ({ [AGENT_DEPTH_META_KEY]: d })),
    ];
    for (const meta of metas) {
      expect(depthOf(meta)).toBe(APP_RUN_DEPTH);
    }
  });
});

describe('sessionOf', () => {
  it('reads the session a call named, trimmed', () => {
    expect(sessionOf({ [SESSION_META_KEY]: { id: 'chat-42' } })).toBe('chat-42');
    expect(sessionOf({ [SESSION_META_KEY]: { id: '  chat-42 ' } })).toBe('chat-42');
  });

  it('reads anything else as no session', () => {
    const metas = [
      undefined,
      null,
      'chat-42',
      [],
      {},
      ...['chat-42', '', 42, null, {}].map((s) => ({ [SESSION_META_KEY]: s })),
      ...['', '   ', 42, null].map((id) => ({ [SESSION_META_KEY]: { id } })),
    ];
    for (const meta of metas) {
      expect(sessionOf(meta)).toBeNull();
    }
  });
});

describe('elicitModesOf', () => {
  /**
   * A `_meta` naming an elicitation capability.
   *
   * @param elicitation - The capability.
   * @returns The `_meta`.
   */
  const declaring = (elicitation: unknown) => ({ [CLIENT_CAPABILITIES_META_KEY]: { elicitation } });

  it('reads the modes the client named', () => {
    expect(elicitModesOf(declaring({ form: {}, url: {} }))).toEqual([ElicitMode.Form, ElicitMode.Url]);
    expect(elicitModesOf(declaring({ url: {} }))).toEqual([ElicitMode.Url]);
  });

  it('reads an elicitation that names no mode as form', () => {
    expect(elicitModesOf(declaring({}))).toEqual([ElicitMode.Form]);
    expect(elicitModesOf(declaring({ url: true }))).toEqual([ElicitMode.Form]);
  });

  it('falls back to the deprecated key only where no elicitation is named', () => {
    expect(elicitModesOf({ [CAN_ELICIT_META_KEY]: true })).toEqual([ElicitMode.Form]);
    expect(elicitModesOf({ ...declaring({ url: {} }), [CAN_ELICIT_META_KEY]: true })).toEqual([ElicitMode.Url]);
  });

  it('reads none from a caller that declares nothing', () => {
    for (const meta of [undefined, 'x', {}, { [CAN_ELICIT_META_KEY]: 'yes' }, declaring(undefined)]) {
      expect(elicitModesOf(meta)).toEqual([]);
    }
  });
});
