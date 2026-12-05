/**
 * Not Flash's: emoji by shortcode, as the hotel's CSS client had them (`emoji-toolkit`, whose
 * list `emojiShortcodes.json` is taken from, in its order, alternates included). A line carries
 * the shortcode (`:bed:`) - plain text any server and client takes - and a chat bubble draws the
 * emoji in its place; `:be` being typed offers the emoji whose names start so.
 */
import { IChatCommandCompletion, IChatCommandSuggestion } from '../chatCommandCompletion';
import data from './emojiShortcodes.json';

const entries = data as [ string, string ][];
const byShortcode = new Map(entries.map(([ name, native ]) => [ name.toLowerCase(), native ]));

/** The emoji suggested at once (the CSS client showed 8). */
export const MAX_EMOJI_SUGGESTIONS = 8;
/** Between an emoji and its shortcode in a suggestion. */
const LABEL_GAP = '  ';

/** The emoji a shortcode name (no colons) stands for. */
export const emojiForShortcode = (name: string): string | undefined => byShortcode.get(name.toLowerCase());

/** Every known `:name:` in `text` as its emoji; an unknown one stays as typed. */
export const shortcodesToEmoji = (text: string): string => (text.includes(':')
    ? text.replace(/:([a-z0-9_+-]+):/gi, (whole, name: string) => byShortcode.get(name.toLowerCase()) ?? whole)
    : text);

/** A skin tone's variant of an emoji: still taken when typed out, not offered. */
const SKIN_TONE = /_tone\d$|_skin_tone$/;

/**
 * The emoji whose names start with `query`, one row each (the first name it goes by), skin tones
 * left out: the one named exactly first, then the shorter names before the longer.
 */
export const emojiSuggestionsFor = (query: string, limit: number = MAX_EMOJI_SUGGESTIONS): { name: string; native: string }[] => {
    const typed = query.toLowerCase().replace(/^:/, '').replace(/:$/, '');

    if (!typed.length) return [];

    const seen = new Set<string>();
    const found: { name: string; native: string; order: number }[] = [];

    entries.forEach(([ name, native ], order) => {
        const lower = name.toLowerCase();

        if (!lower.startsWith(typed) || seen.has(native) || ((lower !== typed) && SKIN_TONE.test(lower))) return;

        seen.add(native);
        found.push({ name, native, order });
    });

    return found
        .sort((a, b) => (Number(b.name.toLowerCase() === typed) - Number(a.name.toLowerCase() === typed)) || (a.name.length - b.name.length) || (a.order - b.order))
        .slice(0, limit)
        .map(({ name, native }) => ({ name, native }));
};

/**
 * The emoji offered for the word at the caret - a colon and at least two letters, not yet closed
 * (the CSS client's `findEmojiTokenAtCursor`) - each taken as its shortcode and a space; `null`
 * when the caret is in no such word.
 */
export const completeEmojiShortcode = (text: string, cursor: number = text.length): IChatCommandCompletion | null => {
    const caret = Math.max(0, Math.min(cursor, text.length));
    let start = caret;
    let end = caret;

    while ((start > 0) && !/\s/.test(text[start - 1])) start--;
    while ((end < text.length) && !/\s/.test(text[end])) end++;

    const word = text.slice(start, end);

    if (!word.startsWith(':') || (word.length < 3) || word.endsWith(':') || !/^:[a-z0-9_+-]+$/i.test(word)) return null;

    const query = word.slice(1);
    const before = text.slice(0, start);
    const after = text.slice(end);
    const space = after.startsWith(' ') ? '' : ' ';

    const suggestions = emojiSuggestionsFor(query).map(({ name, native }): IChatCommandSuggestion => {
        const label = `${native}${LABEL_GAP}:${name}:`;
        const boldStart = native.length + LABEL_GAP.length;

        return {
            label,
            boldStart,
            boldEnd: boldStart + 1 + query.length,
            detail: '',
            replacement: `${before}:${name}:${space}${after}`,
            replacementCursor: before.length + name.length + 2 + space.length,
        };
    });

    return suggestions.length ? { suggestions, request: null } : null;
};
