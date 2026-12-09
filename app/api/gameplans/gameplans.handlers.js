import crypto from 'node:crypto';

import { HttpError, readGroup, readResource, removeResource, writeGroup, writeResource } from '../shared/group-store.js';
import { findIndex } from '../shared/validation.js';

export const gameplansHandlers = {
    getAll: async groupId => {
        const group = await readGroup(groupId);
        return Promise.all(group.gameplanIds.map(id => readResource('gameplans', id, 'Gameplan')));
    },

    getById: async (groupId, planId) => {
        const group = await readGroup(groupId);
        if (!group.gameplanIds.includes(planId)) throw new HttpError(404, `Gameplan '${planId}' not found.`);
        return readResource('gameplans', planId, 'Gameplan');
    },

    add: async (groupId, body) => {
        const group = await readGroup(groupId);
        if (!Array.isArray(body.teams) || !Array.isArray(body.games) || typeof body.settings !== 'object') {
            throw new HttpError(400, `Fields 'teams', 'games' and 'settings' are required.`);
        }

        const gameplan = {
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            status: 'open',
            settings: body.settings,
            teams: body.teams,
            games: body.games
        };

        await writeResource('gameplans', gameplan);
        group.gameplanIds.push(gameplan.id);
        group.lastSettings = body.settings;
        await writeGroup(group);
        return gameplan;
    },

    update: async (groupId, planId, body) => {
        const group = await readGroup(groupId);
        const index = findIndex(group.gameplanIds.map(id => ({ id })), planId, 'Gameplan');
        const gameplan = await readResource('gameplans', planId, 'Gameplan');

        if (Array.isArray(body.games)) gameplan.games = body.games;
        if (Array.isArray(body.teams)) gameplan.teams = body.teams;
        if (body.status === 'open' || body.status === 'played') gameplan.status = body.status;

        await writeResource('gameplans', gameplan);
        return gameplan;
    },

    remove: async (groupId, planId) => {
        const group = await readGroup(groupId);
        const index = findIndex(group.gameplanIds.map(id => ({ id })), planId, 'Gameplan');
        group.gameplanIds.splice(index, 1);
        await removeResource('gameplans', planId);
        await writeGroup(group);
    }
};
