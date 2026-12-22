import { pool } from '../../db/pool.js';
import type { ExploreProfile, ExploreResponse } from '@matcha/shared';

interface ViewerRow {
	id: number;
	gender: string | null;
	preference: string | null;
	latitude: number | null;
	longitude: number | null;
	tags: string[] | null;
}

interface ExploreCandidateRow {
	id: number;
	firstname: string;
	lastname: string;
	age: number | null;
	gender: 'male' | 'female' | null;
	fame_rating: number | string | null;
	distance_km: number | string | null;
	city: string | null;
	common_tags_count: number | string | null;
	tags: string[] | null;
	photos: string[] | null;
	latitude: number | null;
	longitude: number | null;
	total_count: string;
}

export interface ExploreFilters {
	limit: number;
	offset: number;
	ageMin?: number;
	ageMax?: number;
	fameMin?: number;
	fameMax?: number;
	distanceMax?: number;
	tags?: string[];
	commonTagsMin?: number;
	searchLat?: number;
	searchLng?: number;
	sortBy?: string;
	sortOrder?: 'asc' | 'desc';
}

export async function getExploreViewer(userId: number): Promise<ViewerRow | null> {
	const { rows } = await pool.query<ViewerRow>(
		`SELECT id, gender::text AS gender, preference::text AS preference, latitude, longitude, tags
		 FROM users
		 WHERE id = $1
		 LIMIT 1`,
		[userId],
	);
	return rows[0] ?? null;
}

export async function queryExploreProfiles(
	viewer: ViewerRow,
	filters: ExploreFilters,
): Promise<ExploreResponse> {
	const originLat = filters.searchLat ?? viewer.latitude;
	const originLng = filters.searchLng ?? viewer.longitude;
	const viewerTags = (viewer.tags ?? []).map((t) => t.toLowerCase());

	const params: unknown[] = [viewer.id, originLat, originLng, viewerTags];
	const conditions: string[] = [
		'u.id != \$1',
		'u.is_verified = TRUE',
		'COALESCE(array_length(u.photos, 1), 0) > 0',
		`NOT EXISTS (
			SELECT 1 FROM user_blocks ub
			WHERE (ub.blocker_id = $1 AND ub.blocked_id = u.id)
			   OR (ub.blocker_id = u.id AND ub.blocked_id = $1)
		)`,
		`NOT EXISTS (
			SELECT 1 FROM profile_likes pl
			WHERE pl.liker_id = $1 AND pl.liked_id = u.id
		)`,
	];

	if (viewer.preference === 'male' || viewer.preference === 'female') {
		params.push(viewer.preference);
		conditions.push(`u.gender::text = $${params.length}`);
	}

	if (viewer.gender === 'male' || viewer.gender === 'female') {
		params.push(viewer.gender);
		conditions.push(`(u.preference::text = 'all' OR u.preference::text = $${params.length})`);
	}

	if (filters.ageMin !== undefined) {
		params.push(filters.ageMin);
		conditions.push(`u.age >= $${params.length}`);
	}

	if (filters.ageMax !== undefined) {
		params.push(filters.ageMax);
		conditions.push(`u.age <= $${params.length}`);
	}

	if (filters.fameMin !== undefined) {
		params.push(filters.fameMin);
		conditions.push(`u.fame_rating >= $${params.length}`);
	}

	if (filters.fameMax !== undefined) {
		params.push(filters.fameMax);
		conditions.push(`u.fame_rating <= $${params.length}`);
	}

	if (filters.tags && filters.tags.length > 0) {
		params.push(filters.tags.map((t) => t.toLowerCase()));
		conditions.push(`
			EXISTS (
				SELECT 1 FROM unnest(COALESCE(u.tags, ARRAY[]::text[])) AS ut
				WHERE LOWER(ut) = ANY($${params.length}::text[])
			)
		`);
	}

	const distanceExpr = `
		CASE
			WHEN $2::double precision IS NOT NULL
			 AND $3::double precision IS NOT NULL
			 AND u.latitude IS NOT NULL
			 AND u.longitude IS NOT NULL
			THEN ROUND(
				(6371 * acos(LEAST(1.0, GREATEST(-1.0,
					cos(radians($2::double precision)) * cos(radians(u.latitude)) *
					cos(radians(u.longitude) - radians($3::double precision)) +
					sin(radians($2::double precision)) * sin(radians(u.latitude))
				))))::numeric,
				1
			)
			ELSE NULL
		END
	`;

	const commonTagsExpr = `
		(
			SELECT COUNT(*)::int
			FROM unnest(COALESCE(u.tags, ARRAY[]::text[])) AS ut
			WHERE LOWER(ut) = ANY($4::text[])
		)
	`;

	const outerConditions: string[] = [];

	if (filters.distanceMax !== undefined && originLat !== null && originLng !== null) {
		params.push(filters.distanceMax);
		outerConditions.push(`distance_km IS NOT NULL AND distance_km <= $${params.length}`);
	}

	if (filters.commonTagsMin !== undefined) {
		params.push(filters.commonTagsMin);
		outerConditions.push(`common_tags_count >= $${params.length}`);
	}

	const dir = filters.sortOrder === 'asc' ? 'ASC' : 'DESC';
	let orderByClause = `distance_km ASC NULLS LAST, common_tags_count DESC, fame_rating DESC, id DESC`;

	switch (filters.sortBy) {
		case 'age':
			orderByClause = `age ${dir} NULLS LAST, id DESC`;
			break;
		case 'fame':
		case 'fameRating':
			orderByClause = `fame_rating ${dir} NULLS LAST, id DESC`;
			break;
		case 'distance':
		case 'distanceKm':
			orderByClause = `distance_km ${filters.sortOrder === 'desc' ? 'DESC' : 'ASC'} NULLS LAST, id DESC`;
			break;
		case 'tags':
		case 'commonTags':
		case 'commonTagsCount':
			orderByClause = `common_tags_count ${dir}, fame_rating DESC, id DESC`;
			break;
		default:
			break;
	}

	params.push(filters.limit);
	const limitParam = `$${params.length}`;
	params.push(filters.offset);
	const offsetParam = `$${params.length}`;

	const outerWhere =
		outerConditions.length > 0 ? `WHERE ${outerConditions.join(' AND ')}` : '';

	const sql = `
		WITH candidates AS (
			SELECT
				u.id,
				u.firstname,
				u.lastname,
				u.age,
				u.gender::text AS gender,
				u.fame_rating,
				${distanceExpr} AS distance_km,
				u.city,
				${commonTagsExpr} AS common_tags_count,
				u.tags,
				u.photos,
				u.latitude,
				u.longitude
			FROM users u
			WHERE ${conditions.join(' AND ')}
		)
		SELECT
			*,
			COUNT(*) OVER()::text AS total_count
		FROM candidates
		${outerWhere}
		ORDER BY ${orderByClause}
		LIMIT ${limitParam}
		OFFSET ${offsetParam}
	`;

	const { rows } = await pool.query<ExploreCandidateRow>(sql, params);
	const totalCount = rows.length > 0 ? Number(rows[0].total_count) : 0;

	const profiles: ExploreProfile[] = rows.map((row) => ({
		id: row.id,
		firstname: row.firstname,
		lastname: row.lastname,
		age: row.age ?? 18,
		gender: row.gender ?? null,
		fameRating: Number(row.fame_rating ?? 0),
		distanceKm: row.distance_km !== null ? Number(row.distance_km) : null,
		city: row.city ?? null,
		commonTagsCount: Number(row.common_tags_count ?? 0),
		tags: row.tags ?? [],
		photos: row.photos ?? [],
		latitude: row.latitude ?? null,
		longitude: row.longitude ?? null,
	}));

	return { profiles, totalCount };
}
