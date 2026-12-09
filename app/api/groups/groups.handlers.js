import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');

export const groupsHandlers = {
    /**
     * TODO: working on error handling (if one file corrupted nothing comes back/ Promise.all)
     * @returns JSON array ob object with all the groups.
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
            return JSON.parse(content);
        });
        
        // Promise.all waits till every promise from arrPromises finished or
        // stops if one is rejected
        return await Promise.all(arrPromises);
    }
}