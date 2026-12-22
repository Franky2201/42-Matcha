import type { UserProfile } from '@matcha/shared';

export interface GridProfile {
	id: string;
	firstname: string;
	lastname: string;
	age: number;
	gender?: string | null;
	fameRating: number;
	distanceKm: number | null;
	city?: string | null;
	commonTagsCount: number;
	tags: string[];
	avatarUrl: string;
	latitude?: number | null;
	longitude?: number | null;
}

export interface CurrentUser extends UserProfile {
	rating: number;
	avatarUrl: string;
	locationConsent: boolean;
}
