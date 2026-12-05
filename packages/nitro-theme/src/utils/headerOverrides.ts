/**
 * Not Flash's: `header.overrides`, where a theme places a header style's title and buttons when its
 * own art puts the bar elsewhere than Habbo's does (a bar drawn from the frame's top edge rather than
 * under Habbo's 2 px rim leaves the close button low in it).
 * `{ "<header style>": { "controlsTop": 1, "captionTop": 3, "closeAt": { "right": 6, "top": 1 } } }`,
 * the object or the object as JSON text; each key over the window layout's own (`HeaderVariant`):
 * `controlsTop` the `_CONTROLS` list's `y` (the close and help buttons), `captionTop` the title's,
 * `closeAt` the close button pinned from the header's top right. A value of the wrong type is ignored.
 * Kept free of runtime imports, so a test can run it under Node.
 */
export const HEADER_OVERRIDES_KEY = 'header.overrides';

export interface HeaderOverride {
    controlsTop?: number;
    captionTop?: number;
    closeAt?: { right: number; top: number };
}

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

const offset = (value: unknown): value is number => (typeof value === 'number') && Number.isFinite(value) && (Math.abs(value) <= 200);

/** One header style's entry, keeping only what it reads; `undefined` when it sets nothing. */
const readOverride = (value: unknown): HeaderOverride | undefined => {
    const entry = record(value);

    if (!entry) return undefined;

    const read: HeaderOverride = {};
    const closeAt = record(entry.closeAt);

    if (offset(entry.controlsTop)) read.controlsTop = entry.controlsTop;
    if (offset(entry.captionTop)) read.captionTop = entry.captionTop;
    if (closeAt && offset(closeAt.right) && offset(closeAt.top)) read.closeAt = { right: closeAt.right, top: closeAt.top };

    return Object.keys(read).length ? read : undefined;
};

/** `header.overrides` as a map by header style; empty for no value or one that is not an object. */
export const parseHeaderOverrides = (value: unknown): Record<string, HeaderOverride> => {
    const entries = Object.entries(record(value) ?? {})
        .map(([ style, entry ]) => [ style, readOverride(entry) ] as const)
        .filter((entry): entry is readonly [ string, HeaderOverride ] => !!entry[1]);

    return Object.fromEntries(entries);
};
