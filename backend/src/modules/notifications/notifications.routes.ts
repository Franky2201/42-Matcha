import { Router, type Response } from 'express';
import type {
	ApiResponse,
	NotificationItem,
	RealtimeSummary,
} from '@matcha/shared';
import { pool } from '../../db/pool.js';
import {
	requireAuth,
	type AuthenticatedRequest,
} from '../../middlewares/auth.middleware.js';

export const notificationsRouter = Router();

notificationsRouter.use(requireAuth);

notificationsRouter.get('/status', async (req: AuthenticatedRequest, res: Response) => {
	const userId = req.userId!;

	const [notifCountRes, msgCountRes, recentNotifsRes] = await Promise.all([
		pool.query<{ count: string }>(
			'SELECT COUNT(*)::text AS count FROM notifications WHERE user_id = $1 AND is_read = FALSE',
			[userId],
		),
		pool.query<{ count: string }>(
			'SELECT COUNT(*)::text AS count FROM messages WHERE receiver_id = $1 AND is_read = FALSE',
			[userId],
		),
		pool.query<NotificationItem>(
			`SELECT
				n.id,
				n.actor_id AS "actorId",
				COALESCE(u.firstname || ' ' || u.lastname, 'Matcha') AS "actorName",
				u.photos[1] AS "actorAvatar",
				n.type,
				n.message,
				n.is_read AS "isRead",
				n.created_at AS "createdAt"
			 FROM notifications n
			 LEFT JOIN users u ON u.id = n.actor_id
			 WHERE n.user_id = $1
			 ORDER BY n.created_at DESC
			 LIMIT 20`,
			[userId],
		),
	]);

	const summary: RealtimeSummary = {
		unreadNotificationsCount: Number(notifCountRes.rows[0]?.count ?? 0),
		unreadMessagesCount: Number(msgCountRes.rows[0]?.count ?? 0),
		recentNotifications: recentNotifsRes.rows,
	};

	const body: ApiResponse<RealtimeSummary> = { data: summary };
	res.status(200).json(body);
});

notificationsRouter.get('/', async (req: AuthenticatedRequest, res: Response) => {
	const userId = req.userId!;
	const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);

	const { rows } = await pool.query<NotificationItem>(
		`SELECT
			n.id,
			n.actor_id AS "actorId",
			COALESCE(u.firstname || ' ' || u.lastname, 'Matcha') AS "actorName",
			u.photos[1] AS "actorAvatar",
			n.type,
			n.message,
			n.is_read AS "isRead",
			n.created_at AS "createdAt"
		 FROM notifications n
		 LEFT JOIN users u ON u.id = n.actor_id
		 WHERE n.user_id = $1
		 ORDER BY n.created_at DESC
		 LIMIT $2`,
		[userId, limit],
	);

	const body: ApiResponse<NotificationItem[]> = { data: rows };
	res.status(200).json(body);
});

notificationsRouter.patch('/read-all', async (req: AuthenticatedRequest, res: Response) => {
	const userId = req.userId!;
	await pool.query(
		'UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE',
		[userId],
	);
	const body: ApiResponse<{ success: boolean }> = { data: { success: true } };
	res.status(200).json(body);
});

notificationsRouter.patch('/:id/read', async (req: AuthenticatedRequest, res: Response) => {
	const userId = req.userId!;
	const notifId = Number(req.params.id);
	if (Number.isInteger(notifId) && notifId > 0) {
		await pool.query(
			'UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2',
			[notifId, userId],
		);
	}
	const body: ApiResponse<{ success: boolean }> = { data: { success: true } };
	res.status(200).json(body);
});
