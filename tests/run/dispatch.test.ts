import { describe, expect, it } from 'vitest';
import type { ToolCallReport, ToolProgress } from '../../src/run/dispatch.ts';
import { type RunEvent, RunEventKind } from '../../src/run/events.ts';

describe('ToolCallReport', () => {
  it("hands its log over where agent-mcp-pool's onLog goes", () => {
    // The pool's `CallOptions.onLog` as 3.13.0 declares it: the level a closed union, and a
    // `dropped` count on the cap's summary. This compiling is the test.
    type PoolLevel = 'debug' | 'info' | 'notice' | 'warning' | 'error' | 'critical' | 'alert' | 'emergency';
    type PoolEntry = { level: PoolLevel; logger?: string; data: unknown; dropped?: number };
    const options = (report: ToolCallReport): { onLog?: (entry: PoolEntry) => void } => ({ onLog: report.log });
    expect(options).toBeTypeOf('function');
  });
});

describe('ToolProgress', () => {
  it('narrows to a line or a run event by which member is set', () => {
    const event: RunEvent = {
      runId: 'r1',
      seq: 1,
      at: 0,
      kind: RunEventKind.Notice,
      text: 'hi',
      name: '',
      exchange: 'e1',
      ok: null,
      usage: null,
    };
    const said: ToolProgress[] = [{ message: 'halfway' }, { event }];
    const read = said.map((progress) => (progress.event === undefined ? progress.message : progress.event.kind));
    expect(read).toEqual(['halfway', RunEventKind.Notice]);
  });
});
