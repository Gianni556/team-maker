import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');

// only allow uuids as ids -> nobody can do something like '../../server.js'
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// same rule as in the frontend (create-group-view)
const NAME_REGEX = /^[a-zA-Z0-9äöüÄÖÜß ]+$/;

/**
 * Error with a http status code. The routes use the status for the response.
 */
export class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

// ---------- helper functions ----------

function filePath(groupId) {
    if (!UUID_REGEX.test(groupId)) {
        throw new HttpError(400, `Invalid id '${groupId}'.`);
    }
    return path.join(DATA_DIR, `${groupId}.json`);
}

async function readGroup(groupId) {
    try {
        const content = await fs.readFile(filePath(groupId), 'utf-8');
        return JSON.parse(content);
    } catch (err) {
        if (err.code === 'ENOENT') {
            throw new HttpError(404, `Group '${groupId}' not found.`);
        }
        throw err;
    }
}

async function writeGroup(group) {
    group.updatedAt = new Date().toISOString();
    await fs.writeFile(filePath(group.id), JSON.stringify(group, null, 2), 'utf-8');
    return group;
}

function validateName(name, field = 'name') {
    if (typeof name !== 'string' || !NAME_REGEX.test(name.trim())) {
        throw new HttpError(400, `Field '${field}' is required. Only letters, numbers and spaces are allowed.`);
    }
    return name.trim();
}

function validateSkill(value, field) {
    const number = Number(value);
    if (!Number.isInteger(number) || number < 1 || number > 10) {
        throw new HttpError(400, `Field '${field}' has to be a number between 1 and 10.`);
    }
    return number;
}

/**
 * Takes the body of a request and returns a clean player object
 * (only known fields, validated).
 */
function buildPlayer(body, id) {
    const photo = body.photo ?? null;
    if (photo !== null && (typeof photo !== 'string' || !photo.startsWith('data:image/'))) {
        throw new HttpError(400, `Field 'photo' has to be a image data url.`);
    }

    return {
        id,
        name: validateName(body.name),
        skills: {
            offense: validateSkill(body.skills?.offense, 'skills.offense'),
            defense: validateSkill(body.skills?.defense, 'skills.defense')
        },
        goalkeeperOnly: Boolean(body.goalkeeperOnly),
        photo
    };
}

function findIndex(list, id, what) {
    const index = list.findIndex(entry => entry.id === id);
    if (index === -1) {
        throw new HttpError(404, `${what} '${id}' not found.`);
    }
    return index;
}

// ---------- handlers ----------

export const groupsHandlers = {
    /**
     * TODO: working on error handling (if one file corrupted nothing comes back/ Promise.all)
     * @returns JSON array of objects with a summary of all the groups.
     */
    getAll: async () => {
        // async means its a asynchron function
        // it also allows the use of await
        // also means it always returns promises

        const files = await fs.readdir(DATA_DIR);
        // fs.readdir reads DATA_DIR and gives back the file names
        // without path or so
        // await waits till its finished with reading -> you get back data
        // and not promises

        const jsonFiles = files.filter(file => file.endsWith('.json'));

        // makes a array of promises because of async
        // and because of async map works asynchron
        const arrPromises = jsonFiles.map(async (file) => {
            const content = await fs.readFile(path.join(DATA_DIR, file), 'utf-8');
            const group = JSON.parse(content);

            // only a summary -> photos of all players would be way to much data
            return {
                id: group.id,
                name: group.name,
                numberPeopleInIt: group.players.length,
                numberOpenGameplans: group.gameplans.filter(plan => plan.status !== 'played').length,
                createdAt: group.createdAt
            };
        });

        // Promise.all waits till every promise from arrPromises finished or
        // stops if one is rejected
        const groups = await Promise.all(arrPromises);
        return groups.sort((a, b) => a.name.localeCompare(b.name));
    },

    getById: async (groupId) => readGroup(groupId),

    // REQ01: a new group has no people in it
    create: async (body) => {
        const now = new Date().toISOString();
        const group = {
            id: crypto.randomUUID(),
            name: validateName(body.name),
            createdAt: now,
            players: [],
            gameplans: [],
            lastSettings: null
        };
        return writeGroup(group);
    },

    // REQ06
    update: async (groupId, body) => {
        const group = await readGroup(groupId);
        group.name = validateName(body.name);
        return writeGroup(group);
    },

    // REQ05
    remove: async (groupId) => {
        await readGroup(groupId); // throws 404 if it does not exist
        await fs.unlink(filePath(groupId));
    },

    // ---------- players (REQ02, REQ07, REQ08) ----------

    addPlayer: async (groupId, body) => {
        const group = await readGroup(groupId);
        const player = buildPlayer(body, crypto.randomUUID());
        group.players.push(player);
        await writeGroup(group);
        return player;
    },

    updatePlayer: async (groupId, playerId, body) => {
        const group = await readGroup(groupId);
        const index = findIndex(group.players, playerId, 'Player');
        group.players[index] = buildPlayer(body, playerId);
        await writeGroup(group);
        return group.players[index];
    },

    removePlayer: async (groupId, playerId) => {
        const group = await readGroup(groupId);
        const index = findIndex(group.players, playerId, 'Player');
        group.players.splice(index, 1);
        await writeGroup(group);
    },

    // ---------- gameplans (REQ03, REQ10, REQ11) ----------

    addGameplan: async (groupId, body) => {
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

        group.gameplans.push(gameplan);
        // REQ10: remember the settings for the next gameplan
        group.lastSettings = body.settings;
        await writeGroup(group);
        return gameplan;
    },

    // used for writing the goals, finishing games and moving the plan to 'played games'
    updateGameplan: async (groupId, planId, body) => {
        const group = await readGroup(groupId);
        const index = findIndex(group.gameplans, planId, 'Gameplan');
        const gameplan = group.gameplans[index];

        if (Array.isArray(body.games)) gameplan.games = body.games;
        if (Array.isArray(body.teams)) gameplan.teams = body.teams;
        if (body.status === 'open' || body.status === 'played') gameplan.status = body.status;

        await writeGroup(group);
        return gameplan;
    },

    removeGameplan: async (groupId, planId) => {
        const group = await readGroup(groupId);
        const index = findIndex(group.gameplans, planId, 'Gameplan');
        group.gameplans.splice(index, 1);
        await writeGroup(group);
    }
}
