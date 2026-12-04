import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RunEventKind } from '../../src/run/events.ts';
import { FinishReason, Role } from '../../src/wire/wire.ts';
import { type Create, chunks, config, type Message, says, tool, toolNames } from '../helpers.ts';

const create = vi.fn<Create>();
/** Only the SDK-touching half is replaced; the rest of the client module is pure. */
vi.mock('../../src/endpoint/client.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/endpoint/client.ts')>()),
  getClient: () => ({ chat: { completions: { create } } }),
}));

const { runAgentLoop } = await import('../../src/run/agent-loop.ts');
const { resetCapabilities } = await import('../../src/endpoint/capabilities.ts');
const { artifactToolPrompt } = await import('../../src/run/artifacts.ts');

type ToolCallRequest = import('../../src/run/dispatch.ts').ToolCallRequest;
type ToolCallResult = import('../../src/run/dispatch.ts').ToolCallResult;
type RunEventInput = import('../../src/run/events.ts').RunEventInput;

/** A turn that asks for these calls. */
const calls = (...list: [name: string, args: Record<string, unknown>][]) =>
  chunks({
    choices: [
      {
        delta: {
          tool_calls: list.map(([name, args], index) => ({
            index,
            id: `c${index}`,
            function: { name, arguments: JSON.stringify(args) },
          })),
        },
        finish_reason: FinishReason.ToolCalls,
      },
    ],
  });

const question: Message[] = [{ role: Role.User, content: 'hi' }];
const bodies = () => create.mock.calls.map(([body]) => body);
/** What each request was sent, by the name of every tool it declared. */
const declared = () => bodies().map((body) => toolNames(body.tools));
const names = ['fs__write_file', 'fs__read_file', 'fs__edit_file'];
const tools = names.map(tool);
const write = { path: 'work/plan.md', content: '# Plan' };

beforeEach(() => create.mockReset());
afterEach(() => resetCapabilities());

describe('artifacts', () => {
  it('collects nothing but links, and declares no tool, unless asked', async () => {
    create.mockReturnValueOnce(calls(['fs__write_file', write])).mockReturnValueOnce(says('done'));
    const result = await runAgentLoop({ config, messages: question, tools, dispatch: async () => 'wrote' });
    expect(result.artifacts).toEqual([]);
    expect(declared()[0]).not.toContain('record_artifact');
  });

  describe('links', () => {
    /** A link to this uri, named after it. */
    const link = (uri: string, title?: string) => ({ uri, name: uri, ...(title ? { title } : {}) });

    it("puts only an answer's text in the transcript, and hands its links to the host", async () => {
      create.mockReturnValueOnce(calls(['write', {}])).mockReturnValueOnce(says('done'));
      const heard: ToolCallResult[] = [];
      const result = await runAgentLoop({
        config,
        messages: question,
        tools: [tool('write')],
        dispatch: async () => ({ text: 'saved', links: [link('doc://a')] }),
        onToolResult: (answer) => heard.push(answer),
      });
      expect(result.messages.find((m) => m.role === Role.Tool)).toMatchObject({ content: 'saved' });
      expect(JSON.stringify(create.mock.calls[1][0])).not.toContain('doc://a');
      expect(heard).toEqual([{ id: 'c0', name: 'write', ok: true, content: 'saved', links: [link('doc://a')] }]);
    });

    it('collects one artifact per uri in the order first seen, counting the calls that linked it', async () => {
      create
        .mockReturnValueOnce(calls(['write', { n: 1 }], ['write', { n: 2 }]))
        .mockReturnValueOnce(calls(['write', { n: 3 }]))
        .mockReturnValueOnce(says('done'));
      const answers = [
        [link('doc://a')],
        [link('doc://b', 'Bee'), link('doc://a'), link('doc://b', 'Bee')],
        [link('doc://a')],
      ];
      const events: RunEventInput[] = [];
      const result = await runAgentLoop({
        config,
        messages: question,
        tools: [tool('write')],
        dispatch: async () => ({ text: 'saved', links: answers.shift() }),
        onEvent: (event) => events.push(event),
      });
      expect(result.artifacts).toEqual([
        { link: link('doc://a'), callId: 'c0', tool: 'write', turn: 0, count: 3 },
        { link: link('doc://b', 'Bee'), callId: 'c1', tool: 'write', turn: 0, count: 1 },
      ]);
      expect(
        events
          .filter((event) => event.kind === RunEventKind.Artifact)
          .map(({ id, name, text, link }) => ({ id, name, text, uri: link?.uri })),
      ).toEqual([
        { id: 'c0', name: 'write', text: 'doc://a', uri: 'doc://a' },
        { id: 'c1', name: 'write', text: 'Bee', uri: 'doc://b' },
      ]);
      expect(result.metrics.artifacts).toBe(2);
    });

    it('does not count a deduplicated repeat, since nothing was made twice', async () => {
      create.mockReturnValueOnce(calls(['write', {}], ['write', {}])).mockReturnValueOnce(says('done'));
      const heard: ToolCallResult[] = [];
      const dispatch = vi.fn(async () => ({ text: 'saved', links: [link('doc://a')] }));
      const result = await runAgentLoop({
        config,
        messages: question,
        tools: [tool('write')],
        dispatch,
        parallel: true,
        onToolResult: (answer) => heard.push(answer),
      });
      expect(dispatch).toHaveBeenCalledTimes(1);
      expect(result.artifacts.map(({ count }) => count)).toEqual([1]);
      // The repeat still shares the first call's answer, links and all.
      expect(heard.map(({ links }) => links)).toEqual([[link('doc://a')], [link('doc://a')]]);
    });

    it('makes nothing of a call that threw or answered in words alone', async () => {
      create.mockReturnValueOnce(calls(['write', {}], ['read', {}])).mockReturnValueOnce(says('done'));
      const heard: ToolCallResult[] = [];
      const result = await runAgentLoop({
        config,
        messages: question,
        tools: [tool('write'), tool('read')],
        dispatch: async ({ name }) => {
          if (name === 'write') {
            throw new Error('disk full');
          }
          return 'read it';
        },
        onToolResult: (answer) => heard.push(answer),
      });
      expect(result.artifacts).toEqual([]);
      expect(result.metrics.artifacts).toBe(0);
      expect(heard.map((answer) => 'links' in answer)).toEqual([false, false]);
    });
  });

  describe('detect', () => {
    it('reads a successful write as an artifact, telling watchers once', async () => {
      create
        .mockReturnValueOnce(calls(['fs__write_file', write]))
        .mockReturnValueOnce(calls(['fs__edit_file', { path: 'work/plan.md', content: '# Plan, again' }]))
        .mockReturnValueOnce(says('done'));
      const events: RunEventInput[] = [];
      const result = await runAgentLoop({
        config,
        messages: question,
        tools,
        artifacts: { detect: true },
        dispatch: async () => 'wrote',
        onEvent: (event) => events.push(event),
      });
      expect(result.artifacts).toEqual([
        {
          link: { uri: 'work/plan.md', name: 'plan.md', mimeType: 'text/markdown' },
          callId: 'c0',
          tool: 'fs__write_file',
          turn: 0,
          count: 2,
          source: 'detected',
          action: 'updated',
          sizeBytes: 13,
        },
      ]);
      expect(events.filter((event) => event.kind === RunEventKind.Artifact).map(({ text }) => text)).toEqual([
        'work/plan.md',
      ]);
      expect(result.metrics.artifacts).toBe(1);
    });

    it('makes nothing of a write that threw, or one the predicate does not pass', async () => {
      create
        .mockReturnValueOnce(calls(['fs__write_file', write], ['board__create_note', { path: 'note/1' }]))
        .mockReturnValueOnce(says('done'));
      const result = await runAgentLoop({
        config,
        messages: question,
        tools: [...tools, tool('board__create_note')],
        artifacts: { detect: ({ name }: ToolCallRequest) => name.startsWith('board__') === false },
        dispatch: async ({ name }) => {
          if (name === 'fs__write_file') {
            throw new Error('disk full');
          }
          return 'noted';
        },
      });
      expect(result.artifacts).toEqual([]);
    });

    it('lets a link to the same location take over', async () => {
      create.mockReturnValueOnce(calls(['fs__write_file', write])).mockReturnValueOnce(says('done'));
      const result = await runAgentLoop({
        config,
        messages: question,
        tools,
        artifacts: { detect: true },
        dispatch: async () => ({ text: 'wrote', links: [{ uri: 'work/plan.md', name: 'plan', title: 'Plan' }] }),
      });
      expect(result.artifacts).toEqual([
        {
          // The write's guess fills only what the server's link left out.
          link: { uri: 'work/plan.md', name: 'plan', title: 'Plan', mimeType: 'text/markdown' },
          callId: 'c0',
          tool: 'fs__write_file',
          turn: 0,
          count: 1,
          action: 'created',
          sizeBytes: 6,
        },
      ]);
    });
  });

  describe("an answer's own", () => {
    it('adds and announces what an answer says it made, put down to that call', async () => {
      create.mockReturnValueOnce(calls(['save', { body: 'x' }])).mockReturnValueOnce(says('done'));
      const events: RunEventInput[] = [];
      const result = await runAgentLoop({
        config,
        messages: question,
        tools: [tool('save')],
        dispatch: async () => ({
          text: 'saved',
          artifacts: [
            { location: 'notes/a.md', source: 'declared', action: 'created', title: 'A', mediaType: 'text/markdown' },
          ],
        }),
        onEvent: (event) => events.push(event),
      });
      expect(result.artifacts).toEqual([
        {
          link: { uri: 'notes/a.md', name: 'a.md', title: 'A', mimeType: 'text/markdown' },
          callId: 'c0',
          tool: 'save',
          turn: 0,
          count: 1,
          source: 'declared',
        },
      ]);
      expect(events.filter((event) => event.kind === RunEventKind.Artifact)).toEqual([
        expect.objectContaining({ id: 'c0', name: 'save', text: 'A', source: 'declared' }),
      ]);
      expect(JSON.stringify(create.mock.calls[1][0])).not.toContain('notes/a.md');
    });

    it('fills in a detection with what the answer said, keeping the write’s action', async () => {
      create.mockReturnValueOnce(calls(['fs__edit_file', write])).mockReturnValueOnce(says('done'));
      const result = await runAgentLoop({
        config,
        messages: question,
        tools,
        artifacts: { detect: true },
        dispatch: async () => ({
          text: 'edited',
          artifacts: [{ location: '/work/plan.md', source: 'declared', action: 'created', title: 'Plan' }],
        }),
      });
      expect(result.artifacts).toEqual([
        {
          link: { uri: 'work/plan.md', name: 'plan.md', title: 'Plan', mimeType: 'text/markdown' },
          callId: 'c0',
          tool: 'fs__edit_file',
          turn: 0,
          count: 1,
          source: 'declared',
          action: 'updated',
          sizeBytes: 6,
        },
      ]);
    });

    it('takes nothing from a call that threw', async () => {
      create.mockReturnValueOnce(calls(['save', {}])).mockReturnValueOnce(says('done'));
      const result = await runAgentLoop({
        config,
        messages: question,
        tools: [tool('save')],
        dispatch: async () => {
          throw new Error('disk full');
        },
      });
      expect(result.artifacts).toEqual([]);
    });
  });

  describe('the app’s artifact tool', () => {
    it('tells the model of it in the system prompt, and never calls it', async () => {
      create.mockReturnValueOnce(says('done'));
      const dispatch = vi.fn(async () => 'never');
      await runAgentLoop({
        config,
        systemPrompt: 'Be brief.',
        messages: question,
        tools,
        hostTools: [tool('board__record_artifact')],
        artifacts: { tool: 'board__record_artifact' },
        dispatch,
      });
      expect(bodies()[0].messages[0]).toEqual({
        role: Role.System,
        content: `Be brief.\n\n${artifactToolPrompt('board__record_artifact')}`,
      });
      expect(dispatch).not.toHaveBeenCalled();
    });

    it('is refused before any request where it names none of the app’s tools', async () => {
      await expect(
        runAgentLoop({
          config,
          messages: question,
          tools,
          artifacts: { tool: 'record_artifact' },
          dispatch: async () => 'never',
        }),
      ).rejects.toThrow('artifacts.tool names record_artifact, which is none of the app');
      expect(create).not.toHaveBeenCalled();
    });

    it('is no tool the loop declares of its own', async () => {
      create.mockReturnValueOnce(says('done'));
      await runAgentLoop({
        config,
        messages: question,
        tools: [...tools, tool('record_artifact')],
        artifacts: { tool: 'record_artifact' },
        dispatch: async () => 'never',
      });
      expect(declared()[0].filter((name) => name === 'record_artifact')).toHaveLength(1);
    });
  });
});
