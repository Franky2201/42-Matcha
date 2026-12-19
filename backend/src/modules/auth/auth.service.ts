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
	findOrCreateOAuthUser,
	findUserByEmail,
	findUserById,
	findUserByUsername,
	findUserForLogin,
	mapRowToUserProfile,
	markUserAsVerified,
	updateUserPassword,
	findOrCreateGoogleUser,
} from './auth.repository.js';

const GOOGLE_OAUTH_STATE_COOKIE = 'matcha_google_oauth_state';
const AVATAR_MIME_TO_EXT: Record<string, string> = {
	'image/jpeg': 'jpg',
	'image/jpg': 'jpg',
	'image/png': 'png',
	'image/webp': 'webp',
};

export function createGoogleOAuthState(): string {
	return crypto.randomBytes(24).toString('hex');
}

export function getGoogleOAuthStateCookieName(): string {
	return GOOGLE_OAUTH_STATE_COOKIE;
}

export function getGoogleAuthUrl(state: string): string {
	const clientId = process.env.GOOGLE_CLIENT_ID;
	const redirectUri = process.env.GOOGLE_REDIRECT_URI;
	if (!clientId || !redirectUri) {
		throw new AuthError('Configuration OAuth Google manquante sur le serveur', 500);
	}

	const params = new URLSearchParams({
		client_id: clientId,
		redirect_uri: redirectUri,
		response_type: 'code',
		scope: 'openid email profile',
		state,
		prompt: 'select_account',
	});

	return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

async function downloadGoogleAvatar(imageUrl: string | null | undefined): Promise<string | null> {
	if (!imageUrl) return null;

	try {
		const res = await fetch(imageUrl);
		if (!res.ok) return null;

		const contentType = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
		const ext = AVATAR_MIME_TO_EXT[contentType] ?? 'jpg';
		const buffer = Buffer.from(await res.arrayBuffer());
		if (buffer.byteLength === 0 || buffer.byteLength > 5 * 1024 * 1024) {
			return null;
		}

		const uploadsDir = path.resolve(process.cwd(), 'uploads');
		await fs.mkdir(uploadsDir, { recursive: true });

		const filename = `oauth_google_${crypto.randomUUID()}.${ext}`;
		await fs.writeFile(path.join(uploadsDir, filename), buffer);

		return `/uploads/${filename}`;
	} catch (err) {
		console.error('Google avatar download failed:', err);
		return null;
	}
}

export async function loginWithGoogleCode(code: string): Promise<AuthPayload> {
	const clientId = process.env.GOOGLE_CLIENT_ID;
	const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
	const redirectUri = process.env.GOOGLE_REDIRECT_URI;
	if (!clientId || !clientSecret || !redirectUri) {
		throw new AuthError('Configuration OAuth Google manquante sur le serveur', 500);
	}

	const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams({
			grant_type: 'authorization_code',
			client_id: clientId,
			client_secret: clientSecret,
			code,
			redirect_uri: redirectUri,
		}),
	});

	if (!tokenRes.ok) {
		const details = await tokenRes.text();
		console.error('Google token exchange failed:', tokenRes.status, details);
		throw new AuthError("Echec de l'echange du code OAuth Google", 401);
	}

	const tokenJson = (await tokenRes.json()) as { access_token?: string };
	if (!tokenJson.access_token) {
		throw new AuthError('Jeton OAuth Google manquant', 401);
	}

	const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
		headers: { Authorization: `Bearer ${tokenJson.access_token}` },
	});

	if (!profileRes.ok) {
		const details = await profileRes.text();
		console.error('Google userinfo failed:', profileRes.status, details);
		throw new AuthError('Impossible de recuperer le profil Google', 401);
	}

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

	const localAvatar = await downloadGoogleAvatar(googleUser.picture);
	const fallbackName = googleUser.name?.trim() || googleUser.email.split('@')[0];
	const firstname = googleUser.given_name?.trim() || fallbackName;
	const lastname = googleUser.family_name?.trim() || 'Google';

	const userRow = await findOrCreateGoogleUser({
		googleId: googleUser.sub,
		email: googleUser.email,
		emailVerified: Boolean(googleUser.email_verified),
		firstname,
		lastname,
		avatarUrl: localAvatar,
	});

	const user = mapRowToUserProfile(userRow);
	const token = signToken(user.id, 'auth', '7d');
	return { token, user };
}

async function downloadFortyTwoAvatar(
	imageUrl: string | null | undefined,
	accessToken: string,
): Promise<string | null> {
	if (!imageUrl) return null;

	try {
		let res = await fetch(imageUrl);
		if (!res.ok) {
			res = await fetch(imageUrl, {
				headers: { Authorization: `Bearer ${accessToken}` },
			});
		}
		if (!res.ok) return null;

		const contentType = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
		const ext = AVATAR_MIME_TO_EXT[contentType] ?? 'jpg';
		const buffer = Buffer.from(await res.arrayBuffer());
		if (buffer.byteLength === 0 || buffer.byteLength > 5 * 1024 * 1024) {
			return null;
		}

		const uploadsDir = path.resolve(process.cwd(), 'uploads');
		await fs.mkdir(uploadsDir, { recursive: true });

		const filename = `oauth42_${crypto.randomUUID()}.${ext}`;
		await fs.writeFile(path.join(uploadsDir, filename), buffer);

		return `/uploads/${filename}`;
	} catch (err) {
		console.error('42 avatar download failed:', err);
		return null;
	}
}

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

function getJwtSecret(): string {
	const secret = process.env.JWT_SECRET_KEY;
	if (!secret) {
		throw new Error('JWT_SECRET_KEY is missing in environment');
	}
	return secret;
}

function getFrontendBaseUrl(): string {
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
	const existingEmail = await findUserByEmail(data.email);
	if (existingEmail) {
		throw new AuthError('Cet email est deja utilise', 409);
	}

	const existingUsername = await findUserByUsername(data.username);
	if (existingUsername) {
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

	const user = mapRowToUserProfile(createdRow);
	const verifyTokenStr = signToken(user.id, 'verify-email', '24h');
	const verifyUrl = `${getFrontendBaseUrl()}/verify-email?token=${encodeURIComponent(verifyTokenStr)}`;

	await sendMail({
		to: user.email,
		subject: 'Matcha - Confirmez votre adresse email',
		html: `<p>Bienvenue sur Matcha, ${user.firstname} !</p><p><a href="${verifyUrl}">Cliquez ici pour activer votre compte</a></p>`,
	});

	const token = signToken(user.id, 'auth', '7d');
	return { token, user };
}

export async function loginUser(rawInput: unknown): Promise<AuthPayload> {
	const parsed = loginSchema.safeParse(rawInput);
	if (!parsed.success) {
		throw new AuthError("Nom d'utilisateur ou mot de passe invalide", 400);
	}

	const { username, password } = parsed.data;
	const row = await findUserForLogin(username);
	if (!row || !row.password_hash) {
		throw new AuthError('Identifiants incorrects', 401);
	}

	const validPassword = await bcrypt.compare(password, row.password_hash);
	if (!validPassword) {
		throw new AuthError('Identifiants incorrects', 401);
	}

	if (!row.is_verified) {
		throw new AuthError('Veuillez verifier votre adresse email avant de vous connecter', 403);
	}

	const user = mapRowToUserProfile(row);
	const token = signToken(user.id, 'auth', '7d');
	return { token, user };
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

export function getFortyTwoAuthUrl(): string {
	const clientId = process.env.INTRA42_CLIENT_ID;
	const redirectUri = process.env.INTRA42_REDIRECT_URI;
	if (!clientId || !redirectUri) {
		throw new AuthError('Configuration OAuth 42 manquante sur le serveur', 500);
	}

	const params = new URLSearchParams({
		client_id: clientId,
		redirect_uri: redirectUri,
		response_type: 'code',
		scope: 'public',
	});

	return `https://api.intra.42.fr/oauth/authorize?${params.toString()}`;
}

export async function loginWithFortyTwoCode(code: string): Promise<AuthPayload> {
	const clientId = process.env.INTRA42_CLIENT_ID;
	const clientSecret = process.env.INTRA42_CLIENT_SECRET;
	const redirectUri = process.env.INTRA42_REDIRECT_URI;
	if (!clientId || !clientSecret || !redirectUri) {
		throw new AuthError('Configuration OAuth 42 manquante sur le serveur', 500);
	}

	const tokenRes = await fetch('https://api.intra.42.fr/oauth/token', {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams({
			grant_type: 'authorization_code',
			client_id: clientId,
			client_secret: clientSecret,
			code,
			redirect_uri: redirectUri,
		}),
	});

	if (!tokenRes.ok) {
		const details = await tokenRes.text();
		console.error('42 token exchange failed:', tokenRes.status, details);
		throw new AuthError("Echec de l'echange du code OAuth 42", 401);
	}

	const tokenJson = (await tokenRes.json()) as { access_token?: string };
	if (!tokenJson.access_token) {
		throw new AuthError('Jeton OAuth 42 manquant', 401);
	}

	const profileRes = await fetch('https://api.intra.42.fr/v2/me', {
		headers: { Authorization: `Bearer ${tokenJson.access_token}` },
	});

	if (!profileRes.ok) {
		throw new AuthError('Impossible de recuperer le profil 42', 401);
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

	const oauth42Id = intraUser.id !== undefined ? String(intraUser.id) : null;
	const existingRow = await findUserByEmail(intraUser.email);
	const needsAvatar = !existingRow?.photos || existingRow.photos.length === 0;
	const localAvatar = needsAvatar
		? await downloadFortyTwoAvatar(intraUser.image?.link, tokenJson.access_token)
		: null;

	const userRow = await findOrCreateOAuthUser({
		oauth42Id,
		email: intraUser.email,
		username: intraUser.login,
		firstname: intraUser.first_name ?? intraUser.login,
		lastname: intraUser.last_name ?? '42',
		avatarUrl: localAvatar,
	});

	const user = mapRowToUserProfile(userRow);
	const token = signToken(user.id, 'auth', '7d');
	return { token, user };
}
