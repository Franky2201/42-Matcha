import type { NextFunction, Request, Response } from 'express';
import { verifyToken } from '../modules/auth/auth.service.js';

export const AUTH_COOKIE_NAME = 'matcha_token';

export interface AuthenticatedRequest extends Request {
	userId?: number;
}

export function extractTokenFromCookieHeader(cookieHeader?: string): string | null {
	if (!cookieHeader) return null;
	const prefix = `${AUTH_COOKIE_NAME}=`;
	for (const part of cookieHeader.split(';')) {
		const trimmed = part.trim();
		if (trimmed.startsWith(prefix)) {
			const value = trimmed.slice(prefix.length).trim();
			return value.length > 0 ? decodeURIComponent(value) : null;
		}
	}
	return null;
}

export function extractToken(req: Request): string | null {
	const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
	if (typeof cookieToken === 'string' && cookieToken.length > 0) {
		return cookieToken;
	}

	const headerCookieToken = extractTokenFromCookieHeader(req.headers.cookie);
	if (headerCookieToken) {
		return headerCookieToken;
	}

	const authHeader = req.headers.authorization;
	if (authHeader && authHeader.startsWith('Bearer ')) {
		return authHeader.slice(7).trim();
	}

	return null;
}

export function requireAuth(
	req: AuthenticatedRequest,
	res: Response,
	next: NextFunction,
): void {
	const token = extractToken(req);
	if (!token) {
		res.status(401).json({ error: 'Non authentifie' });
		return;
	}

	const userId = verifyToken(token);
	if (!userId) {
		res.status(401).json({ error: 'Token invalide ou expire' });
		return;
	}

	req.userId = userId;
	next();
}
