import { listGroupFiles, readGroup, writeGroup, writeResource } from './shared/group-store.js';

for (const file of await listGroupFiles()) {
    const group = await readGroup(file.replace('.json', ''));

    if (Array.isArray(group.players) || Array.isArray(group.gameplans)) {
        const players = group.players ?? [];
        const gameplans = group.gameplans ?? [];

        await Promise.all([
            ...players.map(player => writeResource('players', player)),
            ...gameplans.map(gameplan => writeResource('gameplans', gameplan))
        ]);

        group.playerIds = players.map(player => player.id);
        group.gameplanIds = gameplans.map(gameplan => gameplan.id);
        delete group.players;
        delete group.gameplans;
        await writeGroup(group);
        console.log(`Migrated ${group.name}: ${players.length} players, ${gameplans.length} gameplans.`);
    }
}
