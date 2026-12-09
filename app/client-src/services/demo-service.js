import { api } from './api-service.js';

// test data: 20 players, the first 3 can only play goalkeeper
const DEMO_PLAYERS = [
  { name: 'Lukas', offense: 3, defense: 8, goalkeeperOnly: true },
  { name: 'Jonas', offense: 2, defense: 6, goalkeeperOnly: true },
  { name: 'Felix', offense: 4, defense: 7, goalkeeperOnly: true },
  { name: 'Maximilian', offense: 8, defense: 6 },
  { name: 'David', offense: 7, defense: 4 },
  { name: 'Tobias', offense: 5, defense: 8 },
  { name: 'Florian', offense: 9, defense: 5 },
  { name: 'Simon', offense: 6, defense: 6 },
  { name: 'Paul', offense: 4, defense: 7 },
  { name: 'Elias', offense: 7, defense: 7 },
  { name: 'Julian', offense: 3, defense: 5 },
  { name: 'Matthias', offense: 6, defense: 3 },
  { name: 'Stefan', offense: 5, defense: 5 },
  { name: 'Michael', offense: 8, defense: 8 },
  { name: 'Andreas', offense: 2, defense: 4 },
  { name: 'Philipp', offense: 6, defense: 9 },
  { name: 'Niklas', offense: 9, defense: 3 },
  { name: 'Sebastian', offense: 4, defense: 4 },
  { name: 'Moritz', offense: 7, defense: 5 },
  { name: 'Leon', offense: 5, defense: 6 }
];

/**
 * Creates the group 'Fusball01' with 20 players.
 * @returns the created group
 */
export async function createDemoGroup() {
  const group = await api.createGroup('Fusball01');

  // one after another and not with Promise.all: every request writes the same json file
  for (const p of DEMO_PLAYERS) {
    await api.createPlayer(group.id, {
      name: p.name,
      skills: { offense: p.offense, defense: p.defense },
      goalkeeperOnly: Boolean(p.goalkeeperOnly),
      photo: null
    });
  }

  return group;
}
