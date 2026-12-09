import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIRS = {
    groups: path.join(__dirname, '..', 'groups', 'data'),
    players: path.join(__dirname, '..', 'players', 'data'),
    gameplans: path.join(__dirname, '..', 'gameplans', 'data')
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

export function resourceFilePath(type, id) {
    if (!DATA_DIRS[type]) throw new Error(`Unknown resource type '${type}'.`);
    if (!UUID_REGEX.test(id)) throw new HttpError(400, `Invalid id '${id}'.`);
    return path.join(DATA_DIRS[type], `${id}.json`);
}

export const groupFilePath = groupId => resourceFilePath('groups', groupId);

export async function readResource(type, id, label = type.slice(0, -1)) {
    try {
        const content = await fs.readFile(resourceFilePath(type, id), 'utf-8');
        return JSON.parse(content);
    } catch (err) {
        if (err.code === 'ENOENT') throw new HttpError(404, `${label} '${id}' not found.`);
        throw err;
    }
}

export const readGroup = groupId => readResource('groups', groupId, 'Group');

export async function writeResource(type, resource, updateTimestamp = false) {
    if (updateTimestamp) resource.updatedAt = new Date().toISOString();
    await fs.mkdir(DATA_DIRS[type], { recursive: true });
    await fs.writeFile(resourceFilePath(type, resource.id), JSON.stringify(resource, null, 2), 'utf-8');
    return resource;
}

export const writeGroup = group => writeResource('groups', group, true);

export const removeResource = (type, id) => fs.unlink(resourceFilePath(type, id));

export async function listResourceFiles(type) {
    await fs.mkdir(DATA_DIRS[type], { recursive: true });
    const files = await fs.readdir(DATA_DIRS[type]);
    return files.filter(file => file.endsWith('.json'));
}

export const listGroupFiles = () => listResourceFiles('groups');

export { fs };
