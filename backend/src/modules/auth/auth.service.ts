import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
	forgotPasswordSchema,
	loginSchema,
	registerSchema,
	resetPasswordSchema,
	verifyEmailSchema,
	type AuthPayload,
	type UserProfile,
} from '@matcha/shared';
import { sendMail } from '../../utils/mailer.js';
import {
	createUser,
	findUserByEmail,
	findUserById,
	findUserByUsername,
	findUserForLogin,
	findUserForOAuth,
	mapRowToUserProfile,
	markUserAsVerified,
	updateUserPassword,
	upsertOAuthUser,
	type OAuthProvider,
	type PublicUserRow,
} from './auth.repository.js';

export const OAUTH_STATE_COOKIE_NAME = 'matcha_oauth_state';
const MAX_PASSWORD_BYTES = 72;
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const AVATAR_MIME_TO_EXT: Record<string, string> = {
	'image/jpeg': 'jpg',
	'image/jpg': 'jpg',
	'image/png': 'png',
	'image/webp': 'webp',
};

export class AuthError extends Error {
	statusCode: number;

	constructor(message: string, statusCode = 400) {
		super(message);
		this.statusCode = statusCode;
	}
}

interface JwtPayload {
	sub: number;
	purpose?: 'auth' | 'verify-email' | 'reset-password';
}

interface OAuthProviderConfig {
	label: string;
	clientId: string;
	clientSecret: string;
	redirectUri: string;
	authUrl: string;
	tokenUrl: string;
	userInfoUrl: string;
	scope: string;
	extraAuthParams?: Record<string, string>;
}

interface NormalizedOAuthProfile {
	providerId: string | null;
	email: string;
	emailVerified: boolean;
	usernameBase: string;
	firstname: string;
	lastname: string;
	avatarUrl: string | null;
}

function getJwtSecret(): string {
	const secret = process.env.JWT_SECRET_KEY;
	if (!secret) {
		throw new Error('JWT_SECRET_KEY is missing in environment');
	}
	return secret;
}

export function getFrontendBaseUrl(): string {
	if (process.env.FRONTEND_URL) {
		return process.env.FRONTEND_URL.replace(/\/+$/, '');
	}
	const port = process.env.FRONTEND_PORT || '5173';
	return `http://localhost:${port}`;
}

function signToken(
	userId: number,
	purpose: JwtPayload['purpose'] = 'auth',
	expiresIn: jwt.SignOptions['expiresIn'] = '7d',
): string {
	return jwt.sign({ sub: userId, purpose } satisfies JwtPayload, getJwtSecret(), {
		expiresIn,
	});
}

function issueAuthPayload(row: PublicUserRow): AuthPayload {
	const user = mapRowToUserProfile(row);
	const token = signToken(user.id, 'auth', '7d');
	return { token, user };
}

export function verifyToken(
	token: string,
	expectedPurpose: JwtPayload['purpose'] = 'auth',
): number | null {
	try {
		const decoded = jwt.verify(token, getJwtSecret()) as unknown as JwtPayload;
		if (!decoded || typeof decoded.sub !== 'number') return null;
		const tokenPurpose = decoded.purpose ?? 'auth';
		if (tokenPurpose !== expectedPurpose) return null;
		return decoded.sub;
	} catch {
		return null;
	}
}

export async function registerUser(rawInput: unknown): Promise<AuthPayload> {
	const parsed = registerSchema.safeParse(rawInput);
	if (!parsed.success) {
		throw new AuthError("Donnees d'inscription invalides", 400);
	}

	const data = parsed.data;
	if (Buffer.byteLength(data.password, 'utf8') > MAX_PASSWORD_BYTES) {
		throw new AuthError('Le mot de passe ne doit pas depasser 72 octets', 400);
	}

	if (await findUserByEmail(data.email)) {
		throw new AuthError('Cet email est deja utilise', 409);
	}

	if (await findUserByUsername(data.username)) {
		throw new AuthError("Ce nom d'utilisateur est deja utilise", 409);
	}

	const passwordHash = await bcrypt.hash(data.password, 10);
	const createdRow = await createUser({
		email: data.email.toLowerCase(),
		username: data.username,
		passwordHash,
		firstname: data.firstname,
		lastname: data.lastname,
		age: data.age,
		gender: data.gender,
		preference: data.preference,
		gdprConsent: data.gdprConsent,
	});

	const payload = issueAuthPayload(createdRow);
	const verifyTokenStr = signToken(payload.user.id, 'verify-email', '24h');
	const verifyUrl = `${getFrontendBaseUrl()}/verify-email?token=${encodeURIComponent(verifyTokenStr)}`;

	await sendMail({
		to: payload.user.email,
		subject: 'Matcha - Confirmez votre adresse email',
		html: `<p>Bienvenue sur Matcha, ${payload.user.firstname} !</p><p><a href="${verifyUrl}">Cliquez ici pour activer votre compte</a></p>`,
	});

	return payload;
}

export async function loginUser(rawInput: unknown): Promise<AuthPayload> {
	const parsed = loginSchema.safeParse(rawInput);
	if (!parsed.success) {
		throw new AuthError("Nom d'utilisateur ou mot de passe invalide", 400);
	}

	const { username, password } = parsed.data;
	const row = await findUserForLogin(username);
	if (!row || !row.password_hash || Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
		throw new AuthError('Identifiants incorrects', 401);
	}

	const validPassword = await bcrypt.compare(password, row.password_hash);
	if (!validPassword) {
		throw new AuthError('Identifiants incorrects', 401);
	}

	if (!row.is_verified) {
		throw new AuthError('Veuillez verifier votre adresse email avant de vous connecter', 403);
	}

	return issueAuthPayload(row);
}

export async function getCurrentUser(userId: number): Promise<UserProfile> {
	const row = await findUserById(userId);
	if (!row) {
		throw new AuthError('Utilisateur introuvable', 404);
	}
	return mapRowToUserProfile(row);
}

export async function verifyUserEmail(rawInput: unknown): Promise<{ message: string }> {
	const parsed = verifyEmailSchema.safeParse(rawInput);
	if (!parsed.success) {
		throw new AuthError('Jeton de verification manquant', 400);
	}

	const userId = verifyToken(parsed.data.token, 'verify-email');
	if (!userId) {
		throw new AuthError('Lien de verification invalide ou expire', 400);
	}

	const updated = await markUserAsVerified(userId);
	if (!updated) {
		throw new AuthError('Utilisateur introuvable', 404);
	}

	return { message: 'Votre compte a ete verifie avec succes.' };
}

export async function requestPasswordReset(rawInput: unknown): Promise<{ message: string }> {
	const parsed = forgotPasswordSchema.safeParse(rawInput);
	if (!parsed.success) {
		throw new AuthError('Adresse email invalide', 400);
	}

	const user = await findUserByEmail(parsed.data.email);
	if (user) {
		const resetToken = signToken(user.id, 'reset-password', '1h');
		const resetUrl = `${getFrontendBaseUrl()}/reset-password?token=${encodeURIComponent(resetToken)}`;

		await sendMail({
			to: user.email,
			subject: 'Matcha - Reinitialisation de votre mot de passe',
			html: `<p>Bonjour ${user.firstname},</p><p><a href="${resetUrl}">Cliquez ici pour reinitialiser votre mot de passe</a> (valide 1 heure).</p>`,
		});
	}

	return {
		message: 'Si un compte correspond a cet email, un lien de reinitialisation a ete envoye.',
	};
}

export async function resetUserPassword(rawInput: unknown): Promise<{ message: string }> {
	const parsed = resetPasswordSchema.safeParse(rawInput);
	if (!parsed.success) {
		throw new AuthError('Donnees de reinitialisation invalides', 400);
	}
	if (Buffer.byteLength(parsed.data.newPassword, 'utf8') > MAX_PASSWORD_BYTES) {
		throw new AuthError('Le mot de passe ne doit pas depasser 72 octets', 400);
	}

	const userId = verifyToken(parsed.data.token, 'reset-password');
	if (!userId) {
		throw new AuthError('Lien de reinitialisation invalide ou expire', 400);
	}

	const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
	const updated = await updateUserPassword(userId, passwordHash);
	if (!updated) {
		throw new AuthError('Utilisateur introuvable', 404);
	}

	return { message: 'Mot de passe reinitialise avec succes.' };
}

export function createOAuthState(): string {
	return crypto.randomBytes(24).toString('hex');
}

function getOAuthProviderConfig(provider: OAuthProvider): OAuthProviderConfig {
	if (provider === 'google') {
		const clientId = process.env.GOOGLE_CLIENT_ID;
		const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
		const redirectUri = process.env.GOOGLE_REDIRECT_URI;
		if (!clientId || !clientSecret || !redirectUri) {
			throw new AuthError('Configuration OAuth Google manquante sur le serveur', 500);
		}
		return {
			label: 'Google',
			clientId,
			clientSecret,
			redirectUri,
			authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
			tokenUrl: 'https://oauth2.googleapis.com/token',
			userInfoUrl: 'https://openidconnect.googleapis.com/v1/userinfo',
			scope: 'openid email profile',
			extraAuthParams: { prompt: 'select_account' },
		};
	}

	const clientId = process.env.INTRA42_CLIENT_ID;
	const clientSecret = process.env.INTRA42_CLIENT_SECRET;
	const redirectUri = process.env.INTRA42_REDIRECT_URI;
	if (!clientId || !clientSecret || !redirectUri) {
		throw new AuthError('Configuration OAuth 42 manquante sur le serveur', 500);
	}
	return {
		label: '42',
		clientId,
		clientSecret,
		redirectUri,
		authUrl: 'https://api.intra.42.fr/oauth/authorize',
		tokenUrl: 'https://api.intra.42.fr/oauth/token',
		userInfoUrl: 'https://api.intra.42.fr/v2/me',
		scope: 'public',
	};
}

export function getOAuthAuthorizationUrl(provider: OAuthProvider, state: string): string {
	const config = getOAuthProviderConfig(provider);
	const params = new URLSearchParams({
		client_id: config.clientId,
		redirect_uri: config.redirectUri,
		response_type: 'code',
		scope: config.scope,
		state,
		...(config.extraAuthParams ?? {}),
	});
	return `${config.authUrl}?${params.toString()}`;
}

async function exchangeOAuthAccessToken(
	config: OAuthProviderConfig,
	code: string,
): Promise<string> {
	const tokenRes = await fetch(config.tokenUrl, {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams({
			grant_type: 'authorization_code',
			client_id: config.clientId,
			client_secret: config.clientSecret,
			code,
			redirect_uri: config.redirectUri,
		}),
	});

	if (!tokenRes.ok) {
		const details = await tokenRes.text();
		console.error(`${config.label} token exchange failed:`, tokenRes.status, details);
		throw new AuthError(`Echec de l'echange du code OAuth ${config.label}`, 401);
	}

	const tokenJson = (await tokenRes.json()) as { access_token?: string };
	if (!tokenJson.access_token) {
		throw new AuthError(`Jeton OAuth ${config.label} manquant`, 401);
	}
	return tokenJson.access_token;
}

async function fetchOAuthProfile(
	provider: OAuthProvider,
	config: OAuthProviderConfig,
	accessToken: string,
): Promise<NormalizedOAuthProfile> {
	const profileRes = await fetch(config.userInfoUrl, {
		headers: { Authorization: `Bearer ${accessToken}` },
	});

	if (!profileRes.ok) {
		const details = await profileRes.text();
		console.error(`${config.label} userinfo failed:`, profileRes.status, details);
		throw new AuthError(`Impossible de recuperer le profil ${config.label}`, 401);
	}

	if (provider === 'google') {
		const googleUser = (await profileRes.json()) as {
			sub?: string;
			email?: string;
			email_verified?: boolean;
			given_name?: string;
			family_name?: string;
			name?: string;
			picture?: string | null;
		};

		if (!googleUser.sub || !googleUser.email) {
			throw new AuthError('Profil Google incomplet', 400);
		}

		const fallbackName = googleUser.name?.trim() || googleUser.email.split('@')[0];
		return {
			providerId: googleUser.sub,
			email: googleUser.email,
			emailVerified: Boolean(googleUser.email_verified),
			usernameBase: googleUser.email.split('@')[0],
			firstname: googleUser.given_name?.trim() || fallbackName,
			lastname: googleUser.family_name?.trim() || 'Google',
			avatarUrl: googleUser.picture ?? null,
		};
	}

	const intraUser = (await profileRes.json()) as {
		id?: number;
		email?: string;
		login?: string;
		first_name?: string;
		last_name?: string;
		image?: { link?: string | null };
	};

	if (!intraUser.email || !intraUser.login) {
		throw new AuthError('Profil 42 incomplet', 400);
	}

	return {
		providerId: intraUser.id !== undefined ? String(intraUser.id) : null,
		email: intraUser.email,
		emailVerified: true,
		usernameBase: intraUser.login,
		firstname: intraUser.first_name?.trim() || intraUser.login,
		lastname: intraUser.last_name?.trim() || '42',
		avatarUrl: intraUser.image?.link ?? null,
	};
}

async function downloadOAuthAvatar(
	provider: OAuthProvider,
	imageUrl: string | null,
	accessToken?: string,
): Promise<string | null> {
	if (!imageUrl) return null;

	try {
		let res = await fetch(imageUrl);
		if (!res.ok && accessToken) {
			res = await fetch(imageUrl, {
				headers: { Authorization: `Bearer ${accessToken}` },
			});
		}
		if (!res.ok) return null;

		const contentType = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
		const ext = AVATAR_MIME_TO_EXT[contentType] ?? 'jpg';
		const buffer = Buffer.from(await res.arrayBuffer());
		if (buffer.byteLength === 0 || buffer.byteLength > MAX_AVATAR_BYTES) {
			return null;
		}

		const uploadsDir = path.resolve(process.cwd(), 'uploads');
		await fs.mkdir(uploadsDir, { recursive: true });

		const prefix = provider === '42' ? 'oauth42' : 'oauth_google';
		const filename = `${prefix}_${crypto.randomUUID()}.${ext}`;
		await fs.writeFile(path.join(uploadsDir, filename), buffer);

		return `/uploads/${filename}`;
	} catch (err) {
		console.error(`${provider} avatar download failed:`, err);
		return null;
	}
}

export async function loginWithOAuthCode(
	provider: OAuthProvider,
	code: string,
): Promise<AuthPayload> {
	const config = getOAuthProviderConfig(provider);
	const accessToken = await exchangeOAuthAccessToken(config, code);
	const profile = await fetchOAuthProfile(provider, config, accessToken);

	const existingUser = await findUserForOAuth(
		provider,
		profile.providerId,
		profile.email,
	);
	const hasPhotos = Boolean(existingUser?.photos && existingUser.photos.length > 0);
	const localAvatar = hasPhotos
		? null
		: await downloadOAuthAvatar(
				provider,
				profile.avatarUrl,
				provider === '42' ? accessToken : undefined,
			);

	const userRow = await upsertOAuthUser({
		provider,
		providerId: profile.providerId,
		email: profile.email,
		emailVerified: profile.emailVerified,
		usernameBase: profile.usernameBase,
		firstname: profile.firstname,
		lastname: profile.lastname,
		avatarUrl: localAvatar,
		existingUser,
	});

	return issueAuthPayload(userRow);
}
