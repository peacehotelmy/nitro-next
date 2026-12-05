import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dynamicStyleEffect, parseDynamicStyleOverrides, resolveDynamicStyleRule } from '../src/utils/dynamicStyles';

// The case: a hotel wanted every toolbar icon to brighten and glow blue on hover, as its CSS client's
// `brightness(1.5) drop-shadow(2px 2px 5px rgba(88, 194, 238, .7))` did.
void test('dynamic.styles.overrides: a state\'s rule over the style\'s own, glow blurred', () => {
    const overrides = parseDynamicStyleOverrides(JSON.stringify({ lifted_hover: { children: { icon: { hovering: { colorTransform: [ 1.5, 1.5, 1.5, 1, 0, 0, 0, 0 ], etchingColor: '#b358c2ee', etchingPoint: [ 2, 2 ], etchingBlur: 2 } } } } }));
    const effect = dynamicStyleEffect(resolveDynamicStyleRule('lifted_hover', 'icon', 'hovering', overrides));

    assert.equal(effect.amplify, 0.5);
    assert.deepEqual(effect.etching, { color: '#58c2ee', alpha: 0xb3 / 255, x: 2, y: 2, blur: 2 });
    // Other states keep Habbo's.
    assert.deepEqual(resolveDynamicStyleRule('lifted_hover', 'icon', 'default', overrides), { etchingColor: 0x48000000, etchingPoint: [ 1, 1 ] });
    assert.deepEqual(parseDynamicStyleOverrides('nope'), {});
});
