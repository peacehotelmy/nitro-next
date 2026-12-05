import assert from 'node:assert/strict';
import { test } from 'node:test';

import { completeEmojiShortcode, emojiSuggestionsFor, shortcodesToEmoji } from '../src/utils/emoji/emojiShortcodes';

// The case: a hotel wanted `:bed:` in chat to show the bed emoji, and `:be` to offer it, as its CSS client did.
void test('shortcodes become emoji; unknown ones and times stay as typed', () => {
    assert.equal(shortcodesToEmoji('night :bed: :BED:'), 'night 🛏️ 🛏️');
    assert.equal(shortcodesToEmoji('meet at 10:30:00 :notanemoji:'), 'meet at 10:30:00 :notanemoji:');
});

void test('the exact name first, at most eight', () => {
    const found = emojiSuggestionsFor('bed');

    assert.equal(found[0].name, 'bed');
    assert.ok(found.length <= 8);
    assert.deepEqual(emojiSuggestionsFor(''), []);
});

void test('the word at the caret is completed to its shortcode and a space', () => {
    const completion = completeEmojiShortcode('good :be', 8);

    assert.ok(completion);
    const bed = completion.suggestions.find(x => x.label.endsWith(':bed:'));

    assert.equal(bed?.replacement, 'good :bed: ');
    assert.equal(bed?.replacementCursor, 11);
    assert.equal(completeEmojiShortcode('good :b'), null);
    assert.equal(completeEmojiShortcode('good :bed:'), null);
    assert.equal(completeEmojiShortcode('good bed'), null);
});
