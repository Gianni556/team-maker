import express from 'express';

import { gameplansHandlers } from './gameplans.handlers.js';
import { sendError } from '../shared/send-error.js';

export const router = express.Router({ mergeParams: true });

router.get('/', (req, res) => {
    gameplansHandlers.getAll(req.params.groupId)
        .then(gameplans => res.json(gameplans))
        .catch(err => sendError(res, err));
});

router.get('/:planId', (req, res) => {
    gameplansHandlers.getById(req.params.groupId, req.params.planId)
        .then(gameplan => res.json(gameplan))
        .catch(err => sendError(res, err));
});

router.post('/', (req, res) => {
    gameplansHandlers.add(req.params.groupId, req.body)
        .then(gameplan => res.status(201).json(gameplan))
        .catch(err => sendError(res, err));
});

router.put('/:planId', (req, res) => {
    gameplansHandlers.update(req.params.groupId, req.params.planId, req.body)
        .then(gameplan => res.json(gameplan))
        .catch(err => sendError(res, err));
});

router.delete('/:planId', (req, res) => {
    gameplansHandlers.remove(req.params.groupId, req.params.planId)
        .then(() => res.status(204).end())
        .catch(err => sendError(res, err));
});
