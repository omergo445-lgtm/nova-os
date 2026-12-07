import { describe, it, expect, beforeEach } from 'vitest';
import { useWmStore } from '../core/wm/wmStore';
import { computeSnapRect, detectPointerSnapZone } from '../core/wm/snapEngine';

describe('NOVA OS Window Manager, Tab-Groups, Stage Rail & Spaces', () => {
  beforeEach(() => {
    useWmStore.getState().resetWm();
  });

  it('computes accurate snap zones respecting shell chrome and Stage Rail insets', () => {
    const leftNoRail = computeSnapRect('left-half', 1440, 900, false);
    const leftWithRail = computeSnapRect('left-half', 1440, 900, true);
    expect(leftWithRail.x).toBeGreaterThan(leftNoRail.x);
    expect(leftNoRail.y).toBe(28);

    expect(detectPointerSnapZone(5, 450, 1440, 900)).toBe('left-half');
    expect(detectPointerSnapZone(1435, 450, 1440, 900)).toBe('right-half');
    expect(detectPointerSnapZone(10, 10, 1440, 900)).toBe('top-left');
    expect(detectPointerSnapZone(720, 10, 1440, 900)).toBe('maximize');
  });

  it('merges two separate app windows into a cross-app Window Tab-Group and detaches cleanly', () => {
    const wm = useWmStore.getState();
    const codeFrameId = wm.openApp('code');
    const termFrameId = wm.openApp('terminal');

    wm.mergeFramesIntoTabs(termFrameId, codeFrameId);
    const merged = useWmStore.getState().frames.find((f) => f.id === codeFrameId)!;
    expect(merged.tabs.length).toBe(2);
    expect(merged.tabs.map((t) => t.appId)).toEqual(['code', 'terminal']);

    const termTab = merged.tabs.find((t) => t.appId === 'terminal')!;
    const detachedFrameId = useWmStore.getState().detachTabToWindow(codeFrameId, termTab.id);
    expect(detachedFrameId).toBeTruthy();
    expect(useWmStore.getState().frames.find((f) => f.id === codeFrameId)?.tabs.length).toBe(1);
    expect(useWmStore.getState().frames.find((f) => f.id === detachedFrameId)?.tabs[0].appId).toBe(
      'terminal'
    );
  });

  it('parks windows into Stage Rail and swaps them back onto stage', () => {
    const wm = useWmStore.getState();
    const f1 = wm.openApp('files');
    const f2 = wm.openApp('music');

    wm.parkFrameToStage(f1);
    expect(useWmStore.getState().frames.find((f) => f.id === f1)?.parkedInStage).toBe(true);

    // Swapping f1 back onto stage parks f2 automatically
    useWmStore.getState().activateFromStage(f1, false);
    expect(useWmStore.getState().frames.find((f) => f.id === f1)?.parkedInStage).toBe(false);
    expect(useWmStore.getState().frames.find((f) => f.id === f2)?.parkedInStage).toBe(true);
  });

  it('creates virtual Spaces and moves windows across Spaces', () => {
    const wm = useWmStore.getState();
    const frameId = wm.openApp('calculator');
    const newSpaceId = wm.createSpace('Research');
    useWmStore.getState().moveFrameToSpace(frameId, newSpaceId);
    expect(useWmStore.getState().frames.find((f) => f.id === frameId)?.spaceId).toBe(newSpaceId);
  });
});
