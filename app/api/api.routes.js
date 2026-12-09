// idea from https://www.codemzy.com/blog/nodejs-file-folder-structure
import express, { Router } from 'express';
import { router as groupsRouter } from './groups/groups.routes.js';
import { router as playersRouter } from './players/players.routes.js';
import { router as gameplansRouter } from './gameplans/gameplans.routes.js';

export const apiRouter = Router();

// photos are saved as data URLs in the JSON -> bigger limit than the default 100kb
apiRouter.use(express.json({ limit: '5mb' }));

apiRouter.use('/groups', groupsRouter);
apiRouter.use('/groups/:groupId/players', playersRouter);
apiRouter.use('/groups/:groupId/gameplans', gameplansRouter);

apiRouter.use((req, res, _next) => {
  res.status(404).json({ error: 'Not Found', message: `${req.url} not found.` });
});

