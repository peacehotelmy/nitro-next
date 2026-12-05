import assert from 'node:assert/strict';
import { test } from 'node:test';

import { closeAnimationFrame, openAnimationFrame, parseOpenAnimation } from '../src/utils/openAnimation';

// The case: a hotel coming from a CSS client wanted its windows to pop in (CSS `containerPopIn`:
// faded, 95% and 5 px low, 0.5 s), where Flash puts a window up whole at once.
void test('windows.animation: read as an object or JSON text, defaults for what it leaves out', () => {
    assert.deepEqual(parseOpenAnimation({ openMs: 500, openScale: 0.9, openOffsetY: -10, closeMs: 200 }), { openMs: 500, openScale: 0.9, openOffsetY: -10, closeMs: 200 });
    assert.deepEqual(parseOpenAnimation('{"openMs":300}'), { openMs: 300, openScale: 0.95, openOffsetY: 5, closeMs: 0 });
    // A close alone, windows opening at once.
    assert.deepEqual(parseOpenAnimation({ closeMs: 200 }), { openMs: 0, openScale: 0.95, openOffsetY: 5, closeMs: 200 });
    assert.deepEqual(parseOpenAnimation({ openMs: 500, openScale: 2, openOffsetY: 'x', closeMs: -1 }), { openMs: 500, openScale: 0.95, openOffsetY: 5, closeMs: 0 });
});

void test('no animation without a time in range, or with a value that is not an object', () => {
    assert.equal(parseOpenAnimation(undefined), undefined);
    assert.equal(parseOpenAnimation({ openScale: 0.5 }), undefined);
    assert.equal(parseOpenAnimation({ openMs: 0 }), undefined);
    assert.equal(parseOpenAnimation({ openMs: 5000 }), undefined);
    assert.equal(parseOpenAnimation('not json'), undefined);
    assert.equal(parseOpenAnimation([ 1 ]), undefined);
});

void test('frames run from faded, small and low to exactly in place, eased out', () => {
    const animation = { openMs: 500, openScale: 0.95, openOffsetY: 5, closeMs: 200 };

    assert.deepEqual(openAnimationFrame(animation, 0), { alpha: 0, scale: 0.95, offsetY: 5 });
    assert.deepEqual(openAnimationFrame(animation, 1), { alpha: 1, scale: 1, offsetY: 0 });
    assert.deepEqual(openAnimationFrame(animation, 3), { alpha: 1, scale: 1, offsetY: 0 });

    const half = openAnimationFrame(animation, 0.5);

    // 1 - 0.5^5: most of the way there by half time.
    assert.equal(half.alpha, 1 - Math.pow(0.5, 5));
    assert.ok(half.scale > 0.99);
});

void test('the close runs the pop-in backwards: whole and in place to gone, small and low', () => {
    const animation = { openMs: 500, openScale: 0.95, openOffsetY: 5, closeMs: 200 };

    assert.deepEqual(closeAnimationFrame(animation, 0), { alpha: 1, scale: 1, offsetY: 0 });
    assert.deepEqual(closeAnimationFrame(animation, 1), { alpha: 0, scale: 0.95, offsetY: 5 });
});
