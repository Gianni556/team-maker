// REQ09: making balanced teams + creating the games of a gameplan.
// Pure functions without UI -> easy to test and to change later (e.g. AI tool).

export const TEAM_COLORS = ['#dc3545', '#0d6efd', '#198754', '#ffc107', '#fd7e14', '#6f42c1', '#20c997', '#d63384'];

export const DEFAULT_SETTINGS = {
  numberOfTeams: 3,
  playersPerTeam: 4,   // excluding goalkeeper
  gameDuration: 8,     // min
  totalDuration: 105,  // min
  breakDuration: 1     // min
};

const RESTARTS = 40;

export function strength(player) {
  return player.skills.offense + player.skills.defense;
}

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Sum of offense, defense and total of every team.
 */
export function teamStats(team) {
  return team.players.reduce((stats, p) => {
    stats.offense += p.skills.offense;
    stats.defense += p.skills.defense;
    stats.total += strength(p);
    return stats;
  }, { offense: 0, defense: 0, total: 0 });
}

function variance(values) {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return values.reduce((sum, v) => sum + (v - mean) ** 2, 0);
}

/**
 * The smaller the cost the more balanced the teams are.
 * Total strength is the most important, offense and defense
 * should also be somewhat equal.
 */
function cost(teams) {
  const stats = teams.map(teamStats);
  return variance(stats.map(s => s.total))
    + 0.5 * variance(stats.map(s => s.offense))
    + 0.5 * variance(stats.map(s => s.defense));
}

/**
 * Hill climbing: swaps two players (of the same role) between two teams as long as
 * it makes the teams more balanced.
 */
function improve(teams) {
  let best = cost(teams);
  let improved = true;

  while (improved) {
    improved = false;
    for (let a = 0; a < teams.length; a++) {
      for (let b = a + 1; b < teams.length; b++) {
        for (let i = 0; i < teams[a].players.length; i++) {
          for (let j = 0; j < teams[b].players.length; j++) {
            const pA = teams[a].players[i];
            const pB = teams[b].players[j];
            if (pA.goalkeeperOnly !== pB.goalkeeperOnly) continue;

            teams[a].players[i] = pB;
            teams[b].players[j] = pA;
            const newCost = cost(teams);

            if (newCost < best - 1e-9) {
              best = newCost;
              improved = true;
            } else {
              // swap back
              teams[a].players[i] = pA;
              teams[b].players[j] = pB;
            }
          }
        }
      }
    }
  }
  return best;
}

function emptyTeams(numberOfTeams) {
  return Array.from({ length: numberOfTeams }, (_, i) => ({
    name: `Team ${i + 1}`,
    color: TEAM_COLORS[i % TEAM_COLORS.length],
    players: []
  }));
}

/**
 * Creates balanced teams. Every call can give a different result
 * (random start), but all results are balanced.
 * @param {Array} players players of the group which participate
 * @param {number} numberOfTeams
 */
export function makeTeams(players, numberOfTeams) {
  const goalkeepers = players.filter(p => p.goalkeeperOnly);
  const fieldPlayers = players.filter(p => !p.goalkeeperOnly);

  let bestTeams = null;
  let bestCost = Infinity;

  for (let run = 0; run < RESTARTS; run++) {
    const teams = emptyTeams(numberOfTeams);

    // round robin -> every team has the same number of players (+-1)
    shuffle(goalkeepers).forEach((p, i) => teams[i % numberOfTeams].players.push(p));
    // field players start after the last goalkeeper so the total size stays equal too
    shuffle(fieldPlayers).forEach((p, i) => teams[(i + goalkeepers.length) % numberOfTeams].players.push(p));

    const runCost = improve(teams);
    if (runCost < bestCost) {
      bestCost = runCost;
      bestTeams = teams;
    }
  }

  // goalkeepers first, then the strongest players
  bestTeams.forEach(team => team.players.sort((a, b) =>
    (b.goalkeeperOnly - a.goalkeeperOnly) || strength(b) - strength(a)));

  return bestTeams;
}

/**
 * How many games fit into the total time.
 */
export function numberOfGames(settings) {
  const { gameDuration, totalDuration, breakDuration } = settings;
  if (gameDuration <= 0) return 0;
  return Math.max(0, Math.floor((totalDuration + breakDuration) / (gameDuration + breakDuration)));
}

/**
 * Creates the games: every team should play equally often, every pairing
 * should be equally often and if possible no team plays two games in a row.
 * @returns array of games with the index of the teams
 */
export function makeGames(numberOfTeams, settings) {
  const count = numberOfGames(settings);
  if (numberOfTeams < 2) return [];

  const pairs = [];
  for (let a = 0; a < numberOfTeams; a++) {
    for (let b = a + 1; b < numberOfTeams; b++) {
      pairs.push([a, b]);
    }
  }

  const gamesPlayed = new Array(numberOfTeams).fill(0);
  const pairCount = new Map(pairs.map(p => [p.join('-'), 0]));
  const games = [];
  let lastGame = [];

  for (let i = 0; i < count; i++) {
    // lexicographic: [fairness, variety, rest]
    const score = ([a, b]) => [
      gamesPlayed[a] + gamesPlayed[b],
      pairCount.get(`${a}-${b}`),
      lastGame.includes(a) + lastGame.includes(b)
    ];

    let best = pairs[0];
    let bestScore = score(best);
    for (const pair of pairs.slice(1)) {
      const s = score(pair);
      const better = s[0] < bestScore[0]
        || (s[0] === bestScore[0] && s[1] < bestScore[1])
        || (s[0] === bestScore[0] && s[1] === bestScore[1] && s[2] < bestScore[2]);
      if (better) {
        best = pair;
        bestScore = s;
      }
    }

    const [a, b] = best;
    gamesPlayed[a]++;
    gamesPlayed[b]++;
    pairCount.set(`${a}-${b}`, pairCount.get(`${a}-${b}`) + 1);
    lastGame = best;

    games.push({
      number: i + 1,
      startMinute: i * (settings.gameDuration + settings.breakDuration),
      teamA: a,
      teamB: b,
      goalsA: null,
      goalsB: null,
      finished: false
    });
  }

  return games;
}

/**
 * Table of the gameplan: 3 points for a win, 1 for a draw.
 * Only finished games count.
 */
export function standings(gameplan) {
  const rows = gameplan.teams.map((team, index) => ({
    index, name: team.name, color: team.color,
    played: 0, won: 0, draw: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0
  }));

  for (const game of gameplan.games) {
    if (!game.finished) continue;
    const a = rows[game.teamA];
    const b = rows[game.teamB];
    const goalsA = game.goalsA ?? 0;
    const goalsB = game.goalsB ?? 0;

    a.played++; b.played++;
    a.goalsFor += goalsA; a.goalsAgainst += goalsB;
    b.goalsFor += goalsB; b.goalsAgainst += goalsA;

    if (goalsA > goalsB) { a.won++; b.lost++; a.points += 3; }
    else if (goalsA < goalsB) { b.won++; a.lost++; b.points += 3; }
    else { a.draw++; b.draw++; a.points++; b.points++; }
  }

  return rows.sort((x, y) =>
    (y.points - x.points)
    || ((y.goalsFor - y.goalsAgainst) - (x.goalsFor - x.goalsAgainst))
    || (y.goalsFor - x.goalsFor));
}

/**
 * Formats minutes since the start: 13 -> '0:13', 75 -> '1:15'
 */
export function formatMinute(minute) {
  const h = Math.floor(minute / 60);
  const m = minute % 60;
  return `${h}:${String(m).padStart(2, '0')}`;
}
