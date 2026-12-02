import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.middleware.js';
import {
	getUserByIdHandler,
	updateGdprHandler,
	updateLocationHandler,
	updateProfileHandler,
} from './users.controller.js';

export const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.patch('/me', updateProfileHandler);
usersRouter.patch('/me/location', updateLocationHandler);
usersRouter.patch('/me/gdpr', updateGdprHandler);
usersRouter.get('/:id', getUserByIdHandler);
