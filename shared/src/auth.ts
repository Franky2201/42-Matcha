import { z } from 'zod';
import type { UserProfile } from './users.js';

export const registerSchema = z.object({
	email: z.string().trim().email().max(255),
	username: z.string().trim().min(3).max(50),
	password: z.string().min(8).max(128),
	firstname: z.string().trim().min(1).max(100),
	lastname: z.string().trim().min(1).max(100),
	age: z.number().int().min(18).max(99).optional().default(18),
	gender: z.enum(['male', 'female']).optional(),
	preference: z.enum(['male', 'female', 'all']).optional().default('all'),
	gdprConsent: z.boolean().optional().default(false),
});

export const loginSchema = z.object({
	username: z.string().trim().min(1),
	password: z.string().min(1),
});

export type RegisterInput = z.input<typeof registerSchema>;
export type RegisterPayload = z.infer<typeof registerSchema>;
export type LoginPayload = z.infer<typeof loginSchema>;

export interface AuthPayload {
	token: string;
	user: UserProfile;
}
