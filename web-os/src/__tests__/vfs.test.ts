import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { useVfsStore, normalizePath, resolvePath } from '../core/vfs/vfsStore';

describe('NOVA OS Virtual File System', () => {
  beforeEach(async () => {
    await useVfsStore.getState().resetToSeed();
  });

  it('normalizes and resolves paths cleanly', () => {
    expect(normalizePath('/Users/nova/../nova/Desktop/./file.md')).toBe(
      '/Users/nova/Desktop/file.md'
    );
    expect(resolvePath('/Users/nova', '~/Documents')).toBe('/Users/nova/Documents');
  });

  it('creates, reads, renames, copies, moves, trashes, and restores files', () => {
    const vfs = useVfsStore.getState();
    const created = vfs.writeFile('/Users/nova/Documents/test.md', '# Hello NOVA');
    expect(created.name).toBe('test.md');
    expect(vfs.readFile('/Users/nova/Documents/test.md')).toBe('# Hello NOVA');

    const renamed = vfs.rename('/Users/nova/Documents/test.md', 'renamed.md');
    expect(renamed?.path).toBe('/Users/nova/Documents/renamed.md');

    const copied = vfs.copy('/Users/nova/Documents/renamed.md', '/Users/nova/Desktop');
    expect(copied?.path).toBe('/Users/nova/Desktop/renamed.md');

    const trashedOk = vfs.moveToTrash('/Users/nova/Documents/renamed.md');
    expect(trashedOk).toBe(true);
    expect(vfs.stat('/Users/nova/Documents/renamed.md')).toBeUndefined();
    expect(vfs.listTrash().some((n) => n.name === 'renamed.md')).toBe(true);

    const trashedNode = vfs.listTrash().find((n) => n.name === 'renamed.md')!;
    expect(vfs.restoreFromTrash(trashedNode.id)).toBe(true);
    expect(vfs.stat('/Users/nova/Documents/renamed.md')).toBeDefined();
  });
});
