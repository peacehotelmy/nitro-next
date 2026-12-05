import assert from 'node:assert/strict';
import { test } from 'node:test';

import { completeChatCommand } from '../src/utils/chatCommandCompletion';

// The case: a hotel wanted a colon alone to list every command, and `:s` every command with an s,
// not the first ten.
const command = (name: string) => ({ name, aliases: [], usage: `:${name}`, description: `${name} it`, parameters: [], roomLevel: -1, operator: false }) as never;
const commands = [ 'zap', 'shout', 'about', 'status', 'speak', 'sit', 'stand', 'summon', 'silence', 'starterroom', 'shutdown', 'safetylock', 'stats' ].map(command);

void test('a colon alone lists every command, by name', () => {
    const { suggestions } = completeChatCommand({ text: ':', commands, controllerLevel: 0, roomUserNames: [], serverValues: null });

    assert.equal(suggestions.length, commands.length);
    assert.deepEqual(suggestions.slice(0, 3).map(x => x.label), [ ':about', ':safetylock', ':shout' ]);
    assert.equal(suggestions[0].replacement, ':about');
});

void test('a typed start lists every match, past ten', () => {
    const { suggestions } = completeChatCommand({ text: ':s', commands, controllerLevel: 0, roomUserNames: [], serverValues: null });

    assert.equal(suggestions.length, 11);
});
