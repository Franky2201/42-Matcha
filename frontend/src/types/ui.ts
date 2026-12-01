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

export interface CurrentUser {
	username: string;
	email: string;
	rating: number;
	avatarUrl: string;
	firstname: string;
	lastname: string;
	age: number;
	gender: string;
	preference: string;
	biography: string;
	tags: string[];
	photos: string[];
	latitude?: number | null;
	longitude?: number | null;
	city?: string | null;
	gdprConsent: boolean;
	locationConsent: boolean;
}
