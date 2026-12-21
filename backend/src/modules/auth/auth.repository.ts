import crypto from 'node:crypto';
import type { Gender, Preference, UserProfile } from '@matcha/shared';
import { pool } from '../../db/pool.js';

export type OAuthProvider = '42' | 'google';

const OAUTH_ID_COLUMNS: Record<OAuthProvider, 'oauth_42_id' | 'oauth_google_id'> = {
	'42': 'oauth_42_id',
	google: 'oauth_google_id',
};

export interface PublicUserRow {
	id: number;
	email: string;
	username: string;
	firstname: string;
	lastname: string;
	age: number | null;
	gender: Gender | null;
	preference: Preference | null;
	biography: string | null;
	fame_rating: number | string | null;
	city: string | null;
	latitude: number | null;
	longitude: number | null;
	tags: string[] | null;
	photos: string[] | null;
	is_verified: boolean | null;
	is_online: boolean | null;
	gdpr_consent: boolean | null;
}

export interface AuthUserRow extends PublicUserRow {
	password_hash: string | null;
}

const PUBLIC_USER_FIELDS = `
	id,
	email,
	username,
	firstname,
	lastname,
	age,
	gender::text AS gender,
	preference::text AS preference,
	biography,
	fame_rating,
	city,
	latitude,
	longitude,
	tags,
	photos,
	is_verified,
	is_online,
	gdpr_consent
`;

const AUTH_USER_FIELDS = `
	${PUBLIC_USER_FIELDS},
	password_hash
`;

export function mapRowToUserProfile(row: PublicUserRow): UserProfile {
	return {
		id: row.id,
		email: row.email,
		username: row.username,
		firstname: row.firstname,
		lastname: row.lastname,
		age: row.age ?? 18,
		gender: row.gender ?? null,
		preference: row.preference ?? 'all',
		biography: row.biography ?? null,
		fameRating: Number(row.fame_rating ?? 0),
		city: row.city ?? null,
		latitude: row.latitude ?? null,
		longitude: row.longitude ?? null,
		tags: row.tags ?? [],
		photos: row.photos ?? [],
		isVerified: Boolean(row.is_verified),
		isOnline: Boolean(row.is_online),
		gdprConsent: Boolean(row.gdpr_consent),
	};
}

export async function findUserForLogin(username: string): Promise<AuthUserRow | null> {
	const { rows } = await pool.query<AuthUserRow>(
		`SELECT ${AUTH_USER_FIELDS} FROM users WHERE LOWER(username) = LOWER($1) LIMIT 1`,
		[username],
	);
	return rows[0] ?? null;
}

export async function findUserByEmail(email: string): Promise<PublicUserRow | null> {
	const { rows } = await pool.query<PublicUserRow>(
		`SELECT ${PUBLIC_USER_FIELDS} FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
		[email],
	);
	return rows[0] ?? null;
}

export async function findUserByUsername(username: string): Promise<PublicUserRow | null> {
	const { rows } = await pool.query<PublicUserRow>(
		`SELECT ${PUBLIC_USER_FIELDS} FROM users WHERE LOWER(username) = LOWER($1) LIMIT 1`,
		[username],
	);
	return rows[0] ?? null;
}

export async function findUserById(id: number): Promise<PublicUserRow | null> {
	const { rows } = await pool.query<PublicUserRow>(
		`SELECT ${PUBLIC_USER_FIELDS} FROM users WHERE id = $1 LIMIT 1`,
		[id],
	);
	return rows[0] ?? null;
}

export async function createUser(input: {
	email: string;
	username: string;
	passwordHash: string;
	firstname: string;
	lastname: string;
	age: number;
	gender?: string;
	preference: string;
	gdprConsent: boolean;
}): Promise<PublicUserRow> {
	const { rows } = await pool.query<PublicUserRow>(
		`INSERT INTO users (
			email,
			username,
			password_hash,
			firstname,
			lastname,
			age,
			gender,
			preference,
			gdpr_consent,
			gdpr_consent_at,
			is_verified
		)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CASE WHEN $9 THEN NOW() ELSE NULL END, FALSE)
		RETURNING ${PUBLIC_USER_FIELDS}`,
		[
			input.email,
			input.username,
			input.passwordHash,
			input.firstname,
			input.lastname,
			input.age,
			input.gender ?? null,
			input.preference,
			input.gdprConsent,
		],
	);
	return rows[0];
}

export async function markUserAsVerified(userId: number): Promise<boolean> {
	const { rowCount } = await pool.query(
		'UPDATE users SET is_verified = TRUE WHERE id = $1',
		[userId],
	);
	return (rowCount ?? 0) > 0;
}

export async function updateUserPassword(userId: number, passwordHash: string): Promise<boolean> {
	const { rowCount } = await pool.query(
		'UPDATE users SET password_hash = $1 WHERE id = $2',
		[passwordHash, userId],
	);
	return (rowCount ?? 0) > 0;
}

export async function findUserForOAuth(
	provider: OAuthProvider,
	providerId: string | null,
	email: string,
): Promise<PublicUserRow | null> {
	const idColumn = OAUTH_ID_COLUMNS[provider];
	if (providerId) {
		const byProvider = await pool.query<PublicUserRow>(
			`SELECT ${PUBLIC_USER_FIELDS} FROM users WHERE ${idColumn} = $1 LIMIT 1`,
			[providerId],
		);
		if (byProvider.rows[0]) return byProvider.rows[0];
	}

	return findUserByEmail(email.toLowerCase());
}

async function resolveUniqueUsername(base: string, fallbackPrefix: string): Promise<string> {
	const cleanBase = base.replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 30) || fallbackPrefix;
	if (!(await findUserByUsername(cleanBase))) {
		return cleanBase;
	}

	for (let attempt = 0; attempt < 5; attempt += 1) {
		const suffix = Math.floor(1000 + Math.random() * 9000);
		const candidate = `${cleanBase.slice(0, 24)}_${suffix}`;
		if (!(await findUserByUsername(candidate))) {
			return candidate;
		}
	}

	return `${cleanBase.slice(0, 20)}_${crypto.randomBytes(4).toString('hex')}`;
}

export interface OAuthUpsertInput {
	provider: OAuthProvider;
	providerId: string | null;
	email: string;
	emailVerified: boolean;
	usernameBase: string;
	firstname: string;
	lastname: string;
	avatarUrl?: string | null;
	existingUser?: PublicUserRow | null;
}

export async function upsertOAuthUser(input: OAuthUpsertInput): Promise<PublicUserRow> {
	const idColumn = OAUTH_ID_COLUMNS[input.provider];
	const normalizedEmail = input.email.toLowerCase();
	const existing =
		input.existingUser !== undefined
			? input.existingUser
			: await findUserForOAuth(input.provider, input.providerId, normalizedEmail);

	if (existing) {
		const currentPhotos = Array.isArray(existing.photos) ? existing.photos : [];
		const nextPhotos =
			currentPhotos.length === 0 && input.avatarUrl ? [input.avatarUrl] : currentPhotos;
		const shouldVerify = Boolean(existing.is_verified) || input.emailVerified;

		const { rows } = await pool.query<PublicUserRow>(
			`UPDATE users
			 SET ${idColumn} = COALESCE(${idColumn}, $2),
			     is_verified = $3,
			     photos = $4::text[]
			 WHERE id = $1
			 RETURNING ${PUBLIC_USER_FIELDS}`,
			[existing.id, input.providerId ?? null, shouldVerify, nextPhotos],
		);
		return rows[0];
	}

	const fallbackPrefix = input.provider === '42' ? 'user42' : 'google_user';
	const username = await resolveUniqueUsername(input.usernameBase, fallbackPrefix);
	const photos = input.avatarUrl ? [input.avatarUrl] : [];

	const { rows } = await pool.query<PublicUserRow>(
		`INSERT INTO users (
			email,
			username,
			firstname,
			lastname,
			age,
			preference,
			photos,
			is_verified,
			${idColumn}
		)
		VALUES ($1, $2, $3, $4, 18, 'all', $5::text[], $6, $7)
		RETURNING ${PUBLIC_USER_FIELDS}`,
		[
			normalizedEmail,
			username,
			input.firstname || username,
			input.lastname,
			photos,
			input.emailVerified,
			input.providerId ?? null,
		],
	);
	return rows[0];
}
