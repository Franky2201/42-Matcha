import type { CookieOptions, Request, Response } from 'express';
import type { ApiResponse, AuthPayload, UserProfile } from '@matcha/shared';
import {
	AUTH_COOKIE_NAME,
	type AuthenticatedRequest,
} from '../../middlewares/auth.middleware.js';
import type { OAuthProvider } from './auth.repository.js';
import {
	AuthError,
	OAUTH_STATE_COOKIE_NAME,
	createOAuthState,
	getCurrentUser,
	getFrontendBaseUrl,
	getOAuthAuthorizationUrl,
	loginUser,
	loginWithOAuthCode,
	registerUser,
	requestPasswordReset,
	resetUserPassword,
	verifyUserEmail,
} from './auth.service.js';

const IS_SECURE_COOKIE =
	process.env.NODE_ENV === 'production' && process.env.HTTPS === 'true';

const AUTH_COOKIE_OPTIONS: CookieOptions = {
	httpOnly: true,
	sameSite: 'lax',
	secure: IS_SECURE_COOKIE,
	path: '/',
};

const OAUTH_STATE_COOKIE_OPTIONS: CookieOptions = {
	httpOnly: true,
	sameSite: 'lax',
	secure: IS_SECURE_COOKIE,
	path: '/api/auth/callback',
};

function setAuthCookie(res: Response, token: string): void {
	res.cookie(AUTH_COOKIE_NAME, token, {
		...AUTH_COOKIE_OPTIONS,
		maxAge: 7 * 24 * 60 * 60 * 1000,
	});
}

function sendSuccess<T>(res: Response, statusCode: number, data: T): void {
	const body: ApiResponse<T> = { data };
	res.status(statusCode).json(body);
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
		sendSuccess<AuthPayload>(res, 201, payload);
	} catch (err) {
		handleError(res, err);
	}
}

export async function loginHandler(req: Request, res: Response): Promise<void> {
	try {
		const payload = await loginUser(req.body);
		setAuthCookie(res, payload.token);
		sendSuccess<AuthPayload>(res, 200, payload);
	} catch (err) {
		handleError(res, err);
	}
}

export function logoutHandler(_req: Request, res: Response): void {
	res.clearCookie(AUTH_COOKIE_NAME, AUTH_COOKIE_OPTIONS);
	sendSuccess(res, 200, { loggedOut: true });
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
		sendSuccess<UserProfile>(res, 200, user);
	} catch (err) {
		handleError(res, err);
	}
}

export async function verifyEmailHandler(req: Request, res: Response): Promise<void> {
	try {
		const result = await verifyUserEmail(req.body);
		sendSuccess(res, 200, result);
	} catch (err) {
		handleError(res, err);
	}
}

export async function forgotPasswordHandler(req: Request, res: Response): Promise<void> {
	try {
		const result = await requestPasswordReset(req.body);
		sendSuccess(res, 200, result);
	} catch (err) {
		handleError(res, err);
	}
}

export async function resetPasswordHandler(req: Request, res: Response): Promise<void> {
	try {
		const result = await resetUserPassword(req.body);
		sendSuccess(res, 200, result);
	} catch (err) {
		handleError(res, err);
	}
}

export function createOAuthLoginHandler(provider: OAuthProvider) {
	return (_req: Request, res: Response): void => {
		try {
			const state = createOAuthState();
			const url = getOAuthAuthorizationUrl(provider, state);
			res.cookie(OAUTH_STATE_COOKIE_NAME, state, {
				...OAUTH_STATE_COOKIE_OPTIONS,
				maxAge: 10 * 60 * 1000,
			});
			res.redirect(url);
		} catch (err) {
			handleError(res, err);
		}
	};
}

export function createOAuthCallbackHandler(provider: OAuthProvider) {
	return async (req: Request, res: Response): Promise<void> => {
		const frontendUrl = getFrontendBaseUrl();
		const code = typeof req.query.code === 'string' ? req.query.code : '';
		const state = typeof req.query.state === 'string' ? req.query.state : '';
		const storedState = req.cookies?.[OAUTH_STATE_COOKIE_NAME];

		res.clearCookie(OAUTH_STATE_COOKIE_NAME, OAUTH_STATE_COOKIE_OPTIONS);

		if (!code) {
			res.redirect(`${frontendUrl}/login?oauth_error=missing_code`);
			return;
		}

		if (!state || !storedState || state !== storedState) {
			res.redirect(`${frontendUrl}/login?oauth_error=invalid_state`);
			return;
		}

		try {
			const payload = await loginWithOAuthCode(provider, code);
			setAuthCookie(res, payload.token);
			res.redirect(`${frontendUrl}/?oauth=success`);
		} catch (err) {
			console.error(`${provider} OAuth callback error:`, err);
			res.redirect(`${frontendUrl}/login?oauth_error=failed`);
		}
	};
}
