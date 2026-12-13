import { Router, type Response } from 'express';
import type { ApiResponse, ChatMessage, ConversationSummary } from '@matcha/shared';
import { pool } from '../../db/pool.js';
import {
	requireAuth,
	type AuthenticatedRequest,
} from '../../middlewares/auth.middleware.js';
import { emitToUser } from '../../ws.js';

export const chatRouter = Router();

chatRouter.use(requireAuth);

async function areUsersConnected(userA: number, userB: number): Promise<boolean> {
	const { rows } = await pool.query<{ connected: boolean }>(
		`SELECT (
			EXISTS(SELECT 1 FROM profile_likes WHERE liker_id = $1 AND liked_id = $2)
			AND EXISTS(SELECT 1 FROM profile_likes WHERE liker_id = $2 AND liked_id = $1)
			AND NOT EXISTS(
				SELECT 1 FROM user_blocks
				WHERE (blocker_id = $1 AND blocked_id = $2)
				   OR (blocker_id = $2 AND blocked_id = $1)
			)
		) AS connected`,
		[userA, userB],
	);
	return Boolean(rows[0]?.connected);
}

chatRouter.get('/conversations', async (req: AuthenticatedRequest, res: Response) => {
	try {
		const userId = req.userId!;
		const { rows } = await pool.query<ConversationSummary>(
			`SELECT
				u.id AS "userId",
				u.username,
				u.firstname,
				u.lastname,
				COALESCE(u.age, 18) AS age,
				COALESCE(u.fame_rating, 0)::float AS "fameRating",
				u.city,
				COALESCE(u.is_online, FALSE) AS "isOnline",
				u.last_connection AS "lastConnection",
				u.photos[1] AS "avatarPath",
				lm.content AS "lastMessage",
				lm.sender_id AS "lastMessageSenderId",
				lm.created_at AS "lastMessageAt",
				(
					SELECT COUNT(*)::int FROM messages m2
					WHERE m2.sender_id = u.id AND m2.receiver_id = $1 AND m2.is_read = FALSE
				) AS "unreadCount"
			 FROM profile_likes l1
			 JOIN profile_likes l2 ON l1.liker_id = l2.liked_id AND l1.liked_id = l2.liker_id
			 JOIN users u ON u.id = l1.liked_id
			 LEFT JOIN LATERAL (
				SELECT content, sender_id, created_at
				FROM messages m
				WHERE (m.sender_id = $1 AND m.receiver_id = u.id)
				   OR (m.sender_id = u.id AND m.receiver_id = $1)
				ORDER BY m.created_at DESC
				LIMIT 1
			 ) lm ON TRUE
			 WHERE l1.liker_id = $1
			   AND NOT EXISTS (
					SELECT 1 FROM user_blocks ub
					WHERE (ub.blocker_id = $1 AND ub.blocked_id = u.id)
					   OR (ub.blocker_id = u.id AND ub.blocked_id = $1)
			   )
			 ORDER BY COALESCE(lm.created_at, l1.created_at) DESC`,
			[userId],
		);

		const body: ApiResponse<ConversationSummary[]> = { data: rows };
		res.status(200).json(body);
	} catch (err) {
		console.error(err);
		res.status(500).json({ error: 'Erreur lors du chargement des conversations' });
	}
});

chatRouter.get('/messages/:userId', async (req: AuthenticatedRequest, res: Response) => {
	try {
		const userId = req.userId!;
		const partnerId = Number(req.params.userId);
		if (!Number.isInteger(partnerId) || partnerId <= 0) {
			res.status(400).json({ error: 'Identifiant utilisateur invalide' });
			return;
		}

		const { rows } = await pool.query<ChatMessage>(
			`SELECT
				id,
				sender_id AS "senderId",
				receiver_id AS "receiverId",
				content,
				is_read AS "isRead",
				created_at AS "createdAt"
			 FROM messages
			 WHERE (sender_id = $1 AND receiver_id = $2)
			    OR (sender_id = $2 AND receiver_id = $1)
			 ORDER BY created_at ASC`,
			[userId, partnerId],
		);

		const body: ApiResponse<ChatMessage[]> = { data: rows };
		res.status(200).json(body);
	} catch (err) {
		console.error(err);
		res.status(500).json({ error: 'Erreur lors du chargement des messages' });
	}
});

chatRouter.post('/messages/:userId', async (req: AuthenticatedRequest, res: Response) => {
	try {
		const userId = req.userId!;
		const partnerId = Number(req.params.userId);
		const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';

		if (!Number.isInteger(partnerId) || partnerId <= 0 || !content || content.length > 2000) {
			res.status(400).json({ error: 'Message invalide' });
			return;
		}

		const connected = await areUsersConnected(userId, partnerId);
		if (!connected) {
			res.status(403).json({ error: 'Vous devez avoir matche avec cet utilisateur' });
			return;
		}

		const { rows } = await pool.query<ChatMessage>(
			`INSERT INTO messages (sender_id, receiver_id, content)
			 VALUES ($1, $2, $3)
			 RETURNING
				id,
				sender_id AS "senderId",
				receiver_id AS "receiverId",
				content,
				is_read AS "isRead",
				created_at AS "createdAt"`,
			[userId, partnerId, content],
		);

		const message = rows[0];
		const senderRes = await pool.query<{ firstname: string; lastname: string }>(
			'SELECT firstname, lastname FROM users WHERE id = $1 LIMIT 1',
			[userId],
		);
		const senderName = senderRes.rows[0]
			? `${senderRes.rows[0].firstname} ${senderRes.rows[0].lastname}`
			: 'Un match';

		await pool.query(
			`INSERT INTO notifications (user_id, actor_id, type, message)
			 VALUES ($1, $2, 'message', $3)`,
			[partnerId, userId, `${senderName} vous a envoye un message.`],
		);

		emitToUser(userId, { type: 'chat:message', message });
		emitToUser(partnerId, { type: 'chat:message', message });

		const body: ApiResponse<ChatMessage> = { data: message };
		res.status(201).json(body);
	} catch (err) {
		console.error(err);
		res.status(500).json({ error: "Erreur lors de l'envoi du message" });
	}
});

chatRouter.patch('/messages/:userId/read', async (req: AuthenticatedRequest, res: Response) => {
	try {
		const userId = req.userId!;
		const partnerId = Number(req.params.userId);
		if (Number.isInteger(partnerId) && partnerId > 0) {
			await pool.query(
				`UPDATE messages
				 SET is_read = TRUE
				 WHERE sender_id = $1 AND receiver_id = $2 AND is_read = FALSE`,
				[partnerId, userId],
			);
		}
		const body: ApiResponse<{ success: boolean }> = { data: { success: true } };
		res.status(200).json(body);
	} catch (err) {
		console.error(err);
		res.status(500).json({ error: 'Erreur interne du serveur' });
	}
});
