import express from 'express';
import { groupsHandlers } from './groups.handlers.js';

export const router = express.Router();

// photos are saved as data urls in the json -> bigger limit than the default 100kb
router.use(express.json({ limit: '5mb' }));

/**
 * Sends the error as json. HttpErrors have a own status code,
 * everything else is a 500.
 */
function sendError(res, err) {
    const status = err.status ?? 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'Internal Server Error' : err.message });
}

// ---------- groups ----------

router.get('/', (req, res) => {
    groupsHandlers.getAll()
    .then(groups => res.json(groups))
    .catch(err => sendError(res, err));
});

router.post('/', (req, res) => {
    groupsHandlers.create(req.body)
    .then(group => res.status(201).json(group))
    .catch(err => sendError(res, err));
});

router.get('/:groupId', (req, res) => {
    groupsHandlers.getById(req.params.groupId)
    .then(group => res.json(group))
    .catch(err => sendError(res, err));
});

router.put('/:groupId', (req, res) => {
    groupsHandlers.update(req.params.groupId, req.body)
    .then(group => res.json(group))
    .catch(err => sendError(res, err));
});

router.delete('/:groupId', (req, res) => {
    groupsHandlers.remove(req.params.groupId)
    .then(() => res.status(204).end())
    .catch(err => sendError(res, err));
});

// ---------- players ----------

router.post('/:groupId/players', (req, res) => {
    groupsHandlers.addPlayer(req.params.groupId, req.body)
    .then(player => res.status(201).json(player))
    .catch(err => sendError(res, err));
});

router.put('/:groupId/players/:playerId', (req, res) => {
    groupsHandlers.updatePlayer(req.params.groupId, req.params.playerId, req.body)
    .then(player => res.json(player))
    .catch(err => sendError(res, err));
});

router.delete('/:groupId/players/:playerId', (req, res) => {
    groupsHandlers.removePlayer(req.params.groupId, req.params.playerId)
    .then(() => res.status(204).end())
    .catch(err => sendError(res, err));
});

// ---------- gameplans ----------

router.post('/:groupId/gameplans', (req, res) => {
    groupsHandlers.addGameplan(req.params.groupId, req.body)
    .then(gameplan => res.status(201).json(gameplan))
    .catch(err => sendError(res, err));
});

router.put('/:groupId/gameplans/:planId', (req, res) => {
    groupsHandlers.updateGameplan(req.params.groupId, req.params.planId, req.body)
    .then(gameplan => res.json(gameplan))
    .catch(err => sendError(res, err));
});

router.delete('/:groupId/gameplans/:planId', (req, res) => {
    groupsHandlers.removeGameplan(req.params.groupId, req.params.planId)
    .then(() => res.status(204).end())
    .catch(err => sendError(res, err));
});
