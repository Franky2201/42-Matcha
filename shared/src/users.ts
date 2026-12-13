import { z } from 'zod';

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

export interface PublicUserProfile {
	id: number;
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
	isOnline: boolean;
	lastSeen: string | null;
}

const photoMappingSchema = z.preprocess((val) => {
	if (typeof val === 'string') {
		try {
			return JSON.parse(val);
		} catch {
			return val;
		}
	}
	return val;
}, z.array(z.string().nullable()).length(5));

export const updateProfileSchema = z.object({
	firstname: z.string().trim().min(1).max(100),
	lastname: z.string().trim().min(1).max(100),
	email: z.string().trim().email().max(255),
	age: z.number().int().min(18).max(99),
	gender: z.enum(['male', 'female']).nullable().optional(),
	preference: z.enum(['male', 'female', 'all']).nullable().optional(),
	biography: z.string().trim().max(500).nullable().optional(),
	tags: z.array(z.string().trim().min(1).max(30)).min(1).max(20),
	newPhotos: z.array(z.string()).max(5).nullable().optional(),
	photoMapping: photoMappingSchema,
});

export const updateLocationSchema = z.object({
	city: z.string().trim().max(100).nullable().optional(),
	latitude: z.number().min(-90).max(90),
	longitude: z.number().min(-180).max(180),
});

export const gdprConsentSchema = z.object({
	consent: z.boolean(),
});

export type UpdateProfilePayload = z.input<typeof updateProfileSchema>;
export type UpdateLocationPayload = z.infer<typeof updateLocationSchema>;
export type GdprConsentPayload = z.infer<typeof gdprConsentSchema>;
