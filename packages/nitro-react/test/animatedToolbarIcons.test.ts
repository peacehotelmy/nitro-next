import assert from 'node:assert/strict';
import { test } from 'node:test';

import { animatedToolbarIconFrame, parseAnimatedToolbarIcons } from '../src/views/toolbar/animatedToolbarIcons';

// The case: a hotel coming from a CSS client wanted its toolbar icons to play their strips on hover,
// as its `.animated-icon:hover { animation: shop-fall 1.5s steps(24) forwards }` did.
const shop = { url: 'https://cdn.example/catalog.png', width: 37, height: 37, from: 0, to: 24, durationMs: 1500, hold: true };
const rooms = { url: '/toolbar/rooms.png', width: 44, height: 30, from: 1, to: 21, durationMs: 1500, loop: true };

void test('toolbar.icons.animated: read by region, defaults filled, bad entries left out', () => {
    const icons = parseAnimatedToolbarIcons(JSON.stringify({ CATALOGUE: shop, NAVIGATOR: rooms, HOME: { url: 'javascript:x', width: 1, height: 1, to: 2, durationMs: 1 }, INVENTORY: { ...shop, to: 0 } }));

    assert.deepEqual(Object.keys(icons), [ 'CATALOGUE', 'NAVIGATOR' ]);
    assert.deepEqual(icons.CATALOGUE, { ...shop, loop: false, rest: 0, hoverBrightness: 1, hoverGlow: undefined, hoverGlowAlpha: 0.7, shine: false });
    assert.deepEqual(parseAnimatedToolbarIcons('nope'), {});
});

void test('frames step as CSS steps(): forwards holds the last, infinite wraps, none goes back to rest', () => {
    const icons = parseAnimatedToolbarIcons({ CATALOGUE: shop, NAVIGATOR: rooms, CAMERA: { ...shop, hold: false } });

    assert.equal(animatedToolbarIconFrame(icons.CATALOGUE, undefined), 0);
    assert.equal(animatedToolbarIconFrame(icons.CATALOGUE, 0), 0);
    assert.equal(animatedToolbarIconFrame(icons.CATALOGUE, 750), 12);
    assert.equal(animatedToolbarIconFrame(icons.CATALOGUE, 1499), 23);
    assert.equal(animatedToolbarIconFrame(icons.CATALOGUE, 5000), 24);
    assert.equal(animatedToolbarIconFrame(icons.CAMERA, 5000), 0);
    assert.equal(animatedToolbarIconFrame(icons.NAVIGATOR, 0), 1);
    assert.equal(animatedToolbarIconFrame(icons.NAVIGATOR, 1500 + 75), 2);
});
