/**
 * Not Flash's: a theme's simple look settings - style properties in its `theme.json` (turbo-cloud
 * `docs/plugin-data.md`) that the client reads by name, so a theme restyles something with one
 * value instead of an override of Habbo's own pieces. They reach the client in `templates.styles`
 * (`{ "<plugin key>:<name>": value }`), there only while the theme is in the player's chain: a
 * theme without them (Habbo's own) draws as Habbo does.
 *
 * | Property | Type | Does |
 * | --- | --- | --- |
 * | `hover.brightness` | number | a hovered toolbar icon's brightness (1.5: half again) |
 * | `hover.glow` | color (`#aarrggbb`) | the glow under a hovered toolbar icon |
 * | `hover.glowBlur` | number | how soft that glow is (0: a hard copy) |
 * | `hover.glowOffset` | position (`x,y`) | where the glow sits under the icon |
 * | `toolbar.animatedIcons` | number (0, 1) | the toolbar plays `toolbar.icons.animated`'s strips |
 * | `chat.history.window` | number (0, 1) | the chat history as a window, not Habbo's tray |
 */
import { DynamicStyleOverrides, DynamicStyleRule } from './dynamicStyles';

export const THEME_STYLES_KEY = 'templates.styles';

let lastStylesValue: unknown;
let lastStyles: Record<string, unknown> = {};

/** `templates.styles` (the object, or it as JSON text) as an object; the last one's answer kept. */
export const parseThemeStyles = (value: unknown): Record<string, unknown> => {
    if (value === lastStylesValue) return lastStyles;

    let parsed = value;

    if (typeof parsed === 'string') {
        try {
            parsed = JSON.parse(parsed) as unknown;
        } catch {
            parsed = undefined;
        }
    }

    lastStylesValue = value;
    lastStyles = (parsed && (typeof parsed === 'object') && !Array.isArray(parsed)) ? parsed as Record<string, unknown> : {};

    return lastStyles;
};

/** The value of the style property `name` of any theme in the chain (`<key>:<name>`), the last one given winning. */
export const themeStyleOf = (styles: Record<string, unknown>, name: string): unknown => {
    let found: unknown;

    for (const [ key, value ] of Object.entries(styles)) {
        const at = key.lastIndexOf(':');

        if ((at >= 0) && (key.slice(at + 1) === name) && (value !== null) && (value !== undefined)) found = value;
    }

    return found;
};

const numberOf = (value: unknown): number | undefined => {
    const number = (typeof value === 'string') ? Number(value) : value;

    return ((typeof number === 'number') && Number.isFinite(number)) ? number : undefined;
};

/** A `color` property's value (`0xAARRGGBB`, or `#rrggbb` / `#aarrggbb` text) as ARGB; `#rrggbb` is opaque. */
const colorOf = (value: unknown): number | undefined => {
    if ((typeof value === 'number') && Number.isFinite(value)) return value >>> 0;

    if (typeof value === 'string') {
        if (/^#[0-9a-f]{8}$/i.test(value)) return Number.parseInt(value.slice(1), 16) >>> 0;
        if (/^#[0-9a-f]{6}$/i.test(value)) return (0xff000000 | Number.parseInt(value.slice(1), 16)) >>> 0;
    }

    return undefined;
};

/** A `position` property's value (`{ x, y }`, or `x,y` text). */
const pointOf = (value: unknown): { x: number; y: number } | undefined => {
    if (value && (typeof value === 'object')) {
        const x = numberOf((value as Record<string, unknown>).x);
        const y = numberOf((value as Record<string, unknown>).y);

        return ((x !== undefined) && (y !== undefined)) ? { x, y } : undefined;
    }

    if (typeof value === 'string') {
        const [ x, y ] = value.split(',').map(part => Number(part.trim()));

        return (Number.isFinite(x) && Number.isFinite(y)) ? { x, y } : undefined;
    }

    return undefined;
};

export interface ThemeHover {
    /** 1 is unchanged. */
    brightness: number;
    /** ARGB; undefined for no glow. */
    glow?: number;
    glowBlur: number;
    glowOffset: { x: number; y: number };
}

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

let lastHoverStyles: Record<string, unknown> | undefined;
let lastHover: ThemeHover | undefined;

/** The theme's hover settings, or undefined when it gives none (Habbo's own hover then). */
export const themeHoverOf = (styles: Record<string, unknown>): ThemeHover | undefined => {
    if (styles === lastHoverStyles) return lastHover;

    const brightness = numberOf(themeStyleOf(styles, 'hover.brightness'));
    const glow = colorOf(themeStyleOf(styles, 'hover.glow'));
    const hover: ThemeHover | undefined = ((brightness === undefined) && (glow === undefined))
        ? undefined
        : {
                brightness: clamp(brightness ?? 1, 0, 5),
                ...(((glow !== undefined) && ((glow >>> 24) > 0)) && { glow }),
                glowBlur: clamp(numberOf(themeStyleOf(styles, 'hover.glowBlur')) ?? 2.5, 0, 20),
                glowOffset: pointOf(themeStyleOf(styles, 'hover.glowOffset')) ?? { x: 2, y: 2 },
            };

    lastHoverStyles = styles;
    lastHover = hover;

    return hover;
};

/** The theme's hover as Habbo's `lifted_hover` icon's hovered rule (every toolbar and friend bar icon). */
export const themeHoverOverrides = (hover: ThemeHover | undefined): DynamicStyleOverrides => {
    if (!hover) return {};

    const rule: DynamicStyleRule = {
        ...((hover.brightness !== 1) && { colorTransform: [ hover.brightness, hover.brightness, hover.brightness, 1, 0, 0, 0, 0 ] as const }),
        ...((hover.glow !== undefined) && { etchingColor: hover.glow, etchingPoint: [ hover.glowOffset.x, hover.glowOffset.y ] as const, etchingBlur: hover.glowBlur }),
    };

    return Object.keys(rule).length ? { lifted_hover: { children: { icon: { hovering: rule } } } } : {};
};

/** Two sets of overrides, `over`'s rules field by field over `under`'s. */
export const layerDynamicStyleOverrides = (under: DynamicStyleOverrides, over: DynamicStyleOverrides): DynamicStyleOverrides => {
    if (!Object.keys(under).length) return over;
    if (!Object.keys(over).length) return under;

    const merged: DynamicStyleOverrides = { ...under };

    for (const [ name, entry ] of Object.entries(over) as [ keyof DynamicStyleOverrides, NonNullable<DynamicStyleOverrides[keyof DynamicStyleOverrides]> ][]) {
        const base = merged[name] ?? {};
        const host = { ...base.host };

        for (const [ state, rule ] of Object.entries(entry.host ?? {})) host[state as keyof typeof host] = { ...host[state as keyof typeof host], ...rule };

        const children = { ...base.children };

        for (const [ role, rules ] of Object.entries(entry.children ?? {})) {
            const own = { ...children[role as keyof typeof children] };

            for (const [ state, rule ] of Object.entries(rules ?? {})) own[state as keyof typeof own] = { ...own[state as keyof typeof own], ...rule };

            children[role as keyof typeof children] = own;
        }

        merged[name] = { ...(Object.keys(host).length && { host }), ...(Object.keys(children).length && { children }) };
    }

    return merged;
};

/** A number property as a switch: on when it is 1 (or true). */
export const themeSwitchOf = (styles: Record<string, unknown>, name: string): boolean => {
    const value = themeStyleOf(styles, name);

    return (value === true) || (numberOf(value) === 1);
};
