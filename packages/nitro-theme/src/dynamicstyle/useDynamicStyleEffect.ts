import { useContext, useMemo } from 'react';

import { InteractionState } from '../hooks/useInteractionState';
import { useThemeConfigValue } from '../host';
import { DYNAMIC_STYLE_OVERRIDES_KEY, DYNAMIC_STYLES, DynamicStyleEffect, dynamicStyleEffect, DynamicStyleName, DynamicStyleOverrides, DynamicStyleRole, parseDynamicStyleOverrides, resolveDynamicStyleRule } from '../utils/dynamicStyles';
import { layerDynamicStyleOverrides, parseThemeStyles, THEME_STYLES_KEY, ThemeHover, themeHoverOf, themeHoverOverrides } from '../utils/themeLook';
import { DynamicStyleContext } from './DynamicStyleContext';

/** The theme's hover settings (`themeLook.ts`), or undefined when its chain gives none. */
export const useThemeHover = (): ThemeHover | undefined => themeHoverOf(parseThemeStyles(useThemeConfigValue<unknown>(THEME_STYLES_KEY)));

/** The theme's hover as overrides, the hotel's `dynamic.styles.overrides` over them. */
const useDynamicStyleOverrides = (): DynamicStyleOverrides => {
    const hover = useThemeHover();
    const hotel = parseDynamicStyleOverrides(useThemeConfigValue<unknown>(DYNAMIC_STYLE_OVERRIDES_KEY));

    return useMemo(() => layerDynamicStyleOverrides(themeHoverOverrides(hover), hotel), [ hover, hotel ]);
};

/** The host's own rule for its current state - `undefined` when the component names no style. */
export const useHostDynamicStyleEffect = (name: DynamicStyleName | undefined, state: InteractionState): DynamicStyleEffect | undefined => {
    const overrides = useDynamicStyleOverrides();

    return useMemo(() => (name ? dynamicStyleEffect(resolveDynamicStyleRule(name, undefined, state, overrides)) : undefined), [ name, state, overrides ]);
};

/**
 * A tagged child's rule for the nearest host's state - `undefined` outside a host, without a
 * role, or when the host's style has no rule for that role: `recursivelyUpdateChildrensDynamicStyles`
 * applies a style only where `getChildStyle` finds one, and leaves every other child as it is.
 */
export const useDynamicStyleEffect = (role: DynamicStyleRole | undefined): DynamicStyleEffect | undefined => {
    const host = useContext(DynamicStyleContext);
    const name = host?.name;
    const state = host?.state ?? 'default';
    const overrides = useDynamicStyleOverrides();

    return useMemo(() => ((name && role && DYNAMIC_STYLES[name].children[role]) ? dynamicStyleEffect(resolveDynamicStyleRule(name, role, state, overrides)) : undefined), [ name, role, state, overrides ]);
};

/**
 * The props an effect puts on a `Box`/sprite: the position nudge (Pixi adds the container's own
 * position on top of the layout's), the alpha and the multiply tint. Only
 * defined fields are included so a container without an effect keeps its defaults.
 */
export const dynamicStyleBoxProps = (effect: DynamicStyleEffect | undefined, alpha?: number): { x?: number; y?: number; alpha?: number; tint?: string } => {
    const props: { x?: number; y?: number; alpha?: number; tint?: string } = {};

    if (effect) {
        props.x = effect.x;
        props.y = effect.y;

        if (effect.tint) props.tint = effect.tint;
    }

    const resolvedAlpha = (alpha === undefined) ? effect?.alpha : (alpha * (effect?.alpha ?? 1));

    if (resolvedAlpha !== undefined) props.alpha = resolvedAlpha;

    return props;
};
