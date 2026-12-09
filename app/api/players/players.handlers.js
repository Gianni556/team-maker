import crypto from 'node:crypto';

import { HttpError, readGroup, readResource, removeResource, writeGroup, writeResource } from '../shared/group-store.js';
import { buildPlayer, findIndex } from '../shared/validation.js';

export const playersHandlers = {
    getAll: async groupId => {
        const group = await readGroup(groupId);
        return Promise.all(group.playerIds.map(id => readResource('players', id, 'Player')));
    },

    getById: async (groupId, playerId) => {
        const group = await readGroup(groupId);
        if (!group.playerIds.includes(playerId)) throw new HttpError(404, `Player '${playerId}' not found.`);
        return readResource('players', playerId, 'Player');
    },

    add: async (groupId, body) => {
        const group = await readGroup(groupId);
        const player = buildPlayer(body, crypto.randomUUID());
        await writeResource('players', player);
        group.playerIds.push(player.id);
        await writeGroup(group);
        return player;
    },

    update: async (groupId, playerId, body) => {
        const group = await readGroup(groupId);
        const index = findIndex(group.playerIds.map(id => ({ id })), playerId, 'Player');
        const player = buildPlayer(body, playerId);
        await writeResource('players', player);
        await writeGroup(group);
        return player;
    },

    remove: async (groupId, playerId) => {
        const group = await readGroup(groupId);
        const index = findIndex(group.playerIds.map(id => ({ id })), playerId, 'Player');
        group.playerIds.splice(index, 1);
        await removeResource('players', playerId);
        await writeGroup(group);
    }
};
