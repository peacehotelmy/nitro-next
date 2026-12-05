/**
 * Not Flash's: `toolbar.icons.animated`, toolbar icons a theme draws from a strip of frames that
 * play while the pointer is over them - a CSS sprite animation (`steps(n)` over `background-position`)
 * as data. By the toolbar region's name (`CATALOGUE`, `INVENTORY`, `NAVIGATOR`, `HOME`, `CAMERA`...):
 *
 * | Key | What |
 * | --- | --- |
 * | `url` | The strip: frames side by side, left to right |
 * | `width`, `height` | One frame's size |
 * | `from`, `to` | The frames the hover runs through: `from` up to before `to` (CSS: from `-from * width` to `-to * width`, `steps(to - from)`) |
 * | `durationMs` | How long one run takes |
 * | `loop` | Run again and again while hovered (CSS `infinite`) |
 * | `hold` | Not looping: stay on frame `to` once run (CSS `forwards`); otherwise back to `rest` |
 * | `rest` | The frame shown when not hovered (default 0) |
 * | `hoverBrightness` | Hovered, its colours times this (CSS `brightness()`; default 1) |
 * | `hoverGlow`, `hoverGlowAlpha` | Hovered, a soft shadow of this colour 2 px down-right (CSS `drop-shadow(2px 2px 5px ...)`) |
 * | `shine` | Hovered, a light streak sweeping across it every 1.6 s, inside its shape |
 *
 * A single picture is a strip of one frame (`to` 1).
 *
 * The object, or the object as JSON text; an entry with a wrong value is left out, and that icon
 * keeps the layout's own bitmap. Kept free of runtime imports, so a test can run it under Node.
 */
export const ANIMATED_TOOLBAR_ICONS_KEY = 'toolbar.icons.animated';

export interface AnimatedToolbarIcon {
    url: string;
    width: number;
    height: number;
    from: number;
    to: number;
    durationMs: number;
    loop: boolean;
    hold: boolean;
    rest: number;
    hoverBrightness: number;
    hoverGlow?: string;
    hoverGlowAlpha: number;
    shine: boolean;
}

const fraction = (value: unknown, min: number, max: number, fallback: number): number | undefined => {
    if (value === undefined) return fallback;

    return ((typeof value === 'number') && Number.isFinite(value) && (value >= min) && (value <= max)) ? value : undefined;
};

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

const whole = (value: unknown, min: number, max: number): number | undefined => ((typeof value === 'number') && Number.isInteger(value) && (value >= min) && (value <= max)) ? value : undefined;

const readIcon = (value: unknown): AnimatedToolbarIcon | undefined => {
    const icon = record(value);

    if (!icon || (typeof icon.url !== 'string') || (!/^(https?:)?\/\//.test(icon.url) && !icon.url.startsWith('/'))) return undefined;

    const width = whole(icon.width, 1, 512);
    const height = whole(icon.height, 1, 512);
    const from = whole(icon.from ?? 0, 0, 1000);
    const to = whole(icon.to, 1, 1000);
    const durationMs = whole(icon.durationMs, 1, 60000);
    const rest = whole(icon.rest ?? 0, 0, 1000);

    const hoverBrightness = fraction(icon.hoverBrightness, 0, 4, 1);
    const hoverGlowAlpha = fraction(icon.hoverGlowAlpha, 0, 1, 0.7);
    const hoverGlow = ((typeof icon.hoverGlow === 'string') && /^#[0-9a-f]{6}$/i.test(icon.hoverGlow)) ? icon.hoverGlow : undefined;

    if ((width === undefined) || (height === undefined) || (from === undefined) || (to === undefined) || (to <= from) || (durationMs === undefined) || (rest === undefined)) return undefined;
    if ((hoverBrightness === undefined) || (hoverGlowAlpha === undefined) || ((icon.hoverGlow !== undefined) && !hoverGlow)) return undefined;

    return { url: icon.url, width, height, from, to, durationMs, loop: icon.loop === true, hold: icon.hold === true, rest, hoverBrightness, hoverGlow, hoverGlowAlpha, shine: icon.shine === true };
};

/** The configuration value by region name, keeping only the entries it can draw. */
export const parseAnimatedToolbarIcons = (value: unknown): Record<string, AnimatedToolbarIcon> => {
    const entries = Object.entries(record(value) ?? {})
        .map(([ name, icon ]) => [ name, readIcon(icon) ] as const)
        .filter((entry): entry is readonly [ string, AnimatedToolbarIcon ] => !!entry[1]);

    return Object.fromEntries(entries);
};

/** The frame to show `elapsedMs` into a hover (`undefined`: not hovered), as CSS `steps()` would. */
export const animatedToolbarIconFrame = (icon: AnimatedToolbarIcon, elapsedMs: number | undefined): number => {
    if (elapsedMs === undefined) return icon.rest;

    const steps = icon.to - icon.from;
    const runs = Math.max(0, elapsedMs) / icon.durationMs;

    if (icon.loop) return icon.from + Math.floor((runs % 1) * steps);
    if (runs >= 1) return icon.hold ? icon.to : icon.rest;

    return icon.from + Math.floor(runs * steps);
};
