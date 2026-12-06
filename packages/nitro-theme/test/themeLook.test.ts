import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dynamicStyleEffect, resolveDynamicStyleRule } from '../src/utils/dynamicStyles';
import { layerDynamicStyleOverrides, parseThemeStyles, themeHoverOf, themeHoverOverrides, themeStyleOf, themeSwitchOf } from '../src/utils/themeLook';

void test('a theme\'s hover settings become lifted_hover\'s hovered icon rule', () => {
    const styles = parseThemeStyles(JSON.stringify({ 'peace-v8:hover.brightness': 1.5, 'peace-v8:hover.glow': 0xb358c2ee, 'peace-v8:hover.glowBlur': 2.5, 'peace-v8:hover.glowOffset': { x: 2, y: 2 } }));
    const hover = themeHoverOf(styles);

    assert.deepEqual(hover, { brightness: 1.5, glow: 0xb358c2ee, glowBlur: 2.5, glowOffset: { x: 2, y: 2 } });

    const effect = dynamicStyleEffect(resolveDynamicStyleRule('lifted_hover', 'icon', 'hovering', themeHoverOverrides(hover)));

    assert.equal(effect.amplify, 0.5);
    assert.deepEqual(effect.etching, { color: '#58c2ee', alpha: 0xb3 / 255, x: 2, y: 2, blur: 2.5 });
});

void test('a chain without hover settings (Habbo\'s own) keeps Habbo\'s hover', () => {
    const styles = parseThemeStyles({ 'habbo:catalog.color': 0xff169ccc });

    assert.equal(themeHoverOf(styles), undefined);
    assert.deepEqual(themeHoverOverrides(undefined), {});
    assert.deepEqual(resolveDynamicStyleRule('lifted_hover', 'icon', 'hovering', themeHoverOverrides(undefined)), resolveDynamicStyleRule('lifted_hover', 'icon', 'hovering'));
    assert.equal(themeSwitchOf(styles, 'toolbar.animatedIcons'), false);
});

void test('style values by name, switches, and the hotel\'s overrides over the theme\'s', () => {
    const styles = parseThemeStyles({ 'a:toolbar.animatedIcons': 1, 'b:hover.glow': '#58c2ee', 'b:hover.glowOffset': '3,4' });

    assert.equal(themeSwitchOf(styles, 'toolbar.animatedIcons'), true);
    assert.equal(themeStyleOf(styles, 'nope'), undefined);
    assert.deepEqual(themeHoverOf(styles), { brightness: 1, glow: 0xff58c2ee, glowBlur: 2.5, glowOffset: { x: 3, y: 4 } });

    const layered = layerDynamicStyleOverrides(themeHoverOverrides(themeHoverOf(styles)), { lifted_hover: { children: { icon: { hovering: { etchingBlur: 0 } } } } });

    assert.deepEqual(layered.lifted_hover?.children?.icon?.hovering, { etchingColor: 0xff58c2ee, etchingPoint: [ 3, 4 ], etchingBlur: 0 });
});
