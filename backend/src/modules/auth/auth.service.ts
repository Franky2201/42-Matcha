import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import {
	loginSchema,
	registerSchema,
	type AuthPayload,
	type UserProfile,
} from '@matcha/shared';
import {
	createUser,
	findUserByEmail,
	findUserById,
	findUserByUsername,
	findUserForLogin,
	mapRowToUserProfile,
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
}

function getJwtSecret(): string {
	const secret = process.env.JWT_SECRET_KEY;
	if (!secret) {
		throw new Error('JWT_SECRET_KEY is missing in environment');
	}
	return secret;
}

function signToken(userId: number): string {
	return jwt.sign({ sub: userId } satisfies JwtPayload, getJwtSecret(), {
		expiresIn: '7d',
	});
}

export function verifyToken(token: string): number | null {
	try {
		const decoded = jwt.verify(token, getJwtSecret()) as unknown as JwtPayload;
		if (!decoded || typeof decoded.sub !== 'number') return null;
		return decoded.sub;
	} catch {
		return null;
	}
}

export async function registerUser(rawInput: unknown): Promise<AuthPayload> {
	const parsed = registerSchema.safeParse(rawInput);
	if (!parsed.success) {
		throw new AuthError("Données d'inscription invalides", 400);
	}

	const data = parsed.data;
	const existingEmail = await findUserByEmail(data.email);
	if (existingEmail) {
		throw new AuthError('Cet email est déjà utilisé', 409);
	}

	const existingUsername = await findUserByUsername(data.username);
	if (existingUsername) {
		throw new AuthError("Ce nom d'utilisateur est déjà utilisé", 409);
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
	const token = signToken(user.id);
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

	const user = mapRowToUserProfile(row);
	const token = signToken(user.id);
	return { token, user };
}

export async function getCurrentUser(userId: number): Promise<UserProfile> {
	const row = await findUserById(userId);
	if (!row) {
		throw new AuthError('Utilisateur introuvable', 404);
	}
	return mapRowToUserProfile(row);
}
