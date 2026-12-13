import type { Response } from 'express';
import type { ApiResponse, PublicUserProfile, UserProfile } from '@matcha/shared';
import type { AuthenticatedRequest } from '../../middlewares/auth.middleware.js';
import {
	UsersError,
	clearCurrentUserLocation,
	getUserPublicProfile,
	updateCurrentUserGdpr,
	updateCurrentUserLocation,
	updateCurrentUserProfile,
} from './users.service.js';

function handleError(res: Response, err: unknown): void {
	if (err instanceof UsersError) {
		const body: ApiResponse<never> = { error: err.message };
		res.status(err.statusCode).json(body);
		return;
	}
	const body: ApiResponse<never> = { error: 'Erreur interne du serveur' };
	res.status(500).json(body);
}

export async function getUserByIdHandler(
	req: AuthenticatedRequest,
	res: Response,
): Promise<void> {
	try {
		if (!req.userId) {
			res.status(401).json({ error: 'Non authentifie' });
			return;
		}
		const targetId = Number(req.params.id);
		const profile = await getUserPublicProfile(targetId, req.userId);
		const body: ApiResponse<PublicUserProfile> = { data: profile };
		res.status(200).json(body);
	} catch (err) {
		handleError(res, err);
	}
}

export async function updateProfileHandler(
	req: AuthenticatedRequest,
	res: Response,
): Promise<void> {
	try {
		if (!req.userId) {
			res.status(401).json({ error: 'Non authentifie' });
			return;
		}
		const user = await updateCurrentUserProfile(req.userId, req.body);
		const body: ApiResponse<UserProfile> = {
			data: user,
			message: 'Profil mis a jour avec succes',
		};
		res.status(200).json(body);
	} catch (err) {
		handleError(res, err);
	}
}

export async function updateLocationHandler(
	req: AuthenticatedRequest,
	res: Response,
): Promise<void> {
	try {
		if (!req.userId) {
			res.status(401).json({ error: 'Non authentifie' });
			return;
		}
		const user = await updateCurrentUserLocation(req.userId, req.body);
		const body: ApiResponse<UserProfile> = { data: user };
		res.status(200).json(body);
	} catch (err) {
		handleError(res, err);
	}
}

export async function clearLocationHandler(
	req: AuthenticatedRequest,
	res: Response,
): Promise<void> {
	try {
		if (!req.userId) {
			res.status(401).json({ error: 'Non authentifie' });
			return;
		}
		const user = await clearCurrentUserLocation(req.userId);
		const body: ApiResponse<UserProfile> = { data: user };
		res.status(200).json(body);
	} catch (err) {
		handleError(res, err);
	}
}

export async function updateGdprHandler(
	req: AuthenticatedRequest,
	res: Response,
): Promise<void> {
	try {
		if (!req.userId) {
			res.status(401).json({ error: 'Non authentifie' });
			return;
		}
		const user = await updateCurrentUserGdpr(req.userId, req.body);
		const body: ApiResponse<UserProfile> = { data: user };
		res.status(200).json(body);
	} catch (err) {
		handleError(res, err);
	}
}
