/**
 * Not Flash's: a toolbar icon drawn from a theme's strip (`toolbar.icons.animated`), its frames
 * played while `hovered` and set back as the pointer leaves - in place of the layout's bitmap.
 */
import { useEffect, useState } from 'react';

import { BoxLayout, ThemeImage } from '#base/theme';

import { AnimatedToolbarIcon, animatedToolbarIconFrame } from './animatedToolbarIcons';

export const AnimatedToolbarIconView = ({ icon, hovered, layout }: { icon: AnimatedToolbarIcon; hovered: boolean; layout?: BoxLayout }) => {
    // How far into the hover, set from animation frames only; 0 again as the pointer leaves.
    const [ elapsed, setElapsed ] = useState(0);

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

    const frame = animatedToolbarIconFrame(icon, hovered ? elapsed : undefined);

    return (
        <ThemeImage
            src={icon.url}
            frame={{ x: frame * icon.width, y: 0, width: icon.width, height: icon.height }}
            layout={layout}
        />
    );
};
