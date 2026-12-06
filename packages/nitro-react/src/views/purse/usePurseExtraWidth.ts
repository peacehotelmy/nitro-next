import { useConfigValue } from '#base/context/system';
import { parseThemeStyles, THEME_STYLES_KEY, themeStyleOf } from '#base/theme';

/**
 * Not Flash's: how much wider a theme draws the purse's counts column (its style property
 * `purse.countsExtraWidth`, pixels), so a big balance stays inside the purse - the purse grows to the
 * left by as much, its right edge where Habbo's is. 0 (Habbo's own theme) draws Habbo's purse.
 */
export const PURSE_EXTRA_WIDTH_STYLE = 'purse.countsExtraWidth';

export const usePurseExtraWidth = (): number => {
    const value = Number(themeStyleOf(parseThemeStyles(useConfigValue<unknown>(THEME_STYLES_KEY)), PURSE_EXTRA_WIDTH_STYLE) ?? 0);

    return Number.isFinite(value) ? Math.max(0, Math.min(200, Math.round(value))) : 0;
};
