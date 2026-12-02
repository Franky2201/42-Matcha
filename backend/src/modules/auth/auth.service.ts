import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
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
	mapRowToUserProfile,
	markUserAsVerified,
	updateUserPassword,
} from './auth.repository.js';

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
