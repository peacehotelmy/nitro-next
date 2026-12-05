import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseHeaderOverrides } from '../src/utils/headerOverrides';

// The case: a theme's header bar drawn from the frame's top edge left Habbo's close button 3 px low in it.
void test('header.overrides: by header style, as an object or JSON text, only what it reads', () => {
    assert.deepEqual(parseHeaderOverrides({ 3: { controlsTop: 1, captionTop: 2, closeAt: { right: 6, top: 1 }, other: true } }), { 3: { controlsTop: 1, captionTop: 2, closeAt: { right: 6, top: 1 } } });
    assert.deepEqual(parseHeaderOverrides('{"3":{"controlsTop":-1}}'), { 3: { controlsTop: -1 } });
});

void test('values of the wrong type, out of range or not an object set nothing', () => {
    assert.deepEqual(parseHeaderOverrides({ 3: { controlsTop: '1', captionTop: 900, closeAt: { right: 1 } } }), {});
    assert.deepEqual(parseHeaderOverrides('nope'), {});
    assert.deepEqual(parseHeaderOverrides(undefined), {});
    assert.deepEqual(parseHeaderOverrides([ 1 ]), {});
});
