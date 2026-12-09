import express from 'express';
import { groupsHandlers } from './groups.handlers.js';
import { sendError } from '../shared/send-error.js';

export const router = express.Router();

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

