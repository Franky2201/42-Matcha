import type { Request, Response } from 'express';
import type { ApiResponse, AuthPayload, UserProfile } from '@matcha/shared';
import {
	AUTH_COOKIE_NAME,
	type AuthenticatedRequest,
} from '../../middlewares/auth.middleware.js';
import {
	AuthError,
	createGoogleOAuthState,
	getCurrentUser,
	getFortyTwoAuthUrl,
	getGoogleAuthUrl,
	getGoogleOAuthStateCookieName,
	loginUser,
	loginWithFortyTwoCode,
	loginWithGoogleCode,
	registerUser,
	requestPasswordReset,
	resetUserPassword,
	verifyUserEmail,
} from './auth.service.js';

function setAuthCookie(res: Response, token: string): void {
	res.cookie(AUTH_COOKIE_NAME, token, {
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env.NODE_ENV === 'production',
		maxAge: 7 * 24 * 60 * 60 * 1000,
	});
}

function handleError(res: Response, err: unknown): void {
	if (err instanceof AuthError) {
		const body: ApiResponse<never> = { error: err.message };
		res.status(err.statusCode).json(body);
		return;
	}
	const body: ApiResponse<never> = { error: 'Erreur interne du serveur' };
	res.status(500).json(body);
}

export async function registerHandler(req: Request, res: Response): Promise<void> {
	try {
		const payload = await registerUser(req.body);
		const body: ApiResponse<AuthPayload> = { data: payload };
		res.status(201).json(body);
	} catch (err) {
		handleError(res, err);
	}
}

export async function loginHandler(req: Request, res: Response): Promise<void> {
	try {
		const payload = await loginUser(req.body);
		setAuthCookie(res, payload.token);
		const body: ApiResponse<AuthPayload> = { data: payload };
		res.status(200).json(body);
	} catch (err) {
		handleError(res, err);
	}
}

export function logoutHandler(_req: Request, res: Response): void {
	res.clearCookie(AUTH_COOKIE_NAME);
	const body: ApiResponse<{ loggedOut: boolean }> = { data: { loggedOut: true } };
	res.status(200).json(body);
}

export async function meHandler(
	req: AuthenticatedRequest,
	res: Response,
): Promise<void> {
	try {
		if (!req.userId) {
			res.status(401).json({ error: 'Non authentifie' });
			return;
		}
		const user = await getCurrentUser(req.userId);
		const body: ApiResponse<UserProfile> = { data: user };
		res.status(200).json(body);
	} catch (err) {
		handleError(res, err);
	}
}

export async function verifyEmailHandler(req: Request, res: Response): Promise<void> {
	try {
		const result = await verifyUserEmail(req.body);
		const body: ApiResponse<{ message: string }> = { data: result };
		res.status(200).json(body);
	} catch (err) {
		handleError(res, err);
	}
}

export async function forgotPasswordHandler(req: Request, res: Response): Promise<void> {
	try {
		const result = await requestPasswordReset(req.body);
		const body: ApiResponse<{ message: string }> = { data: result };
		res.status(200).json(body);
	} catch (err) {
		handleError(res, err);
	}
}

export async function resetPasswordHandler(req: Request, res: Response): Promise<void> {
	try {
		const result = await resetUserPassword(req.body);
		const body: ApiResponse<{ message: string }> = { data: result };
		res.status(200).json(body);
	} catch (err) {
		handleError(res, err);
	}
}

export function fortyTwoLoginHandler(_req: Request, res: Response): void {
	try {
		const url = getFortyTwoAuthUrl();
		res.redirect(url);
	} catch (err) {
		handleError(res, err);
	}
}

export async function fortyTwoCallbackHandler(req: Request, res: Response): Promise<void> {
	const frontendPort = process.env.FRONTEND_PORT || '5173';
	const frontendUrl = `http://localhost:${frontendPort}`;
	const code = typeof req.query.code === 'string' ? req.query.code : '';

	if (!code) {
		res.redirect(`${frontendUrl}/login?oauth_error=missing_code`);
		return;
	}

	try {
		const payload = await loginWithFortyTwoCode(code);
		setAuthCookie(res, payload.token);
		res.redirect(`${frontendUrl}/?oauth=success`);
	} catch {
		res.redirect(`${frontendUrl}/login?oauth_error=failed`);
	}
}

function setGoogleStateCookie(res: Response, state: string): void {
	res.cookie(getGoogleOAuthStateCookieName(), state, {
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env.NODE_ENV === 'production' && process.env.HTTPS === 'true',
		path: '/api/auth/callback/google',
		maxAge: 10 * 60 * 1000,
	});
}

function clearGoogleStateCookie(res: Response): void {
	res.clearCookie(getGoogleOAuthStateCookieName(), {
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env.NODE_ENV === 'production' && process.env.HTTPS === 'true',
		path: '/api/auth/callback/google',
	});
}

export function googleLoginHandler(_req: Request, res: Response): void {
	try {
		const state = createGoogleOAuthState();
		setGoogleStateCookie(res, state);
		const url = getGoogleAuthUrl(state);
		res.redirect(url);
	} catch (err) {
		handleError(res, err);
	}
}

export async function googleCallbackHandler(req: Request, res: Response): Promise<void> {
	const frontendPort = process.env.FRONTEND_PORT || '5173';
	const frontendUrl = `http://localhost:${frontendPort}`;
	const code = typeof req.query.code === 'string' ? req.query.code : '';
	const state = typeof req.query.state === 'string' ? req.query.state : '';
	const storedState = req.cookies?.[getGoogleOAuthStateCookieName()];

	clearGoogleStateCookie(res);

	if (!code) {
		res.redirect(`${frontendUrl}/login?oauth_error=missing_code`);
		return;
	}

	if (!state || !storedState || state !== storedState) {
		res.redirect(`${frontendUrl}/login?oauth_error=invalid_state`);
		return;
	}

	try {
		const payload = await loginWithGoogleCode(code);
		setAuthCookie(res, payload.token);
		res.redirect(`${frontendUrl}/?oauth=success`);
	} catch (err) {
		console.error('Google OAuth callback error:', err);
		res.redirect(`${frontendUrl}/login?oauth_error=failed`);
	}
}
