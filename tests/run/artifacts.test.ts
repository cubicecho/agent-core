import { describe, expect, it } from 'vitest';
import {
  type ArtifactDraft,
  ArtifactLedger,
  artifactEvent,
  artifactSource,
  artifactToolPrompt,
  bareLocation,
  detectArtifact,
  mediaTypeFor,
  remoteArtifact,
} from '../../src/run/artifacts.ts';

const at = (callId: string, tool = 'fs__write_file', turn = 0) => ({ callId, tool, turn });

/**
 * What an app's answer says of a location.
 *
 * @param location - The location.
 * @param [said] - Its title, description or media type.
 * @returns The declared draft.
 */
const declared = (location: string, said: Partial<ArtifactDraft> = {}): ArtifactDraft => ({
  location,
  source: 'declared',
  action: 'created',
  ...said,
});

describe('detectArtifact', () => {
  it('reads a write verb and a path as a created file, sized by its content', () => {
    expect(detectArtifact('fs__write_file', { path: '/a/b.md', content: 'héllo' })).toEqual({
      location: '/a/b.md',
      source: 'detected',
      action: 'created',
      mediaType: 'text/markdown',
      sizeBytes: 6,
    });
  });

  it('reads an edit as an update, a move as a move to its destination, and a delete as a delete', () => {
    expect(detectArtifact('fs__edit_file', { path: 'x.ts' })?.action).toBe('updated');
    expect(detectArtifact('fs__move_file', { source: 'a', destination: 'b' })).toMatchObject({
      location: 'b',
      action: 'moved',
    });
    expect(detectArtifact('delete_file', { path: 'gone.txt' })?.action).toBe('deleted');
  });

  it('makes nothing of a read, a folder, or a write with no location', () => {
    expect(detectArtifact('fs__read_file', { path: 'a' })).toBeNull();
    expect(detectArtifact('fs__create_directory', { path: 'a' })).toBeNull();
    expect(detectArtifact('fs__write_file', { content: 'a' })).toBeNull();
    expect(detectArtifact('fs__write_file', { path: '  ' })).toBeNull();
    expect(detectArtifact('fs__overwrite_file', { path: 'a' })).toBeNull();
  });
});

describe('bareLocation', () => {
  it('compares a location without its scheme or its outer slashes', () => {
    expect(bareLocation(' file:///work/a.md/ ')).toBe('work/a.md');
    expect(bareLocation('/work/a.md')).toBe('work/a.md');
    expect(bareLocation('s3://b/k.png')).toBe('b/k.png');
  });
});

describe('artifactToolPrompt', () => {
  it('names the tool', () => {
    expect(artifactToolPrompt('board__record_artifact')).toContain('board__record_artifact');
  });
});

describe('mediaTypeFor', () => {
  it('guesses off the extension only', () => {
    expect(mediaTypeFor('https://x/y/report.PDF?v=1')).toBe('application/pdf');
    expect(mediaTypeFor('/a/.env')).toBeNull();
    expect(mediaTypeFor('/a/Makefile')).toBeNull();
    expect(mediaTypeFor('/a/b.unknown')).toBeNull();
  });
});

describe('ArtifactLedger', () => {
  it('keeps one per location, the declared words and the last write’s action and size', () => {
    const log = new ArtifactLedger();
    const write = detectArtifact('fs__write_file', { path: 'p.md', content: 'one' });
    const said = declared('p.md', { title: 'Plan', description: 'The plan.' });
    const edit = detectArtifact('fs__edit_file', { path: 'p.md', content: 'three' });
    expect(write && log.add(write, at('c0'))).toBeDefined();
    expect(log.add(said, at('c1', 'record_artifact'))).toBeUndefined();
    expect(edit && log.add(edit, at('c2', 'fs__edit_file'))).toBeUndefined();
    expect(log.list()).toEqual([
      {
        link: { uri: 'p.md', name: 'p.md', title: 'Plan', description: 'The plan.', mimeType: 'text/markdown' },
        callId: 'c0',
        tool: 'fs__write_file',
        turn: 0,
        count: 2,
        source: 'declared',
        action: 'updated',
        sizeBytes: 5,
      },
    ]);
  });

  it('lets a link take over a guess, keeping only what the link left unsaid', () => {
    const log = new ArtifactLedger();
    log.add(declared('doc://a', { title: 'Mine', description: 'Said.' }), at('c0'));
    expect(log.link([{ uri: 'doc://a', name: 'a', title: 'Server' }], at('c1'))).toEqual([]);
    const [artifact] = log.list();
    expect(artifactSource(artifact)).toBe('linked');
    expect(artifact.link).toEqual({ uri: 'doc://a', name: 'a', title: 'Server', description: 'Said.' });
    expect(artifact.count).toBe(2);
  });

  it('lets a declared draft fill only what a link left out, and stay a link', () => {
    const log = new ArtifactLedger();
    log.link([{ uri: 'doc://a', name: 'a', title: 'Server' }], at('c0'));
    log.add(declared('doc://a', { title: 'Mine', description: 'Said.' }), at('c0'));
    const [artifact] = log.list();
    expect(artifact.source).toBeUndefined();
    expect(artifact.link).toMatchObject({ title: 'Server', description: 'Said.' });
    expect(artifact.count).toBe(1);
  });

  it('counts a call that both links and writes one location once', () => {
    const log = new ArtifactLedger();
    log.link([{ uri: 'a.md', name: 'a.md' }], at('c0'));
    const write = detectArtifact('fs__write_file', { path: 'a.md' });
    if (write) {
      log.add(write, at('c0'));
      log.add(write, at('c0', 'fs__write_file', 1));
    }
    expect(log.list().map(({ count, action }) => ({ count, action }))).toEqual([{ count: 2, action: 'created' }]);
  });

  it('lands a declared draft on the location it names bare, rather than beside it', () => {
    const log = new ArtifactLedger();
    const write = detectArtifact('fs__write_file', { path: 'work/plan.md' });
    if (write) {
      log.add(write, at('c0'));
    }
    log.add(declared('file:///work/plan.md', { title: 'Plan' }), at('c0'));
    expect(log.list().map(({ link, source }) => ({ uri: link.uri, title: link.title, source }))).toEqual([
      { uri: 'work/plan.md', title: 'Plan', source: 'declared' },
    ]);
  });

  it('announces a guess with its source and action, and a link with neither', () => {
    const log = new ArtifactLedger();
    const write = detectArtifact('fs__write_file', { path: 'a.md' });
    const added = write ? log.add(write, at('c0')) : undefined;
    expect(added && artifactEvent(added)).toEqual({
      kind: 'artifact',
      id: 'c0',
      name: 'fs__write_file',
      text: 'a.md',
      link: { uri: 'a.md', name: 'a.md', mimeType: 'text/markdown' },
      source: 'detected',
      action: 'created',
    });
    const [linked] = log.link([{ uri: 'doc://b', name: 'b', title: 'B' }], at('c1', 'save'));
    expect(artifactEvent(linked)).toEqual({
      kind: 'artifact',
      id: 'c1',
      name: 'save',
      text: 'B',
      link: { uri: 'doc://b', name: 'b', title: 'B' },
    });
  });
});

describe('remoteArtifact', () => {
  it('keeps a server’s link a link and its guess the guess it was', () => {
    const log = new ArtifactLedger();
    remoteArtifact(log, { id: 'r0', name: 'save', link: { uri: 'doc://a', name: 'a' } }, 1);
    remoteArtifact(
      log,
      {
        id: 'r1',
        name: 'Write',
        link: { uri: '/w/b.md', name: 'b.md', title: 'B' },
        source: 'detected',
        action: 'updated',
      },
      2,
    );
    remoteArtifact(log, { id: 'r2', name: 'nothing' }, 2);
    expect(log.list()).toEqual([
      { link: { uri: 'doc://a', name: 'a' }, callId: 'r0', tool: 'save', turn: 1, count: 1 },
      {
        link: { uri: '/w/b.md', name: 'b.md', title: 'B' },
        callId: 'r1',
        tool: 'Write',
        turn: 2,
        count: 1,
        source: 'detected',
        action: 'updated',
      },
    ]);
  });
});
