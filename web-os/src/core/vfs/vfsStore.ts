import { create } from 'zustand';
import type { VfsNode } from './types';
import { createSeedNodes } from './seedData';
import { loadAllNodesFromDb, saveAllNodesToDb } from './db';

export function normalizePath(rawPath: string): string {
  if (!rawPath || rawPath === '/') return '/';
  const parts = rawPath.split('/').filter(Boolean);
  const resolved: string[] = [];
  for (const part of parts) {
    if (part === '.') continue;
    if (part === '..') {
      resolved.pop();
    } else {
      resolved.push(part);
    }
  }
  return '/' + resolved.join('/');
}

export function resolvePath(cwd: string, target: string): string {
  if (target.startsWith('~')) {
    return normalizePath('/Users/nova' + target.slice(1));
  }
  if (target.startsWith('/')) {
    return normalizePath(target);
  }
  return normalizePath(`${cwd}/${target}`);
}

export function parentOfPath(p: string): string | null {
  const norm = normalizePath(p);
  if (norm === '/') return null;
  const idx = norm.lastIndexOf('/');
  return idx <= 0 ? '/' : norm.slice(0, idx);
}

export function basenameOfPath(p: string): string {
  const norm = normalizePath(p);
  if (norm === '/') return '/';
  const idx = norm.lastIndexOf('/');
  return norm.slice(idx + 1);
}

export function inferMimeType(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  switch (ext) {
    case 'md':
    case 'markdown':
      return 'text/markdown';
    case 'html':
    case 'htm':
      return 'text/html';
    case 'css':
      return 'text/css';
    case 'ts':
    case 'tsx':
      return 'text/typescript';
    case 'js':
    case 'jsx':
      return 'text/javascript';
    case 'json':
      return 'application/json';
    case 'svg':
      return 'image/svg+xml';
    case 'png':
      return 'image/png';
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'nova-track':
      return 'audio/x-nova-track';
    default:
      return 'text/plain';
  }
}

interface VfsState {
  nodes: VfsNode[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  resetToSeed: () => Promise<void>;
  list: (dirPath: string) => VfsNode[];
  listTrash: () => VfsNode[];
  stat: (path: string) => VfsNode | undefined;
  getById: (id: string) => VfsNode | undefined;
  readFile: (path: string) => string | undefined;
  writeFile: (path: string, content: string, mimeType?: string) => VfsNode;
  mkdir: (path: string) => VfsNode;
  rename: (path: string, newName: string) => VfsNode | undefined;
  move: (srcPath: string, destDirPath: string) => VfsNode | undefined;
  copy: (srcPath: string, destDirPath: string) => VfsNode | undefined;
  moveToTrash: (path: string) => boolean;
  restoreFromTrash: (id: string) => boolean;
  deletePermanent: (id: string) => boolean;
  emptyTrash: () => void;
  search: (query: string) => VfsNode[];
}

function persistAsync(nodes: VfsNode[]) {
  void saveAllNodesToDb(nodes);
}

export const useVfsStore = create<VfsState>((set, get) => ({
  nodes: createSeedNodes(),
  hydrated: false,

  hydrate: async () => {
    const saved = await loadAllNodesFromDb();
    if (saved && saved.length > 0) {
      set({ nodes: saved, hydrated: true });
    } else {
      const seeded = createSeedNodes();
      await saveAllNodesToDb(seeded);
      set({ nodes: seeded, hydrated: true });
    }
  },

  resetToSeed: async () => {
    const seeded = createSeedNodes();
    await saveAllNodesToDb(seeded);
    set({ nodes: seeded, hydrated: true });
  },

  list: (dirPath: string) => {
    const norm = normalizePath(dirPath);
    return get()
      .nodes.filter((n) => !n.trashed && n.parentPath === norm)
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  },

  listTrash: () => {
    return get()
      .nodes.filter((n) => n.trashed)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  },

  stat: (path: string) => {
    const norm = normalizePath(path);
    if (norm === '/') {
      return {
        id: 'root',
        name: '/',
        path: '/',
        parentPath: null,
        type: 'folder',
        mimeType: 'inode/directory',
        content: '',
        size: 0,
        createdAt: 0,
        updatedAt: 0,
      };
    }
    return get().nodes.find((n) => !n.trashed && n.path === norm);
  },

  getById: (id: string) => get().nodes.find((n) => n.id === id),

  readFile: (path: string) => {
    const node = get().stat(path);
    if (!node || node.type !== 'file') return undefined;
    return node.content;
  },

  writeFile: (path: string, content: string, mimeType?: string) => {
    const norm = normalizePath(path);
    const parent = parentOfPath(norm) ?? '/';
    const name = basenameOfPath(norm);
    if (parent !== '/' && !get().stat(parent)) {
      get().mkdir(parent);
    }
    const existing = get().nodes.find((n) => !n.trashed && n.path === norm);
    const now = Date.now();
    if (existing) {
      const updated: VfsNode = {
        ...existing,
        content,
        size: content.length,
        mimeType: mimeType ?? existing.mimeType,
        updatedAt: now,
      };
      const next = get().nodes.map((n) => (n.id === existing.id ? updated : n));
      set({ nodes: next });
      persistAsync(next);
      return updated;
    }

    const created: VfsNode = {
      id: `vfs-${now}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      path: norm,
      parentPath: parent,
      type: 'file',
      mimeType: mimeType ?? inferMimeType(name),
      content,
      size: content.length,
      createdAt: now,
      updatedAt: now,
    };
    const next = [...get().nodes, created];
    set({ nodes: next });
    persistAsync(next);
    return created;
  },

  mkdir: (path: string) => {
    const norm = normalizePath(path);
    const existing = get().stat(norm);
    if (existing && existing.type === 'folder') return existing;

    const parent = parentOfPath(norm) ?? '/';
    if (parent !== '/' && !get().stat(parent)) {
      get().mkdir(parent);
    }
    const now = Date.now();
    const folder: VfsNode = {
      id: `vfs-dir-${now}-${Math.random().toString(36).slice(2, 8)}`,
      name: basenameOfPath(norm),
      path: norm,
      parentPath: parent,
      type: 'folder',
      mimeType: 'inode/directory',
      content: '',
      size: 0,
      createdAt: now,
      updatedAt: now,
    };
    const next = [...get().nodes, folder];
    set({ nodes: next });
    persistAsync(next);
    return folder;
  },

  rename: (path: string, newName: string) => {
    const cleanName = newName.trim().replace(/\//g, '');
    if (!cleanName) return undefined;
    const norm = normalizePath(path);
    const target = get().stat(norm);
    if (!target) return undefined;
    const newPath = normalizePath(`${target.parentPath ?? '/'}/${cleanName}`);
    if (newPath === norm) return target;
    if (get().stat(newPath)) return undefined;

    const now = Date.now();
    const next = get().nodes.map((n) => {
      if (n.id === target.id) {
        return {
          ...n,
          name: cleanName,
          path: newPath,
          mimeType: n.type === 'file' ? inferMimeType(cleanName) : n.mimeType,
          updatedAt: now,
        };
      }
      if (!n.trashed && n.path.startsWith(norm + '/')) {
        const subRel = n.path.slice(norm.length);
        const updatedPath = newPath + subRel;
        return {
          ...n,
          path: updatedPath,
          parentPath: parentOfPath(updatedPath),
          updatedAt: now,
        };
      }
      return n;
    });
    set({ nodes: next });
    persistAsync(next);
    return get().stat(newPath);
  },

  move: (srcPath: string, destDirPath: string) => {
    const srcNorm = normalizePath(srcPath);
    const destNorm = normalizePath(destDirPath);
    const node = get().stat(srcNorm);
    const destDir = get().stat(destNorm);
    if (!node || !destDir || destDir.type !== 'folder') return undefined;
    if (destNorm === srcNorm || destNorm.startsWith(srcNorm + '/')) return undefined;

    let finalName = node.name;
    let newPath = normalizePath(`${destNorm}/${finalName}`);
    if (newPath === srcNorm) return node;
    if (get().stat(newPath)) {
      const dot = finalName.lastIndexOf('.');
      finalName =
        dot > 0
          ? `${finalName.slice(0, dot)} (moved)${finalName.slice(dot)}`
          : `${finalName} (moved)`;
      newPath = normalizePath(`${destNorm}/${finalName}`);
    }

    const now = Date.now();
    const next = get().nodes.map((n) => {
      if (n.id === node.id) {
        return { ...n, name: finalName, path: newPath, parentPath: destNorm, updatedAt: now };
      }
      if (!n.trashed && n.path.startsWith(srcNorm + '/')) {
        const subRel = n.path.slice(srcNorm.length);
        const updatedPath = newPath + subRel;
        return { ...n, path: updatedPath, parentPath: parentOfPath(updatedPath), updatedAt: now };
      }
      return n;
    });
    set({ nodes: next });
    persistAsync(next);
    return get().stat(newPath);
  },

  copy: (srcPath: string, destDirPath: string) => {
    const srcNorm = normalizePath(srcPath);
    const destNorm = normalizePath(destDirPath);
    const node = get().stat(srcNorm);
    const destDir = get().stat(destNorm);
    if (!node || !destDir || destDir.type !== 'folder') return undefined;

    let copyName = node.name;
    let newPath = normalizePath(`${destNorm}/${copyName}`);
    let counter = 1;
    while (get().stat(newPath)) {
      const dot = node.name.lastIndexOf('.');
      const suffix = counter === 1 ? ' copy' : ` copy ${counter}`;
      copyName =
        node.type === 'file' && dot > 0
          ? `${node.name.slice(0, dot)}${suffix}${node.name.slice(dot)}`
          : `${node.name}${suffix}`;
      newPath = normalizePath(`${destNorm}/${copyName}`);
      counter++;
    }

    const now = Date.now();
    const clones: VfsNode[] = [];
    for (const n of get().nodes) {
      if (n.trashed) continue;
      if (n.id === node.id) {
        clones.push({
          ...n,
          id: `vfs-copy-${now}-${Math.random().toString(36).slice(2, 8)}`,
          name: copyName,
          path: newPath,
          parentPath: destNorm,
          createdAt: now,
          updatedAt: now,
        });
      } else if (n.path.startsWith(srcNorm + '/')) {
        const subRel = n.path.slice(srcNorm.length);
        const clonedPath = newPath + subRel;
        clones.push({
          ...n,
          id: `vfs-copy-${now}-${Math.random().toString(36).slice(2, 8)}`,
          path: clonedPath,
          parentPath: parentOfPath(clonedPath),
          createdAt: now,
          updatedAt: now,
        });
      }
    }
    const next = [...get().nodes, ...clones];
    set({ nodes: next });
    persistAsync(next);
    return get().stat(newPath);
  },

  moveToTrash: (path: string) => {
    const norm = normalizePath(path);
    const target = get().stat(norm);
    if (!target || norm === '/Users/nova' || norm === '/Users') return false;
    const now = Date.now();
    const next = get().nodes.map((n) => {
      if (n.id === target.id || (!n.trashed && n.path.startsWith(norm + '/'))) {
        return { ...n, trashed: true, originalPath: n.path, updatedAt: now };
      }
      return n;
    });
    set({ nodes: next });
    persistAsync(next);
    return true;
  },

  restoreFromTrash: (id: string) => {
    const target = get().nodes.find((n) => n.id === id && n.trashed);
    if (!target) return false;
    const origPrefix = target.originalPath ?? target.path;
    const parent = parentOfPath(origPrefix) ?? '/Users/nova/Desktop';
    if (parent !== '/' && !get().stat(parent)) {
      get().mkdir(parent);
    }
    const now = Date.now();
    const next = get().nodes.map((n) => {
      if (n.id === target.id || (n.trashed && n.originalPath?.startsWith(origPrefix + '/'))) {
        return { ...n, trashed: false, updatedAt: now };
      }
      return n;
    });
    set({ nodes: next });
    persistAsync(next);
    return true;
  },

  deletePermanent: (id: string) => {
    const target = get().nodes.find((n) => n.id === id);
    if (!target) return false;
    const prefix = target.path;
    const next = get().nodes.filter(
      (n) => n.id !== id && !n.path.startsWith(prefix + '/')
    );
    set({ nodes: next });
    persistAsync(next);
    return true;
  },

  emptyTrash: () => {
    const next = get().nodes.filter((n) => !n.trashed);
    set({ nodes: next });
    persistAsync(next);
  },

  search: (query: string) => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return get()
      .nodes.filter(
        (n) =>
          !n.trashed &&
          (n.name.toLowerCase().includes(q) ||
            (n.type === 'file' &&
              !n.content.startsWith('data:image') &&
              n.content.toLowerCase().includes(q)))
      )
      .slice(0, 25);
  },
}));
