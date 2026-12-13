import { Router, type Response } from 'express';
import type { ApiResponse, ExploreResponse } from '@matcha/shared';
import {
	requireAuth,
	type AuthenticatedRequest,
} from '../../middlewares/auth.middleware.js';
import {
	getExploreViewer,
	queryExploreProfiles,
	type ExploreFilters,
} from './explore.repository.js';

export const exploreRouter = Router();

exploreRouter.use(requireAuth);

function parseOptionalNumber(val: unknown): number | undefined {
	if (typeof val !== 'string' || val.trim() === '') return undefined;
	const parsed = Number(val);
	return Number.isFinite(parsed) ? parsed : undefined;
}

exploreRouter.get('/', async (req: AuthenticatedRequest, res: Response) => {
	try {
		const userId = req.userId!;
		const viewer = await getExploreViewer(userId);
		if (!viewer) {
			res.status(404).json({ error: 'Utilisateur introuvable' });
			return;
		}

		const rawTags = typeof req.query.tags === 'string' ? req.query.tags : '';
		const tags = rawTags
			.split(',')
			.map((t) => t.trim())
			.filter((t) => t.length > 0);

		const rawSortOrder = req.query.sortOrder;
		const sortOrder: 'asc' | 'desc' | undefined =
			rawSortOrder === 'asc' || rawSortOrder === 'desc' ? rawSortOrder : undefined;

		const filters: ExploreFilters = {
			limit: Math.min(Math.max(Number(req.query.limit) || 20, 1), 100),
			offset: Math.max(Number(req.query.offset) || 0, 0),
			ageMin: parseOptionalNumber(req.query.ageMin),
			ageMax: parseOptionalNumber(req.query.ageMax),
			fameMin: parseOptionalNumber(req.query.fameMin),
			fameMax: parseOptionalNumber(req.query.fameMax),
			distanceMax: parseOptionalNumber(req.query.distanceMax),
			tags: tags.length > 0 ? tags : undefined,
			commonTagsMin: parseOptionalNumber(req.query.commonTagsMin),
			searchLat: parseOptionalNumber(req.query.searchLat),
			searchLng: parseOptionalNumber(req.query.searchLng),
			sortBy: typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined,
			sortOrder,
		};

		const data = await queryExploreProfiles(viewer, filters);
		const body: ApiResponse<ExploreResponse> = { data };
		res.status(200).json(body);
	} catch (err) {
		console.error(err);
		res.status(500).json({ error: 'Erreur lors de la recherche de profils' });
	}
});
