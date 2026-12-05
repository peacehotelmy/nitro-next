/**
 * Not Flash's: the chat history as the hotel's CSS client showed it, in place of Habbo's tray
 * (`ChatHistoryTray`) - a window of its own with a search field, the lines grouped by the room
 * they were spoken in, each room a section that folds open (the latest open at first, every match
 * open while searching), each line its time and its bubble. Opened and closed as the tray was:
 * the room tools' chat history button (`chatHistoryStore.open`).
 */
import { memo, useMemo, useState } from 'react';

import { ChatHistoryChatEntry, ChatHistoryEntry, useChatHistoryActions, useChatHistoryStore } from '#base/context/chat-history';
import { useTranslation } from '#base/context/system';
import { useChatBubbleVisual, useViewportSize } from '#base/hooks';
import { Box, Frame, Region, ScrollArea, Shape, TextInput, ThemeText } from '#base/theme';
import { ChatBubbleBody } from '#base/views/room-widgets/chat/ChatBubbleBody';

const WIDTH = 380;
const CONTENT_HEIGHT = 400;
/** The frame's own header and edges round the content (variant 3). */
const FRAME_MARGINS = [ 1, 30, 1, 1 ] as const;
const SEARCH_HEIGHT = 40;
const PADDING = 8;
const SECTION_GAP = 6;
const HEADER_HEIGHT = 28;
const BODY_PADDING = 6;
const LINE_GAP = 4;
const TIMESTAMP_WIDTH = 50;
/** Room for the scrollbar at the right. */
const SCROLLBAR_ROOM = 18;
const BUBBLE_WIDTH = WIDTH - (PADDING * 2) - (BODY_PADDING * 2) - 2 - TIMESTAMP_WIDTH - SCROLLBAR_ROOM;
/** The lines a section draws at most, the latest: a bubble each is not free. */
const MAX_LINES_SHOWN = 200;

const BACKGROUND = '#efefef';
const SEARCH_BACKGROUND = '#f7f7f9';
const SEARCH_LINE = '#d6d6d6';
const SECTION_BORDER = '#c9c9c9';
const HEADER_COLOR = '#e5e5e5';
const HEADER_HOVER = '#dedede';
const HEADER_OPEN = '#e1e1e1';
const HEADER_TEXT = '#1a1a1e';
const CHEVRON = '#555555';
const MUTED = '#8a8a8a';

interface RoomSession {
    key: string;
    roomName: string;
    lines: ChatHistoryChatEntry[];
}

/** The history by room: a room change starts a section; lines before any are the room the client was in. */
const groupByRoom = (entries: readonly ChatHistoryEntry[], unknownRoom: string): RoomSession[] => {
    const sessions: RoomSession[] = [];
    let current: RoomSession | undefined;

    for (const entry of entries) {
        if (entry.kind === 'roomChange') {
            current = { key: `room:${entry.id}`, roomName: entry.roomName, lines: [] };
            sessions.push(current);
        } else {
            if (!current) {
                current = { key: `room:start:${entry.id}`, roomName: unknownRoom, lines: [] };
                sessions.push(current);
            }

            current.lines.push(entry);
        }
    }

    return sessions;
};

/** The sections that match: by room name (all its lines), or by the lines whose speaker or text holds the search. */
const filterSessions = (sessions: RoomSession[], search: string): RoomSession[] => {
    const query = search.trim().toLocaleLowerCase();

    if (!query.length) return sessions;

    return sessions.flatMap((session) => {
        const lines = session.lines.filter(line => (line.data.forcedUserName ?? '').toLocaleLowerCase().includes(query) || line.data.text.toLocaleLowerCase().includes(query));

        if (lines.length) return [ { ...session, lines } ];

        return session.roomName.toLocaleLowerCase().includes(query) ? [ session ] : [];
    });
};

const HistoryLine = memo(({ entry }: { entry: ChatHistoryChatEntry }) => {
    const { style, layout, backgroundTexture, shownFaceTexture, render } = useChatBubbleVisual(entry.data, BUBBLE_WIDTH);

    if (!style || !layout || !backgroundTexture) return null;

    const top = Math.max(0, -style.overlap.y);

    return (
        <Box
            pointerTransparent
            layout={{ flexDirection: 'row', width: '100%', height: Math.round(layout.bubbleHeight) + top, flexShrink: 0 }}
        >
            <ThemeText
                text={entry.time}
                textStyle="u_regular"
                textOptions={{ fill: MUTED, fontSize: 10 }}
                verticalAlign="top"
                layout={{ width: TIMESTAMP_WIDTH, height: 14, marginTop: top + 4 }}
            />
            <Box
                pointerTransparent
                layout={{ width: Math.round(layout.bubbleWidth), height: Math.round(layout.bubbleHeight) + top }}
            >
                <pixiContainer
                    y={top}
                    eventMode="none"
                    layout={false}
                >
                    <ChatBubbleBody
                        style={style}
                        layout={layout}
                        backgroundTexture={backgroundTexture}
                        shownFaceTexture={shownFaceTexture}
                        render={render}
                    />
                </pixiContainer>
            </Box>
        </Box>
    );
});

HistoryLine.displayName = 'HistoryLine';

/** The section's fold marker: pointing right when shut, down when open. */
const Chevron = ({ open }: { open: boolean }) => (
    <pixiGraphics
        eventMode="none"
        layout={{ width: 10, height: 10 }}
        draw={(graphics) => {
            graphics.clear();

            if (open) graphics.moveTo(1, 3).lineTo(5, 7).lineTo(9, 3);
            else graphics.moveTo(3, 1).lineTo(7, 5).lineTo(3, 9);

            graphics.stroke({ width: 1.6, color: CHEVRON, cap: 'round', join: 'round' });
        }}
    />
);

const RoomSection = ({ session, open, onToggle, noMessages }: { session: RoomSession; open: boolean; onToggle: () => void; noMessages: string }) => {
    const [ hovered, setHovered ] = useState(false);
    const shown = session.lines.slice(-MAX_LINES_SHOWN);

    return (
        <Box layout={{ flexDirection: 'column', width: '100%', flexShrink: 0 }}>
            <Shape
                shape="round_rectangle"
                color={BACKGROUND}
                strokeColor={SECTION_BORDER}
                strokeThickness={1}
                radius={5}
                layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}
            />
            <Region
                name="room_header"
                onPointerTap={onToggle}
                onPointerOver={() => setHovered(true)}
                onPointerOut={() => setHovered(false)}
                cursor="pointer"
                layout={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: HEADER_HEIGHT, paddingLeft: 10, paddingRight: 10, width: '100%' }}
            >
                <Shape
                    shape="round_rectangle"
                    color={hovered ? HEADER_HOVER : (open ? HEADER_OPEN : HEADER_COLOR)}
                    strokeThickness={0}
                    radius={4}
                    layout={{ position: 'absolute', left: 1, top: 1, width: WIDTH - (PADDING * 2) - SCROLLBAR_ROOM - 2, height: HEADER_HEIGHT - (open ? 1 : 2) }}
                />
                <ThemeText
                    text={`<b>${session.roomName.replace(/</g, '&lt;')}</b>`}
                    markup
                    textStyle="u_regular"
                    textOptions={{ fill: HEADER_TEXT }}
                    clip
                    verticalAlign="middle"
                    layout={{ flexGrow: 1, flexShrink: 1, height: HEADER_HEIGHT }}
                />
                <Chevron open={open} />
            </Region>
            {open && (
                <Box layout={{ flexDirection: 'column', gap: LINE_GAP, padding: BODY_PADDING, width: '100%' }}>
                    {shown.length
                        ? shown.map(line => (
                                <HistoryLine
                                    key={line.id}
                                    entry={line}
                                />
                            ))
                        : (
                                <ThemeText
                                    text={noMessages}
                                    textStyle="u_regular"
                                    textOptions={{ fill: '#aaaaaa', align: 'center' }}
                                    verticalAlign="middle"
                                    layout={{ width: '100%', height: 24 }}
                                />
                            )}
                </Box>
            )}
        </Box>
    );
};

export const ChatHistoryWindowView = () => {
    const t = useTranslation();
    const entries = useChatHistoryStore(x => x.entries);
    const open = useChatHistoryStore(x => x.open);
    const { setOpen } = useChatHistoryActions();
    const viewport = useViewportSize();
    const [ search, setSearch ] = useState('');
    // Sections folded by hand, against what they would be (the latest open; every match while searching).
    const [ toggled, setToggled ] = useState<ReadonlySet<string>>(new Set());
    const [ toggledFor, setToggledFor ] = useState(search);

    if (toggledFor !== search) {
        setToggledFor(search);
        setToggled(new Set());
    }

    const unknownRoom = t('chat.history.room.unknown', 'This room');
    const sessions = useMemo(() => filterSessions(groupByRoom(entries, unknownRoom), search), [ entries, unknownRoom, search ]);
    const searching = search.trim().length > 0;
    const isOpen = (session: RoomSession, index: number) => ((searching || (index === (sessions.length - 1))) !== toggled.has(session.key));
    const toggle = (key: string) => setToggled((current) => {
        const next = new Set(current);

        if (next.has(key)) next.delete(key);
        else next.add(key);

        return next;
    });

    if (!open) return null;

    const resultsHeight = CONTENT_HEIGHT - SEARCH_HEIGHT;

    return (
        <Frame
            variant="3"
            id="chat-history-window"
            caption={t('chat.history.title', 'Chat History')}
            onClose={() => setOpen(false)}
            defaultPosition={{ x: 10, y: Math.max(10, Math.round((viewport.height / 2) - 240)) }}
            rememberPosition
            margins={FRAME_MARGINS}
            layout={{ width: WIDTH, height: CONTENT_HEIGHT + FRAME_MARGINS[1] + FRAME_MARGINS[3] }}
        >
            <Box layout={{ position: 'absolute', left: 0, top: 0, width: WIDTH - FRAME_MARGINS[0] - FRAME_MARGINS[2], height: CONTENT_HEIGHT, flexDirection: 'column' }}>
                <Shape
                    color={BACKGROUND}
                    strokeThickness={0}
                    layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}
                />
                <Box layout={{ width: '100%', height: SEARCH_HEIGHT, padding: PADDING, flexShrink: 0 }}>
                    <Shape
                        color={SEARCH_BACKGROUND}
                        strokeThickness={0}
                        layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: SEARCH_HEIGHT - 1 }}
                    />
                    <Shape
                        color={SEARCH_LINE}
                        strokeThickness={0}
                        layout={{ position: 'absolute', left: 0, top: SEARCH_HEIGHT - 1, width: '100%', height: 1 }}
                    />
                    <Shape
                        shape="round_rectangle"
                        color="#ffffff"
                        strokeColor="#c4c4c4"
                        strokeThickness={1}
                        radius={4}
                        layout={{ position: 'absolute', left: PADDING, top: PADDING, width: WIDTH - 2 - (PADDING * 2), height: SEARCH_HEIGHT - (PADDING * 2) }}
                    />
                    <TextInput
                        value={search}
                        onChange={setSearch}
                        placeholder={t('chat.history.search', 'Search rooms, users, or messages...')}
                        textStyle="u_regular"
                        backgroundColor={null}
                        focusedBackgroundColor={null}
                        maxLength={100}
                        layout={{ position: 'absolute', left: PADDING + 6, top: PADDING + 4, width: WIDTH - 2 - (PADDING * 2) - 12, height: SEARCH_HEIGHT - (PADDING * 2) - 6 }}
                    />
                </Box>
                {sessions.length
                    ? (
                            <ScrollArea
                                variant="100"
                                scrollEndKey={searching ? undefined : `${entries.at(-1)?.id ?? 0}`}
                                layout={{ width: '100%', height: resultsHeight, paddingLeft: PADDING, paddingTop: PADDING, paddingBottom: PADDING, paddingRight: 2 }}
                                contentLayout={{ position: 'relative', width: '100%', flexDirection: 'column' }}
                            >
                                <Box layout={{ flexDirection: 'column', gap: SECTION_GAP, width: WIDTH - (PADDING * 2) - SCROLLBAR_ROOM }}>
                                    {sessions.map((session, index) => (
                                        <RoomSection
                                            key={session.key}
                                            session={session}
                                            open={isOpen(session, index)}
                                            onToggle={() => toggle(session.key)}
                                            noMessages={t('chat.history.room.empty', 'No messages in this room.')}
                                        />
                                    ))}
                                </Box>
                            </ScrollArea>
                        )
                    : (
                            <ThemeText
                                text={entries.length ? t('chat.history.noresults', 'No results found.') : t('chat.history.empty', 'No chat history yet.')}
                                textStyle="u_regular"
                                textOptions={{ fill: MUTED, align: 'center' }}
                                verticalAlign="middle"
                                layout={{ width: '100%', height: resultsHeight }}
                            />
                        )}
            </Box>
        </Frame>
    );
};
