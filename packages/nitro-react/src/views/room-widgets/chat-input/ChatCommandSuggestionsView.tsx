import { Container as PixiContainer, FederatedPointerEvent, FederatedWheelEvent } from 'pixi.js';
import { useEffect, useRef, useState } from 'react';

import { escapeMarkup, FloatingPopup, Region, Shape, ThemeText } from '#base/theme';
import { IChatCommandSuggestion } from '#base/utils';

/** One row: 13 px text with room round it, as the CSS client's `padding: 8px` rows were, a little tighter. */
const ROW_HEIGHT = 24;
/** Rows shown at once; the rest scroll (the CSS client's list stopped at 180 px). */
const VISIBLE_ROWS = 8;
/** Inside the panel's border, round the rows. */
const PADDING = 5;
/** Clear of the chat bar's own border. */
const GAP_ABOVE_INPUT = 6;
/** The panel: `#262626` in a black border with a faint white line inside it, corners of 6. */
const PANEL_COLOR = '#262626';
const BORDER_COLOR = '#000000';
/** `rgba(255, 255, 255, .13)` over the panel. */
const INNER_LINE_COLOR = '#424242';
const RADIUS = 6;
/** The highlighted row: `rgba(255, 255, 255, .12)` over the panel, nudged 3 px right. */
const HIGHLIGHT_COLOR = '#404040';
const HIGHLIGHT_NUDGE = 3;
const TEXT_COLOR = '#ffffff';
/** What a command does, after its usage. */
const DETAIL_COLOR = '#9a9a9a';
const DETAIL_GAP = '   ';
/** The thin scrollbar at the right while the list is longer than it shows. */
const SCROLLBAR_WIDTH = 4;
const SCROLLBAR_COLOR = '#5a5a5a';

export interface ChatCommandSuggestionsViewProps {
    /** Screen x of the list's left edge, and screen y of the chat bar's top: the list sits on it. */
    x: number;
    bottom: number;
    width: number;
    suggestions: IChatCommandSuggestion[];
    highlightIndex: number;
    onHover: (index: number) => void;
    onSelect: (index: number) => void;
    onClose: () => void;
}

/** The row's text with its bold run - the part typed - and what a command does after it in grey. */
const markupOf = ({ label, boldStart, boldEnd, detail }: IChatCommandSuggestion) => {
    const text = (boldEnd > boldStart)
        ? `${escapeMarkup(label.slice(0, boldStart))}<b>${escapeMarkup(label.slice(boldStart, boldEnd))}</b>${escapeMarkup(label.slice(boldEnd))}`
        : escapeMarkup(label);

    return detail.length ? `${text}${DETAIL_GAP}<font color="${DETAIL_COLOR}">${escapeMarkup(detail)}</font>` : text;
};

/** The first row shown so `index` is in sight, moving as little as it can from `first`. */
const firstRowShowing = (first: number, index: number) => {
    if (index < first) return index;
    if (index >= (first + VISIBLE_ROWS)) return index - VISIBLE_ROWS + 1;

    return first;
};

/**
 * Not Flash's: what the chat input offers while a `:command` is typed (`chat.commands`) - every
 * command that matches, a colon alone every one there is. Drawn as the hotel's CSS client drew its
 * list: a dark panel on top of the chat bar, white text, the highlighted row lighter and nudged
 * right; eight rows at a time, the wheel and the highlight scrolling the rest. It floats over the
 * room as a desktop window of its own (`FloatingPopup`), so it pops in as windows do. A row that is
 * only a hint (the usage line) takes no pointer.
 */
export const ChatCommandSuggestionsView = ({ x, bottom, width, suggestions, highlightIndex, onHover, onSelect, onClose }: ChatCommandSuggestionsViewProps) => {
    const shownRows = Math.min(suggestions.length, VISIBLE_ROWS);
    const height = (shownRows * ROW_HEIGHT) + (PADDING * 2);
    const lastFirst = Math.max(0, suggestions.length - VISIBLE_ROWS);
    const scrolls = suggestions.length > VISIBLE_ROWS;
    const rowWidth = width - (PADDING * 2) - (scrolls ? (SCROLLBAR_WIDTH + 2) : 0);

    // The first row shown: moved by the wheel, and to keep the highlight in sight when it moves.
    const [ first, setFirst ] = useState(0);
    const [ followed, setFollowed ] = useState(highlightIndex);

    if (followed !== highlightIndex) {
        setFollowed(highlightIndex);
        setFirst(current => firstRowShowing(current, highlightIndex));
    }

    const top = Math.min(Math.max(0, first), lastFirst);
    const panelRef = useRef<PixiContainer | null>(null);
    const lastFirstRef = useRef(lastFirst);

    useEffect(() => {
        lastFirstRef.current = lastFirst;
    }, [ lastFirst ]);

    useEffect(() => {
        const panel = panelRef.current;

        if (!panel) return;

        const onWheel = (event: FederatedWheelEvent) => {
            const rows = Math.sign(event.deltaY) * Math.max(1, Math.round(Math.abs(event.deltaY) / 40));

            setFirst(current => Math.min(Math.max(0, current + rows), lastFirstRef.current));
        };

        panel.on('wheel', onWheel);

        return () => {
            panel.off('wheel', onWheel);
        };
    }, []);

    const thumbHeight = scrolls ? Math.max(12, Math.round((shownRows / suggestions.length) * (height - (PADDING * 2)))) : 0;
    const thumbTop = scrolls ? PADDING + Math.round((top / lastFirst) * ((height - (PADDING * 2)) - thumbHeight)) : 0;

    return (
        <FloatingPopup
            x={Math.round(x)}
            y={Math.round(bottom) - GAP_ABOVE_INPUT - height}
            onOutsideClick={onClose}
            layout={{ width, height }}
        >
            <Region
                ref={panelRef}
                name="suggestion_container"
                interactive
                layout={{ position: 'absolute', left: 0, top: 0, width, height }}
            >
                <Shape
                    shape="round_rectangle"
                    color={BORDER_COLOR}
                    radius={RADIUS}
                    strokeThickness={0}
                    layout={{ position: 'absolute', left: 0, top: 0, width, height }}
                />
                <Shape
                    shape="round_rectangle"
                    color={INNER_LINE_COLOR}
                    radius={RADIUS - 1}
                    strokeThickness={0}
                    layout={{ position: 'absolute', left: 1, top: 1, width: width - 2, height: height - 2 }}
                />
                <Shape
                    shape="round_rectangle"
                    color={PANEL_COLOR}
                    radius={RADIUS - 2}
                    strokeThickness={0}
                    layout={{ position: 'absolute', left: 2, top: 2, width: width - 4, height: height - 4 }}
                />
                {suggestions.slice(top, top + VISIBLE_ROWS).map((suggestion, row) => {
                    const index = top + row;
                    const selectable = suggestion.replacement !== null;
                    const highlighted = selectable && (index === highlightIndex);

                    return (
                        <Region
                            key={`${index}:${suggestion.label}`}
                            name="suggestion_list_item"
                            onPointerOver={selectable ? () => onHover(index) : undefined}
                            // Taken on the press, as the CSS client's `onMouseDown` did: by the release the chat
                            // field has lost the keyboard and the list is gone.
                            onPointerDown={selectable
                                ? (event: FederatedPointerEvent) => {
                                        event.stopPropagation();
                                        onSelect(index);
                                    }
                                : undefined}
                            cursor={selectable ? 'pointer' : undefined}
                            layout={{ position: 'absolute', left: PADDING, top: PADDING + (row * ROW_HEIGHT), width: rowWidth, height: ROW_HEIGHT }}
                        >
                            {highlighted && (
                                <Shape
                                    shape="round_rectangle"
                                    color={HIGHLIGHT_COLOR}
                                    radius={4}
                                    strokeThickness={0}
                                    layout={{ position: 'absolute', left: 0, top: 0, width: rowWidth, height: ROW_HEIGHT }}
                                />
                            )}
                            <ThemeText
                                name="name_text"
                                text={markupOf(suggestion)}
                                markup
                                textStyle="u_regular"
                                textOptions={{ fill: TEXT_COLOR }}
                                clip
                                verticalAlign="top"
                                layout={{ position: 'absolute', left: 6 + (highlighted ? HIGHLIGHT_NUDGE : 0), top: 4, width: rowWidth - 12, height: ROW_HEIGHT - 4 }}
                            />
                        </Region>
                    );
                })}
                {scrolls && (
                    <Shape
                        shape="round_rectangle"
                        color={SCROLLBAR_COLOR}
                        radius={2}
                        strokeThickness={0}
                        layout={{ position: 'absolute', left: width - PADDING - SCROLLBAR_WIDTH, top: thumbTop, width: SCROLLBAR_WIDTH, height: thumbHeight }}
                    />
                )}
            </Region>
        </FloatingPopup>
    );
};
