// all calls to the backend are in here -> views dont need to know the urls.
// relative url -> works in dev (vite proxy) and in production (same server)
const BASE_URL = '/api/groups';
// if the backend does not answer the views should not load forever
const TIMEOUT_MS = 10000;

async function request(url, method = 'GET', body = undefined) {
  const options = { method, headers: {}, signal: AbortSignal.timeout(TIMEOUT_MS) };

  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, options);
  } catch (err) {
    if (err.name === 'TimeoutError') {
      throw new Error('The server does not answer. Is the backend running?');
    }
    throw new Error('The server is not reachable. Is the backend running?');
  }

  if (!response.ok) {
    let message = `Server error: ${response.status}`;
    try {
      const json = await response.json();
      if (json.error) message = json.error;
    } catch {
      // no json in the response -> keep the default message
    }
    throw new Error(message);
  }

  // 204 No Content has no body
  if (response.status === 204) return null;
  return response.json();
}

export const api = {
  // groups
  getAllGroups: () => request(BASE_URL),
  getGroup: (groupId) => request(`${BASE_URL}/${groupId}`),
  createGroup: (name) => request(BASE_URL, 'POST', { name }),
  updateGroup: (groupId, name) => request(`${BASE_URL}/${groupId}`, 'PUT', { name }),
  deleteGroup: (groupId) => request(`${BASE_URL}/${groupId}`, 'DELETE'),

  // players
  createPlayer: (groupId, player) => request(`${BASE_URL}/${groupId}/players`, 'POST', player),
  updatePlayer: (groupId, playerId, player) => request(`${BASE_URL}/${groupId}/players/${playerId}`, 'PUT', player),
  deletePlayer: (groupId, playerId) => request(`${BASE_URL}/${groupId}/players/${playerId}`, 'DELETE'),

  // gameplans
  createGameplan: (groupId, gameplan) => request(`${BASE_URL}/${groupId}/gameplans`, 'POST', gameplan),
  updateGameplan: (groupId, planId, changes) => request(`${BASE_URL}/${groupId}/gameplans/${planId}`, 'PUT', changes),
  deleteGameplan: (groupId, planId) => request(`${BASE_URL}/${groupId}/gameplans/${planId}`, 'DELETE')
};
