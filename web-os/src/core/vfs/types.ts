export type VfsNodeType = 'file' | 'folder';

export interface VfsNode {
  id: string;
  name: string;
  path: string;
  parentPath: string | null;
  type: VfsNodeType;
  mimeType: string;
  content: string;
  size: number;
  createdAt: number;
  updatedAt: number;
  trashed?: boolean;
  originalPath?: string;
  tags?: string[];
}
