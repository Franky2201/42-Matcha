import { Router, type Response } from 'express';
import type {
	ApiResponse,
	ProfileSummary,
	PublicSocialProfile,
	SocialActionResult,
	SocialDashboardData,
} from '@matcha/shared';
import { pool } from '../../db/pool.js';
import {
	requireAuth,
	type AuthenticatedRequest,
} from '../../middlewares/auth.middleware.js';

export const socialRouter = Router();

socialRouter.use(requireAuth);

async function createNotification(
	userId: number,
	actorId: number,
	type: string,
	message: string,
): Promise<void> {
	if (userId === actorId) return;
	await pool.query(
		`INSERT INTO notifications (user_id, actor_id, type, message)
		 VALUES ($1, $2, $3, $4)`,
		[userId, actorId, type, message],
	);
}

async function getActorName(actorId: number): Promise<string> {
	const { rows } = await pool.query<{ firstname: string; lastname: string }>(
		'SELECT firstname, lastname FROM users WHERE id = $1 LIMIT 1',
		[actorId],
	);
	if (!rows[0]) return 'Un utilisateur';
	return `${rows[0].firstname} ${rows[0].lastname}`;
}

async function recalculateFameRating(userId: number): Promise<void> {
	await pool.query(
		`UPDATE users u
		 SET fame_rating = LEAST(5.00, GREATEST(0.00, ROUND((
			2.50
			+ (SELECT COUNT(*) FROM profile_likes WHERE liked_id = u.id) * 0.25
			+ (SELECT COUNT(*) FROM profile_views WHERE viewed_id = u.id) * 0.05
			- (SELECT COUNT(*) FROM user_unlikes WHERE unliked_id = u.id) * 0.15
			- (SELECT COUNT(*) FROM user_blocks WHERE blocked_id = u.id) * 0.50
			- (SELECT COUNT(*) FROM user_reports WHERE reported_id = u.id) * 0.50
		 )::numeric, 2)))
		 WHERE u.id = $1`,
		[userId],
	);
}

async function buildPublicSocialProfile(
	viewerId: number,
	targetId: number,
): Promise<PublicSocialProfile | null> {
	const { rows } = await pool.query<{
		id: number;
		username: string;
		firstname: string;
		lastname: string;
		age: number | null;
		gender: string | null;
		preference: string | null;
		biography: string | null;
		fame_rating: number | string | null;
		city: string | null;
		distance_km: number | string | null;
		is_online: boolean | null;
		last_connection: Date | string | null;
		tags: string[] | null;
		photos: string[] | null;
		common_tags_count: number | string | null;
		i_liked: boolean;
		liked_me: boolean;
		is_blocked_by_me: boolean;
		has_blocked_me: boolean;
		is_reported_by_me: boolean;
		viewer_has_photo: boolean;
	}>(
		`SELECT
			u.id,
			u.username,
			u.firstname,
			u.lastname,
			u.age,
			u.gender::text AS gender,
			u.preference::text AS preference,
			u.biography,
			u.fame_rating,
			u.city,
			CASE
				WHEN v.latitude IS NOT NULL AND v.longitude IS NOT NULL
				 AND u.latitude IS NOT NULL AND u.longitude IS NOT NULL
				THEN ROUND(
					(6371 * acos(LEAST(1.0, GREATEST(-1.0,
						cos(radians(v.latitude)) * cos(radians(u.latitude)) *
						cos(radians(u.longitude) - radians(v.longitude)) +
						sin(radians(v.latitude)) * sin(radians(u.latitude))
					))))::numeric,
					1
				)
				ELSE NULL
			END AS distance_km,
			u.is_online,
			u.last_connection,
			u.tags,
			u.photos,
			(
				SELECT COUNT(*)::int
				FROM unnest(COALESCE(u.tags, ARRAY[]::text[])) AS ut
				WHERE LOWER(ut) = ANY(
					SELECT LOWER(vt) FROM unnest(COALESCE(v.tags, ARRAY[]::text[])) AS vt
				)
			) AS common_tags_count,
			EXISTS(SELECT 1 FROM profile_likes WHERE liker_id = v.id AND liked_id = u.id) AS i_liked,
			EXISTS(SELECT 1 FROM profile_likes WHERE liker_id = u.id AND liked_id = v.id) AS liked_me,
			EXISTS(SELECT 1 FROM user_blocks WHERE blocker_id = v.id AND blocked_id = u.id) AS is_blocked_by_me,
			EXISTS(SELECT 1 FROM user_blocks WHERE blocker_id = u.id AND blocked_id = v.id) AS has_blocked_me,
			EXISTS(SELECT 1 FROM user_reports WHERE reporter_id = v.id AND reported_id = u.id) AS is_reported_by_me,
			(COALESCE(array_length(v.photos, 1), 0) > 0) AS viewer_has_photo
		 FROM users u
		 CROSS JOIN users v
		 WHERE u.id = $1 AND v.id = $2 AND u.is_verified = TRUE
		 LIMIT 1`,
		[targetId, viewerId],
	);

	const r = rows[0];
	if (!r) return null;

	const isConnected = r.i_liked && r.liked_me && !r.is_blocked_by_me && !r.has_blocked_me;

	return {
		id: r.id,
		username: r.username,
		firstname: r.firstname,
		lastname: r.lastname,
		age: r.age ?? 18,
		gender: r.gender ?? null,
		preference: r.preference ?? 'all',
		biography: r.biography ?? null,
		fameRating: Number(r.fame_rating ?? 0),
		city: r.city ?? null,
		distanceKm: r.distance_km !== null ? Number(r.distance_km) : null,
		isOnline: Boolean(r.is_online),
		lastConnection: r.last_connection ? new Date(r.last_connection).toISOString() : null,
		tags: r.tags ?? [],
		photos: r.photos ?? [],
		commonTagsCount: Number(r.common_tags_count ?? 0),
		iLiked: r.i_liked,
		likedMe: r.liked_me,
		isConnected,
		isBlockedByMe: r.is_blocked_by_me,
		hasBlockedMe: r.has_blocked_me,
		isReportedByMe: r.is_reported_by_me,
		canLike: r.viewer_has_photo && !r.is_blocked_by_me && !r.has_blocked_me,
		canChat: isConnected,
	};
}

socialRouter.get('/profiles/:id', async (req: AuthenticatedRequest, res: Response) => {
	try {
		const viewerId = req.userId!;
		const targetId = Number(req.params.id);
		if (!Number.isInteger(targetId) || targetId <= 0 || targetId === viewerId) {
			res.status(400).json({ error: 'Identifiant utilisateur invalide' });
			return;
		}

		const profile = await buildPublicSocialProfile(viewerId, targetId);
		if (!profile) {
			res.status(404).json({ error: 'Profil introuvable' });
			return;
		}

		const shouldRecordVisit = req.query.visit !== 'false';
		if (shouldRecordVisit && !profile.isBlockedByMe && !profile.hasBlockedMe) {
			const recentView = await pool.query(
				`SELECT 1 FROM profile_views
				 WHERE viewer_id = $1 AND viewed_id = $2
				   AND created_at > NOW() - INTERVAL '1 hour'
				 LIMIT 1`,
				[viewerId, targetId],
			);

			if (recentView.rows.length === 0) {
				await pool.query(
					'INSERT INTO profile_views (viewer_id, viewed_id) VALUES ($1, $2)',
					[viewerId, targetId],
				);
				await recalculateFameRating(targetId);
				const actorName = await getActorName(viewerId);
				await createNotification(
					targetId,
					viewerId,
					'visit',
					`${actorName} a visite votre profil.`,
				);
			}
		}

		const body: ApiResponse<PublicSocialProfile> = { data: profile };
		res.status(200).json(body);
	} catch (err) {
		console.error(err);
		res.status(500).json({ error: 'Erreur interne du serveur' });
	}
});

socialRouter.post('/likes/:id', async (req: AuthenticatedRequest, res: Response) => {
	try {
		const viewerId = req.userId!;
		const targetId = Number(req.params.id);
		const profile = await buildPublicSocialProfile(viewerId, targetId);
		if (!profile) {
			res.status(404).json({ error: 'Profil introuvable' });
			return;
		}
		if (!profile.canLike) {
			res.status(400).json({ error: 'Action impossible sur ce profil' });
			return;
		}

		await pool.query(
			`INSERT INTO profile_likes (liker_id, liked_id)
			 VALUES ($1, $2)
			 ON CONFLICT DO NOTHING`,
			[viewerId, targetId],
		);
		await recalculateFameRating(targetId);

		const updated = await buildPublicSocialProfile(viewerId, targetId);
		const actorName = await getActorName(viewerId);

		if (updated?.isConnected) {
			await createNotification(
				targetId,
				viewerId,
				'match',
				`Vous avez matche avec ${actorName} !`,
			);
		} else {
			await createNotification(
				targetId,
				viewerId,
				'like',
				`${actorName} a like votre profil.`,
			);
		}

		const body: ApiResponse<SocialActionResult> = {
			data: {
				success: true,
				message: updated?.isConnected ? 'C est un match !' : 'Profil like !',
				profile: updated,
			},
		};
		res.status(200).json(body);
	} catch (err) {
		console.error(err);
		res.status(500).json({ error: 'Erreur interne du serveur' });
	}
});

socialRouter.delete('/likes/:id', async (req: AuthenticatedRequest, res: Response) => {
	try {
		const viewerId = req.userId!;
		const targetId = Number(req.params.id);
		const previous = await buildPublicSocialProfile(viewerId, targetId);

		await pool.query(
			'DELETE FROM profile_likes WHERE liker_id = $1 AND liked_id = $2',
			[viewerId, targetId],
		);
		await pool.query(
			'INSERT INTO user_unlikes (unliker_id, unliked_id) VALUES ($1, $2)',
			[viewerId, targetId],
		);
		await recalculateFameRating(targetId);

		if (previous?.isConnected) {
			const actorName = await getActorName(viewerId);
			await createNotification(
				targetId,
				viewerId,
				'unlike',
				`${actorName} s est deconnecte de votre profil.`,
			);
		}

		const updated = await buildPublicSocialProfile(viewerId, targetId);
		const body: ApiResponse<SocialActionResult> = {
			data: {
				success: true,
				message: 'Like retire.',
				profile: updated,
			},
		};
		res.status(200).json(body);
	} catch (err) {
		console.error(err);
		res.status(500).json({ error: 'Erreur interne du serveur' });
	}
});

socialRouter.post('/blocks/:id', async (req: AuthenticatedRequest, res: Response) => {
	try {
		const viewerId = req.userId!;
		const targetId = Number(req.params.id);

		await pool.query(
			`INSERT INTO user_blocks (blocker_id, blocked_id)
			 VALUES ($1, $2)
			 ON CONFLICT DO NOTHING`,
			[viewerId, targetId],
		);
		await pool.query(
			`DELETE FROM profile_likes
			 WHERE (liker_id = $1 AND liked_id = $2)
			    OR (liker_id = $2 AND liked_id = $1)`,
			[viewerId, targetId],
		);
		await recalculateFameRating(targetId);

		const updated = await buildPublicSocialProfile(viewerId, targetId);
		const body: ApiResponse<SocialActionResult> = {
			data: {
				success: true,
				message: 'Utilisateur bloque.',
				profile: updated,
			},
		};
		res.status(200).json(body);
	} catch (err) {
		console.error(err);
		res.status(500).json({ error: 'Erreur interne du serveur' });
	}
});

socialRouter.delete('/blocks/:id', async (req: AuthenticatedRequest, res: Response) => {
	try {
		const viewerId = req.userId!;
		const targetId = Number(req.params.id);

		await pool.query(
			'DELETE FROM user_blocks WHERE blocker_id = $1 AND blocked_id = $2',
			[viewerId, targetId],
		);
		await recalculateFameRating(targetId);

		const updated = await buildPublicSocialProfile(viewerId, targetId);
		const body: ApiResponse<SocialActionResult> = {
			data: {
				success: true,
				message: 'Utilisateur debloque.',
				profile: updated,
			},
		};
		res.status(200).json(body);
	} catch (err) {
		console.error(err);
		res.status(500).json({ error: 'Erreur interne du serveur' });
	}
});

socialRouter.post('/reports/:id', async (req: AuthenticatedRequest, res: Response) => {
	try {
		const viewerId = req.userId!;
		const targetId = Number(req.params.id);
		const reason =
			typeof req.body?.reason === 'string' && req.body.reason.trim().length > 0
				? req.body.reason.trim().slice(0, 300)
				: 'Faux compte';

		await pool.query(
			`INSERT INTO user_reports (reporter_id, reported_id, reason)
			 VALUES ($1, $2, $3)
			 ON CONFLICT DO NOTHING`,
			[viewerId, targetId, reason],
		);
		await recalculateFameRating(targetId);

		const updated = await buildPublicSocialProfile(viewerId, targetId);
		const body: ApiResponse<SocialActionResult> = {
			data: {
				success: true,
				message: 'Signalement enregistre.',
				profile: updated,
			},
		};
		res.status(200).json(body);
	} catch (err) {
		console.error(err);
		res.status(500).json({ error: 'Erreur interne du serveur' });
	}
});

socialRouter.get('/dashboard', async (req: AuthenticatedRequest, res: Response) => {
	try {
		const userId = req.userId!;

		const [visitorsRes, historyRes, connectionsRes, likersRes, likesRes, blockedRes] =
			await Promise.all([
				pool.query<ProfileSummary>(
					`SELECT DISTINCT ON (u.id)
						u.id, u.username, u.firstname, u.lastname, COALESCE(u.age, 18) AS age,
						COALESCE(u.fame_rating, 0)::float AS "fameRating", u.city,
						COALESCE(u.is_online, FALSE) AS "isOnline",
						u.last_connection AS "lastConnection",
						u.photos[1] AS "avatarPath",
						pv.created_at AS "createdAt"
					 FROM profile_views pv
					 JOIN users u ON u.id = pv.viewer_id
					 WHERE pv.viewed_id = $1
					   AND NOT EXISTS (
							SELECT 1 FROM user_blocks ub
							WHERE (ub.blocker_id = $1 AND ub.blocked_id = u.id)
							   OR (ub.blocker_id = u.id AND ub.blocked_id = $1)
					   )
					 ORDER BY u.id, pv.created_at DESC`,
					[userId],
				),
				pool.query<ProfileSummary>(
					`SELECT DISTINCT ON (u.id)
						u.id, u.username, u.firstname, u.lastname, COALESCE(u.age, 18) AS age,
						COALESCE(u.fame_rating, 0)::float AS "fameRating", u.city,
						COALESCE(u.is_online, FALSE) AS "isOnline",
						u.last_connection AS "lastConnection",
						u.photos[1] AS "avatarPath",
						pv.created_at AS "createdAt"
					 FROM profile_views pv
					 JOIN users u ON u.id = pv.viewed_id
					 WHERE pv.viewer_id = $1
					   AND NOT EXISTS (
							SELECT 1 FROM user_blocks ub
							WHERE (ub.blocker_id = $1 AND ub.blocked_id = u.id)
							   OR (ub.blocker_id = u.id AND ub.blocked_id = $1)
					   )
					 ORDER BY u.id, pv.created_at DESC`,
					[userId],
				),
				pool.query<ProfileSummary>(
					`SELECT
						u.id, u.username, u.firstname, u.lastname, COALESCE(u.age, 18) AS age,
						COALESCE(u.fame_rating, 0)::float AS "fameRating", u.city,
						COALESCE(u.is_online, FALSE) AS "isOnline",
						u.last_connection AS "lastConnection",
						u.photos[1] AS "avatarPath",
						l1.created_at AS "createdAt"
					 FROM profile_likes l1
					 JOIN profile_likes l2 ON l1.liker_id = l2.liked_id AND l1.liked_id = l2.liker_id
					 JOIN users u ON u.id = l1.liked_id
					 WHERE l1.liker_id = $1
					   AND NOT EXISTS (
							SELECT 1 FROM user_blocks ub
							WHERE (ub.blocker_id = $1 AND ub.blocked_id = u.id)
							   OR (ub.blocker_id = u.id AND ub.blocked_id = $1)
					   )
					 ORDER BY l1.created_at DESC`,
					[userId],
				),
				pool.query<ProfileSummary>(
					`SELECT
						u.id, u.username, u.firstname, u.lastname, COALESCE(u.age, 18) AS age,
						COALESCE(u.fame_rating, 0)::float AS "fameRating", u.city,
						COALESCE(u.is_online, FALSE) AS "isOnline",
						u.last_connection AS "lastConnection",
						u.photos[1] AS "avatarPath",
						pl.created_at AS "createdAt"
					 FROM profile_likes pl
					 JOIN users u ON u.id = pl.liker_id
					 WHERE pl.liked_id = $1
					   AND NOT EXISTS (
							SELECT 1 FROM user_blocks ub
							WHERE (ub.blocker_id = $1 AND ub.blocked_id = u.id)
							   OR (ub.blocker_id = u.id AND ub.blocked_id = $1)
					   )
					 ORDER BY pl.created_at DESC`,
					[userId],
				),
				pool.query<ProfileSummary>(
					`SELECT
						u.id, u.username, u.firstname, u.lastname, COALESCE(u.age, 18) AS age,
						COALESCE(u.fame_rating, 0)::float AS "fameRating", u.city,
						COALESCE(u.is_online, FALSE) AS "isOnline",
						u.last_connection AS "lastConnection",
						u.photos[1] AS "avatarPath",
						pl.created_at AS "createdAt"
					 FROM profile_likes pl
					 JOIN users u ON u.id = pl.liked_id
					 WHERE pl.liker_id = $1
					   AND NOT EXISTS (
							SELECT 1 FROM user_blocks ub
							WHERE (ub.blocker_id = $1 AND ub.blocked_id = u.id)
							   OR (ub.blocker_id = u.id AND ub.blocked_id = $1)
					   )
					 ORDER BY pl.created_at DESC`,
					[userId],
				),
				pool.query<ProfileSummary>(
					`SELECT
						u.id, u.username, u.firstname, u.lastname, COALESCE(u.age, 18) AS age,
						COALESCE(u.fame_rating, 0)::float AS "fameRating", u.city,
						FALSE AS "isOnline",
						NULL AS "lastConnection",
						u.photos[1] AS "avatarPath",
						ub.created_at AS "createdAt"
					 FROM user_blocks ub
					 JOIN users u ON u.id = ub.blocked_id
					 WHERE ub.blocker_id = $1
					 ORDER BY ub.created_at DESC`,
					[userId],
				),
			]);

		const dashboard: SocialDashboardData = {
			visitors: visitorsRes.rows,
			visitHistory: historyRes.rows,
			connections: connectionsRes.rows,
			likers: likersRes.rows,
			likes: likesRes.rows,
			blockedUsers: blockedRes.rows,
		};

		const body: ApiResponse<SocialDashboardData> = { data: dashboard };
		res.status(200).json(body);
	} catch (err) {
		console.error(err);
		res.status(500).json({ error: 'Erreur lors du chargement du tableau de bord' });
	}
});
