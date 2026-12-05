/**
 * Not Flash's: `windows.animation`, how windows, popups and room menus come up. Flash adds a window
 * to its desktop as it is built, at once; a theme may have it pop in instead: faded in, grown from
 * a little smaller about its middle and risen into place. The object, or the object as JSON text;
 * with none set every window opens as Flash's do.
 *
 * | Key | What |
 * | --- | --- |
 * | `openMs` | How long the pop-in takes, 1-3000 ms (none: no pop-in) |
 * | `openScale` | The size it grows from, 0-1 (default 0.95) |
 * | `openOffsetY` | How far below its place it rises from, -500-500 px (default 5) |
 * | `closeMs` | How long it takes to go, 1-3000 ms (none: gone at once): fading out, shrinking back to `openScale` and sinking by `openOffsetY`, drawn from a picture of it taken as it closes |
 *
 * It eases out (`1 - (1 - t)^5`, near CSS `cubic-bezier(0.22, 1, 0.36, 1)`). A value of the wrong
 * type is ignored. Kept free of runtime imports, so a test can run it under Node.
 */
export const OPEN_ANIMATION_KEY = 'windows.animation';

export interface OpenAnimation {
    /** 0: no pop-in. */
    openMs: number;
    openScale: number;
    openOffsetY: number;
    /** 0: no close. */
    closeMs: number;
}

export interface OpenAnimationFrame {
    alpha: number;
    scale: number;
    offsetY: number;
}

const DEFAULT_SCALE = 0.95;
const DEFAULT_OFFSET_Y = 5;

const record = (value: unknown): Record<string, unknown> | undefined => {
    let parsed = value;

    if (typeof parsed === 'string') {
        try {
            parsed = JSON.parse(parsed) as unknown;
        } catch {
            return undefined;
        }
    }

    return (parsed && (typeof parsed === 'object') && !Array.isArray(parsed)) ? parsed as Record<string, unknown> : undefined;
};

const within = (value: unknown, min: number, max: number): number | undefined => ((typeof value === 'number') && Number.isFinite(value) && (value >= min) && (value <= max)) ? value : undefined;

/** The configuration value as an animation; `undefined` when it gives none (Flash's: windows just appear). */
export const parseOpenAnimation = (value: unknown): OpenAnimation | undefined => {
    const animation = record(value);
    const openMs = within(animation?.openMs, 1, 3000) ?? 0;
    const closeMs = within(animation?.closeMs, 1, 3000) ?? 0;

    if (!animation || (!openMs && !closeMs)) return undefined;

    return {
        openMs,
        openScale: within(animation.openScale, 0, 1) ?? DEFAULT_SCALE,
        openOffsetY: within(animation.openOffsetY, -500, 500) ?? DEFAULT_OFFSET_Y,
        closeMs,
    };
};

/** Where the pop-in is a fraction (0-1) of its time through: eased out, ending at alpha 1, scale 1 and no offset. */
export const openAnimationFrame = (animation: OpenAnimation, fraction: number): OpenAnimationFrame => {
    const progress = 1 - Math.pow(1 - Math.min(1, Math.max(0, fraction)), 5);

    return {
        alpha: progress,
        scale: animation.openScale + ((1 - animation.openScale) * progress),
        offsetY: animation.openOffsetY * (1 - progress),
    };
};

/** Where the close is a fraction (0-1) of its time through: the pop-in run backwards, from whole and in place to gone. */
export const closeAnimationFrame = (animation: OpenAnimation, fraction: number): OpenAnimationFrame => {
    const progress = 1 - Math.pow(1 - Math.min(1, Math.max(0, fraction)), 3);

    return {
        alpha: 1 - progress,
        scale: 1 - ((1 - animation.openScale) * progress),
        offsetY: animation.openOffsetY * progress,
    };
};
