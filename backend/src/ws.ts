import type { IncomingMessage } from 'node:http';
import type { Server } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import type { WsClientEvent, WsServerEvent } from '@matcha/shared';
import { pool } from './db/pool.js';
import { extractTokenFromCookieHeader } from './middlewares/auth.middleware.js';
import { verifyToken } from './modules/auth/auth.service.js';

const onlineSockets = new Map<number, Set<WebSocket>>();

function sendEvent(ws: WebSocket, event: WsServerEvent): void {
	if (ws.readyState === WebSocket.OPEN) {
		ws.send(JSON.stringify(event));
	}
}

export function emitToUser(userId: number, event: WsServerEvent): void {
	const sockets = onlineSockets.get(userId);
	if (!sockets) return;
	for (const client of sockets) {
		sendEvent(client, event);
	}
}

async function setUserOnlineStatus(userId: number, isOnline: boolean): Promise<void> {
	await pool.query(
		'UPDATE users SET is_online = $1, last_seen = NOW() WHERE id = $2',
		[isOnline, userId],
	);
}

function extractUserIdFromRequest(req: IncomingMessage): number | null {
	const cookieToken = extractTokenFromCookieHeader(req.headers.cookie);
	if (cookieToken) {
		return verifyToken(cookieToken);
	}

	const url = new URL(req.url || '', `http://${req.headers.host || 'localhost'}`);
	const queryToken = url.searchParams.get('token');
	if (queryToken) {
		return verifyToken(queryToken);
	}

	return null;
}

export function initWebSocket(server: Server): WebSocketServer {
	const wss = new WebSocketServer({ server, path: '/ws' });

	wss.on('connection', async (ws, req) => {
		const userId = extractUserIdFromRequest(req);
		if (!userId) {
			ws.close(4001, 'Unauthorized');
			return;
		}

		const existing = onlineSockets.get(userId) ?? new Set<WebSocket>();
		const wasOffline = existing.size === 0;
		existing.add(ws);
		onlineSockets.set(userId, existing);

		if (wasOffline) {
			await setUserOnlineStatus(userId, true);
		}

		ws.on('message', async (raw) => {
			try {
				const payload = JSON.parse(raw.toString()) as WsClientEvent;
				if (payload.type === 'chat:send') {
					const content = payload.content.trim();
					if (!content || content.length > 2000) return;

					const { rows } = await pool.query(
						`INSERT INTO messages (sender_id, receiver_id, content)
						 VALUES ($1, $2, $3)
						 RETURNING id, sender_id AS "senderId", receiver_id AS "receiverId", content, created_at AS "createdAt"`,
						[userId, payload.receiverId, content],
					);

					const message = rows[0];
					if (message) {
						emitToUser(userId, { type: 'chat:message', message });
						emitToUser(payload.receiverId, { type: 'chat:message', message });
					}
				}
			} catch {
				sendEvent(ws, { type: 'error', message: 'Invalid WebSocket payload' });
			}
		});

		ws.on('close', async () => {
			const sockets = onlineSockets.get(userId);
			if (!sockets) return;
			sockets.delete(ws);

			if (sockets.size === 0) {
				onlineSockets.delete(userId);
				await setUserOnlineStatus(userId, false);
			}
		});
	});

	return wss;
}
