export type Gender = 'male' | 'female';
export type Preference = 'male' | 'female' | 'all';

export interface UserProfile {
	id: number;
	email: string;
	username: string;
	firstname: string;
	lastname: string;
	age: number;
	gender: Gender | null;
	preference: Preference;
	biography: string | null;
	fameRating: number;
	city: string | null;
	latitude: number | null;
	longitude: number | null;
	tags: string[];
	photos: string[];
	isVerified: boolean;
	isOnline: boolean;
	gdprConsent: boolean;
}
