import crypto from 'node:crypto';

import {
    fs,
    groupFilePath,
    listGroupFiles,
    readGroup,
    readResource,
    removeResource,
    writeGroup
} from '../shared/group-store.js';
import { validateName } from '../shared/validation.js';

async function hydrateGroup(group) {
    const playerIds = group.playerIds ?? group.players?.map(player => player.id) ?? [];
    const gameplanIds = group.gameplanIds ?? group.gameplans?.map(gameplan => gameplan.id) ?? [];
    const [players, gameplans] = await Promise.all([
        Promise.all(playerIds.map(id => readResource('players', id, 'Player'))),
        Promise.all(gameplanIds.map(id => readResource('gameplans', id, 'Gameplan')))
    ]);
    return { ...group, players, gameplans };
}

export const groupsHandlers = {
    getAll: async () => {
        const files = await listGroupFiles();
        const groups = await Promise.all(files.map(async file => {
            const group = await hydrateGroup(await readGroup(file.replace('.json', '')));
            return {
                id: group.id,
                name: group.name,
                numberPeopleInIt: group.players.length,
                numberOpenGameplans: group.gameplans.filter(plan => plan.status !== 'played').length,
                createdAt: group.createdAt
            };
        }));
        return groups.sort((a, b) => a.name.localeCompare(b.name));
    },

    getById: async groupId => hydrateGroup(await readGroup(groupId)),

    create: async body => {
        const now = new Date().toISOString();
        return writeGroup({
            id: crypto.randomUUID(),
            name: validateName(body.name),
            createdAt: now,
            playerIds: [],
            gameplanIds: [],
            lastSettings: null
        });
    },

    update: async (groupId, body) => {
        const group = await readGroup(groupId);
        group.name = validateName(body.name);
        return writeGroup(group);
    },

    remove: async groupId => {
        const group = await readGroup(groupId);
        const playerIds = group.playerIds ?? [];
        const gameplanIds = group.gameplanIds ?? [];
        await Promise.all([
            ...playerIds.map(id => removeResource('players', id)),
            ...gameplanIds.map(id => removeResource('gameplans', id))
        ]);
        await fs.unlink(groupFilePath(groupId));
    }
};
