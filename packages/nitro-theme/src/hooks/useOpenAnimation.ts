import { GetRenderer } from '@nitrodevco/nitro-renderer';
import { Container as PixiContainer, Point, Sprite } from 'pixi.js';
import { createContext, useContext, useLayoutEffect, useMemo } from 'react';

import { useThemeConfigValue } from '../host';
import { closeAnimationFrame, OPEN_ANIMATION_KEY, OpenAnimation, OpenAnimationFrame, openAnimationFrame, parseOpenAnimation } from '../utils/openAnimation';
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

/** Above every window: a closing window's picture is drawn over what it was in, which is gone. */
const CLOSING_Z_INDEX = 100000;

/**
 * The close: React takes a window out at once, so a picture of it is taken as it goes (still whole
 * and in place) and that fades out, shrinks and sinks on the stage over `closeMs`, then is
 * destroyed. Nothing of the window is kept. A window not drawn as it closes - hidden, or faded out
 * by its own code (a room name bubble's fade) - leaves no picture.
 */
const playClose = (node: PixiContainer, animation: OpenAnimation): void => {
    if (node.destroyed || !node.parent) return;

    let alpha = 1;
    let root: PixiContainer = node;

    for (let current: PixiContainer | null = node; current; current = current.parent) {
        if (!current.visible || !current.renderable) return;

        alpha *= current.alpha;
        root = current;
    }

    if (alpha < 0.05) return;

    const bounds = node.getLocalBounds().rectangle;

    if ((bounds.width < 1) || (bounds.height < 1)) return;

    const renderer = GetRenderer();

    if (!renderer) return;

    const topLeft = root.toLocal(node.toGlobal(new Point(bounds.x, bounds.y)));
    const scale = Math.hypot(node.worldTransform.a, node.worldTransform.b) || 1;
    const texture = renderer.generateTexture({ target: node, resolution: renderer.resolution });
    const sprite = new Sprite(texture);
    const width = bounds.width * scale;
    const height = bounds.height * scale;
    const startedAt = performance.now();

    sprite.eventMode = 'none';
    sprite.zIndex = CLOSING_Z_INDEX;
    root.addChild(sprite);

    const step = () => {
        if (sprite.destroyed) return;

        const fraction = (performance.now() - startedAt) / animation.closeMs;
        const frame = closeAnimationFrame(animation, fraction);

        sprite.alpha = alpha * frame.alpha;
        sprite.scale.set(scale * frame.scale);
        sprite.x = topLeft.x + ((width * (1 - frame.scale)) / 2);
        sprite.y = topLeft.y + ((height * (1 - frame.scale)) / 2) + frame.offsetY;
        invalidateFrame();

        if (fraction < 1) {
            requestAnimationFrame(step);

            return;
        }

        sprite.destroy();
        texture.destroy(true);
        invalidateFrame();
    };

    step();
};

export interface OpenAnimationOptions {
    /** Where the container sits when it is not animating - its `x`/`y` props - read on every frame, so a drag during the pop-in is followed. */
    base?: () => { x: number; y: number };
    /** A change starts the pop-in again (a room menu that moves to another object). */
    restartKey?: unknown;
}

/**
 * Not Flash's: pops a window-like container in once it is `ready` (shown), and out as it is taken away (`closeMs`), as the theme's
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
    const shownRef = useLatest(ready);

    // Declared first, so its cleanup - the close - runs before what moves the window back for React to take out.
    useLayoutEffect(() => {
        if (!animation?.closeMs || nested || !node) return;

        return () => {
            if (shownRef.current) playClose(node, animation);
        };
    }, [ animation, nested, node, shownRef ]);

    useLayoutEffect(() => {
        if (!animation?.openMs || nested || !ready || !node || node.destroyed) return;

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
