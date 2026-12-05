import { Container as PixiContainer } from 'pixi.js';
import { createContext, useContext, useLayoutEffect, useMemo } from 'react';

import { useThemeConfigValue } from '../host';
import { OPEN_ANIMATION_KEY, OpenAnimationFrame, openAnimationFrame, parseOpenAnimation } from '../utils/openAnimation';
import { invalidateFrame } from '../utils/renderGate';
import { useLatest } from './useLatest';

/**
 * Whether something this is drawn in already pops in (`useOpenAnimation`): a frame nested in a
 * window, a pane, a frame inside a popup or a room menu comes up with it, not on its own.
 */
export const OpenAnimationContext = createContext(false);

/** Puts a container at one frame of its pop-in: scaled about its middle (`centerX`, `centerY`, local), risen by the frame's offset from `at`. */
const placeOpenFrame = (node: PixiContainer, frame: OpenAnimationFrame, at: { x: number; y: number }, centerX: number, centerY: number): void => {
    if (node.destroyed) return;

    node.alpha = frame.alpha;
    node.scale.set(frame.scale);
    // Scaled about its top left; moved back so it grows about its middle.
    node.x = at.x + (centerX * (1 - frame.scale));
    node.y = at.y + (centerY * (1 - frame.scale)) + frame.offsetY;
    invalidateFrame();
};

export interface OpenAnimationOptions {
    /** Where the container sits when it is not animating - its `x`/`y` props - read on every frame, so a drag during the pop-in is followed. */
    base?: () => { x: number; y: number };
    /** A change starts the pop-in again (a room menu that moves to another object). */
    restartKey?: unknown;
}

/**
 * Not Flash's: pops a window-like container in once it is `ready` (shown), as the theme's
 * `windows.animation` says (`utils/openAnimation.ts`): its alpha, scale about its middle and a rise
 * into place, frame by frame, ending exactly where it was. With no such value it does nothing, and
 * it does nothing inside another container that pops in (`OpenAnimationContext`). The first frame
 * is set in a layout effect, so the container is never drawn whole before it starts.
 */
export const useOpenAnimation = (node: PixiContainer | null, ready: boolean, { base, restartKey }: OpenAnimationOptions = {}): void => {
    const value = useThemeConfigValue<unknown>(OPEN_ANIMATION_KEY);
    const animation = useMemo(() => parseOpenAnimation(value), [ value ]);
    const nested = useContext(OpenAnimationContext);
    const baseRef = useLatest(base);

    useLayoutEffect(() => {
        if (!animation || nested || !ready || !node || node.destroyed) return;

        const bounds = node.getLocalBounds().rectangle;
        const centerX = bounds.x + (bounds.width / 2);
        const centerY = bounds.y + (bounds.height / 2);
        const startedAt = performance.now();
        let handle = 0;

        const apply = (fraction: number) => placeOpenFrame(node, openAnimationFrame(animation, fraction), baseRef.current?.() ?? { x: 0, y: 0 }, centerX, centerY);

        const step = () => {
            const fraction = (performance.now() - startedAt) / animation.openMs;

            apply(fraction);

            if (fraction < 1) handle = requestAnimationFrame(step);
        };

        apply(0);
        handle = requestAnimationFrame(step);

        return () => {
            cancelAnimationFrame(handle);
            apply(1);
        };
    }, [ animation, nested, ready, node, restartKey, baseRef ]);
};
