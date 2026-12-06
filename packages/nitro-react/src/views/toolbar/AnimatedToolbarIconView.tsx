/**
 * Not Flash's: a toolbar icon drawn from a theme's strip (`toolbar.icons.animated`), its frames
 * played while `hovered` and set back as the pointer leaves - in place of the layout's bitmap.
 * Hovered it may also brighten and glow, and a light streak may sweep across it, as the hotel's
 * CSS client's icons did (`brightness(1.5) drop-shadow(...)`, `icon-shine-sweep`).
 */
import { ColorMatrixFilter, Filter, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import { DropShadowFilter } from 'pixi-filters';
import { useEffect, useMemo, useState } from 'react';

import { BoxLayout, ThemeHover, ThemeImage, useTextureFromUrl, useThemeHover } from '#base/theme';

import { AnimatedToolbarIcon, animatedToolbarIconFrame } from './animatedToolbarIcons';

/** `icon-shine-sweep 1.6s linear infinite`. */
const SHINE_MS = 1600;
/** The streak's half width, as a share of the icon's width, and its brightest white. */
const SHINE_HALF_WIDTH = 0.25;
const SHINE_ALPHA = 0.45;
/** How far the 115deg streak leans across the icon's height. */
const SHINE_LEAN = Math.tan((25 * Math.PI) / 180);
const SHINE_STEPS = 8;

/**
 * The hover's filters: the colours brightened, then the glow under them - the theme's hover
 * settings (`hover.brightness`, `hover.glow`: every toolbar icon's) where it gives them, else the icon's own.
 */
const hoverFiltersOf = (icon: AnimatedToolbarIcon, theme: ThemeHover | undefined) => {
    const filters: Filter[] = [];
    const brightness = theme ? theme.brightness : icon.hoverBrightness;

    if (brightness !== 1) {
        const filter = new ColorMatrixFilter();

        filter.brightness(brightness, false);
        filters.push(filter);
    }

    if (theme) {
        if (theme.glow !== undefined) filters.push(new DropShadowFilter({ offset: theme.glowOffset, blur: theme.glowBlur, quality: 4, color: theme.glow & 0xffffff, alpha: (theme.glow >>> 24) / 255 }));
    } else if (icon.hoverGlow) {
        filters.push(new DropShadowFilter({ offset: { x: 2, y: 2 }, blur: 2.5, quality: 4, color: Number.parseInt(icon.hoverGlow.slice(1), 16), alpha: icon.hoverGlowAlpha }));
    }

    return filters;
};

/** The streak at `progress` (0 to 1 of a sweep): bands of white fading out from its middle, leaning as CSS's 115deg. */
const drawShine = (graphics: Graphics, width: number, height: number, progress: number) => {
    graphics.clear();

    // `background-position` 150% to -50% of a 250% wide gradient: the middle runs from past the right edge to past the left.
    const centre = width * (1.75 - (2 * progress)) - (width * 0.5);
    const half = width * SHINE_HALF_WIDTH;
    const lean = height * SHINE_LEAN;

    for (let step = 0; step < SHINE_STEPS; step++) {
        const outer = half * (1 - (step / SHINE_STEPS));
        const alpha = (SHINE_ALPHA / SHINE_STEPS) * 1.6;

        graphics
            .poly([ centre - outer + lean, 0, centre + outer + lean, 0, centre + outer, height, centre - outer, height ])
            .fill({ color: 0xffffff, alpha });
    }
};

const Shine = ({ icon, frame }: { icon: AnimatedToolbarIcon; frame: number }) => {
    const strip = useTextureFromUrl(icon.url);
    const [ progress, setProgress ] = useState(0);
    // The icon's own shape: the streak shows only where the icon is.
    const [ maskSprite, setMaskSprite ] = useState<Sprite | null>(null);
    const frameTexture = useMemo(() => (strip
        ? new Texture({ source: strip.source, frame: new Rectangle(strip.frame.x + (frame * icon.width), strip.frame.y, icon.width, icon.height) })
        : undefined), [ strip, frame, icon.width, icon.height ]);

    useEffect(() => {
        const startedAt = performance.now();
        let handle = 0;

        const step = () => {
            setProgress(((performance.now() - startedAt) % SHINE_MS) / SHINE_MS);
            handle = requestAnimationFrame(step);
        };

        handle = requestAnimationFrame(step);

        return () => cancelAnimationFrame(handle);
    }, []);

    useEffect(() => () => frameTexture?.destroy(), [ frameTexture ]);

    if (!frameTexture) return null;

    return (
        <pixiContainer
            eventMode="none"
            layout={false}
        >
            <pixiSprite
                ref={setMaskSprite}
                texture={frameTexture}
                layout={false}
            />
            <pixiGraphics
                layout={false}
                mask={maskSprite}
                draw={graphics => drawShine(graphics, icon.width, icon.height, progress)}
            />
        </pixiContainer>
    );
};

export const AnimatedToolbarIconView = ({ icon, hovered, layout }: { icon: AnimatedToolbarIcon; hovered: boolean; layout?: BoxLayout }) => {
    // How far into the hover, set from animation frames only; 0 again as the pointer leaves.
    const [ elapsed, setElapsed ] = useState(0);
    const themeHover = useThemeHover();
    const hoverFilters = useMemo(() => hoverFiltersOf(icon, themeHover), [ icon, themeHover ]);

    useEffect(() => {
        if (!hovered) return;

        const startedAt = performance.now();
        let handle = 0;

        const step = () => {
            const ms = performance.now() - startedAt;

            setElapsed(ms);

            // A run that ends on a held or resting frame stops asking for frames.
            if (icon.loop || (ms < icon.durationMs)) handle = requestAnimationFrame(step);
        };

        handle = requestAnimationFrame(step);

        return () => {
            cancelAnimationFrame(handle);
            setElapsed(0);
        };
    }, [ icon, hovered ]);

    useEffect(() => () => hoverFilters.forEach(filter => filter.destroy()), [ hoverFilters ]);

    const frame = animatedToolbarIconFrame(icon, hovered ? elapsed : undefined);

    return (
        <pixiContainer
            layout={{ width: icon.width, height: icon.height, ...layout }}
            filters={hovered ? hoverFilters : []}
        >
            <ThemeImage
                src={icon.url}
                frame={{ x: frame * icon.width, y: 0, width: icon.width, height: icon.height }}
            />
            {hovered && icon.shine && (
                <Shine
                    icon={icon}
                    frame={frame}
                />
            )}
        </pixiContainer>
    );
};
