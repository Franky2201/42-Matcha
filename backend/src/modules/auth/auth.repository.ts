import { pool } from '../../db/pool.js';
import type { Gender, Preference, UserProfile } from '@matcha/shared';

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
			is_verified
		)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, FALSE)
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

export async function findOrCreateOAuthUser(input: {
	email: string;
	username: string;
	firstname: string;
	lastname: string;
	avatarUrl?: string | null;
}): Promise<PublicUserRow> {
	const existingByEmail = await pool.query<PublicUserRow>(
		`SELECT ${PUBLIC_USER_FIELDS} FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
		[input.email],
	);
	if (existingByEmail.rows[0]) {
		const existing = existingByEmail.rows[0];
		const hasLocalPhoto = Array.isArray(existing.photos) && existing.photos.some((p) => p.startsWith('/uploads/'));
		const nextPhotos =
			input.avatarUrl && !hasLocalPhoto
				? [input.avatarUrl, ...(existing.photos ?? [])].slice(0, 5)
				: (existing.photos ?? []);

		await pool.query(
			`UPDATE users
			 SET is_verified = TRUE, photos = $2::text[]
			 WHERE id = $1`,
			[existing.id, nextPhotos],
		);
		return { ...existing, is_verified: true, photos: nextPhotos };
	}

	let candidateUsername = input.username.replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 30) || 'user42';
	const existingUsername = await findUserByUsername(candidateUsername);
	if (existingUsername) {
		candidateUsername = `${candidateUsername.slice(0, 24)}_${Math.floor(1000 + Math.random() * 9000)}`;
	}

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
			is_verified
		)
		VALUES ($1, $2, $3, $4, 18, 'all', $5::text[], TRUE)
		RETURNING ${PUBLIC_USER_FIELDS}`,
		[
			input.email.toLowerCase(),
			candidateUsername,
			input.firstname || candidateUsername,
			input.lastname || '42',
			photos,
		],
	);
	return rows[0];
}
