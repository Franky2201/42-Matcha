import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.middleware.js';
import {
	clearLocationHandler,
	getUserByIdHandler,
	updateGdprHandler,
	updateLocationHandler,
	updateProfileHandler,
} from './users.controller.js';

export const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.patch('/me', updateProfileHandler);
usersRouter.patch('/me/location', updateLocationHandler);
usersRouter.delete('/me/location', clearLocationHandler);
usersRouter.patch('/me/gdpr', updateGdprHandler);
usersRouter.get('/:id', getUserByIdHandler);
