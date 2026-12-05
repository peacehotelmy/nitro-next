import { useRoom } from '#base/context/room';
import { useConfigValue } from '#base/context/system';

import { ChatFlowProvider } from './ChatFlowProvider';
import { ChatHistoryTray } from './ChatHistoryTray';
import { ChatHistoryWindowView } from './ChatHistoryWindowView';
import { RoomChatBubbles } from './RoomChatBubbles';

/**
 * The in-room FreeFlow chat: the simulation provider around the bubble layer. Rendered before
 * the rest of `RoomWidgets` (and `RoomWrapper` before MainView's window layer), so the bubbles
 * sit above the room canvas and below the windows, exactly where the Flash chat layer was.
 * Always mounted in a room: the line-by-line chat mode is a setting of this same flow
 * (`ChatFlowStage.refreshSettings`), and the boolean `AccountPreferencesEventMessage` carries
 * before the room invites flag is read and discarded by Flash (`AccountPreferencesParser.parse`).
 */
/**
 * Not Flash's: a theme that draws the chat history as a window (`ChatHistoryWindowView`) says so
 * with a style property `chat.history.window` of 1 - its `templates.styles` entry, there only while
 * the theme is in the player's chain, so another theme (Habbo's own) keeps Habbo's tray.
 */
const CHAT_HISTORY_WINDOW_STYLE = /:chat\.history\.window$/;

const useChatHistoryAsWindow = (): boolean => {
    const styles = useConfigValue<Record<string, unknown>>('templates.styles');

    return !!styles && (typeof styles === 'object') && Object.entries(styles).some(([ key, value ]) => CHAT_HISTORY_WINDOW_STYLE.test(key) && (Number(value) === 1));
};

export const RoomChatWidget = () => {
    const room = useRoom();
    const historyAsWindow = useChatHistoryAsWindow();

    if (!room) return null;

    return (
        <ChatFlowProvider>
            <RoomChatBubbles />
            {historyAsWindow ? <ChatHistoryWindowView /> : <ChatHistoryTray />}
        </ChatFlowProvider>
    );
};
