import express from 'express';

import { playersHandlers } from './players.handlers.js';
import { sendError } from '../shared/send-error.js';

export const router = express.Router({ mergeParams: true });

router.get('/', (req, res) => {
    playersHandlers.getAll(req.params.groupId)
        .then(players => res.json(players))
        .catch(err => sendError(res, err));
});

router.get('/:playerId', (req, res) => {
    playersHandlers.getById(req.params.groupId, req.params.playerId)
        .then(player => res.json(player))
        .catch(err => sendError(res, err));
});

router.post('/', (req, res) => {
    playersHandlers.add(req.params.groupId, req.body)
        .then(player => res.status(201).json(player))
        .catch(err => sendError(res, err));
});

router.put('/:playerId', (req, res) => {
    playersHandlers.update(req.params.groupId, req.params.playerId, req.body)
        .then(player => res.json(player))
        .catch(err => sendError(res, err));
});

router.delete('/:playerId', (req, res) => {
    playersHandlers.remove(req.params.groupId, req.params.playerId)
        .then(() => res.status(204).end())
        .catch(err => sendError(res, err));
});
