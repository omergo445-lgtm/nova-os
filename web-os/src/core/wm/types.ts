export type AppId =
  | 'files'
  | 'safari'
  | 'messages'
  | 'mail'
  | 'photos'
  | 'music'
  | 'calendar'
  | 'weather'
  | 'notes'
  | 'sketch'
  | 'code'
  | 'calculator'
  | 'clock'
  | 'terminal'
  | 'monitor'
  | 'settings';

export type SnapZone =
  | 'left-half'
  | 'right-half'
  | 'top-half'
  | 'bottom-half'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'left-third'
  | 'center-third'
  | 'right-third'
  | 'left-two-thirds'
  | 'right-two-thirds'
  | 'center-focus'
  | 'maximize';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WindowTab {
  id: string;
  appId: AppId;
  title: string;
  filePath?: string;
}

export interface WindowFrame {
  id: string;
  spaceId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  restoreRect?: Rect;
  zIndex: number;
  minimized: boolean;
  maximized: boolean;
  snappedZone: SnapZone | null;
  pinned: boolean;
  parkedInStage: boolean;
  tabs: WindowTab[];
  activeTabId: string;
}

export interface WorkspaceSpace {
  id: string;
  name: string;
  wallpaperOverrideId?: string;
}
