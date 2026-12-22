import { pool } from '../../db/pool.js';
import type { PublicUserProfile, UserProfile } from '@matcha/shared';
import {
	mapRowToUserProfile,
	type PublicUserRow,
} from '../auth/auth.repository.js';

interface PublicProfileRow extends PublicUserRow {
	last_connection: Date | string | null;
}

const USER_FIELDS = `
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

const PUBLIC_PROFILE_FIELDS = `
	${USER_FIELDS},
	last_connection
`;

function mapRowToPublicProfile(row: PublicProfileRow): PublicUserProfile {
	return {
		id: row.id,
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
		isOnline: Boolean(row.is_online),
		lastSeen: row.last_connection ? new Date(row.last_connection).toISOString() : null,
	};
}

export async function isEmailTakenByOther(
	email: string,
	excludeUserId: number,
): Promise<boolean> {
	const { rows } = await pool.query<{ id: number }>(
		'SELECT id FROM users WHERE LOWER(email) = LOWER($1) AND id != $2 LIMIT 1',
		[email, excludeUserId],
	);
	return rows.length > 0;
}

export async function findPublicProfileById(
	targetId: number,
	viewerId: number,
): Promise<PublicUserProfile | null> {
	const { rows } = await pool.query<PublicProfileRow>(
		`SELECT ${PUBLIC_PROFILE_FIELDS}
		 FROM users u
		 WHERE u.id = $1
		   AND u.is_verified = TRUE
		   AND NOT EXISTS (
		       SELECT 1 FROM user_blocks ub
		       WHERE (ub.blocker_id = $2 AND ub.blocked_id = u.id)
		          OR (ub.blocker_id = u.id AND ub.blocked_id = $2)
		   )
		 LIMIT 1`,
		[targetId, viewerId],
	);
	return rows[0] ? mapRowToPublicProfile(rows[0]) : null;
}

export async function updateUserProfileInDb(
	userId: number,
	input: {
		firstname: string;
		lastname: string;
		email: string;
		age: number;
		gender: string | null;
		preference: string;
		biography: string | null;
		tags: string[];
		photos: string[];
	},
): Promise<UserProfile> {
	const { rows } = await pool.query<PublicUserRow>(
		`UPDATE users
		 SET firstname = $1,
		     lastname = $2,
		     email = $3,
		     age = $4,
		     gender = $5,
		     preference = $6,
		     biography = $7,
		     tags = $8::text[],
		     photos = $9::text[]
		 WHERE id = $10
		 RETURNING ${USER_FIELDS}`,
		[
			input.firstname,
			input.lastname,
			input.email,
			input.age,
			input.gender,
			input.preference,
			input.biography,
			input.tags,
			input.photos,
			userId,
		],
	);
	return mapRowToUserProfile(rows[0]);
}

export async function updateUserLocationInDb(
	userId: number,
	input: {
		city: string | null;
		latitude: number;
		longitude: number;
	},
): Promise<UserProfile> {
	const { rows } = await pool.query<PublicUserRow>(
		`UPDATE users
		 SET city = $1,
		     latitude = $2,
		     longitude = $3
		 WHERE id = $4
		 RETURNING ${USER_FIELDS}`,
		[input.city, input.latitude, input.longitude, userId],
	);
	return mapRowToUserProfile(rows[0]);
}

export async function clearUserLocationInDb(userId: number): Promise<UserProfile> {
	const { rows } = await pool.query<PublicUserRow>(
		`UPDATE users
		 SET city = NULL,
		     latitude = NULL,
		     longitude = NULL
		 WHERE id = $1
		 RETURNING ${USER_FIELDS}`,
		[userId],
	);
	return mapRowToUserProfile(rows[0]);
}

export async function updateUserGdprConsentInDb(
	userId: number,
	consent: boolean,
): Promise<UserProfile> {
	const { rows } = await pool.query<PublicUserRow>(
		`UPDATE users
		 SET gdpr_consent = $1
		 WHERE id = $2
		 RETURNING ${USER_FIELDS}`,
		[consent, userId],
	);
	return mapRowToUserProfile(rows[0]);
}
