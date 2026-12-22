import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
	gdprConsentSchema,
	updateLocationSchema,
	updateProfileSchema,
	type PublicUserProfile,
	type UserProfile,
} from '@matcha/shared';
import {
	findPublicProfileById,
	isEmailTakenByOther,
	updateUserGdprConsentInDb,
	updateUserLocationInDb,
	updateUserProfileInDb,
	clearUserLocationInDb
} from './users.repository.js';

export class UsersError extends Error {
	statusCode: number;

	constructor(message: string, statusCode = 400) {
		super(message);
		this.statusCode = statusCode;
	}
}

const ALLOWED_MIME_EXTENSIONS: Record<string, string> = {
	'image/jpeg': 'jpg',
	'image/jpg': 'jpg',
	'image/png': 'png',
	'image/webp': 'webp',
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

async function saveBase64Photo(dataUrl: string, userId: number): Promise<string> {
	const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl);
	if (!match) {
		throw new UsersError('Format image invalide', 400);
	}

	const mime = match[1].toLowerCase();
	const extension = ALLOWED_MIME_EXTENSIONS[mime];
	if (!extension) {
		throw new UsersError('Type de fichier non autorise (jpg, png, webp)', 400);
	}

	const buffer = Buffer.from(match[2], 'base64');
	if (buffer.byteLength === 0 || buffer.byteLength > MAX_IMAGE_BYTES) {
		throw new UsersError('Taille image invalide (max 5 Mo)', 400);
	}

	const uploadsDir = path.resolve('uploads');
	await fs.mkdir(uploadsDir, { recursive: true });

	const filename = `user_${userId}_${crypto.randomUUID()}.${extension}`;
	await fs.writeFile(path.join(uploadsDir, filename), buffer);

	return `/uploads/${filename}`;
}

function normalizeTags(rawTags: string[]): string[] {
	const unique = new Set<string>();
	for (const raw of rawTags) {
		const cleaned = raw.trim().replace(/^#+/, '').toLowerCase();
		if (cleaned.length > 0 && cleaned.length <= 30) {
			unique.add(cleaned);
		}
	}
	return Array.from(unique);
}

export async function getUserPublicProfile(
	targetId: number,
	viewerId: number,
): Promise<PublicUserProfile> {
	if (!Number.isInteger(targetId) || targetId <= 0) {
		throw new UsersError('Identifiant utilisateur invalide', 400);
	}

	const profile = await findPublicProfileById(targetId, viewerId);
	if (!profile) {
		throw new UsersError('Profil introuvable', 404);
	}

	return profile;
}

export async function updateCurrentUserProfile(
	userId: number,
	rawInput: unknown,
): Promise<UserProfile> {
	const parsed = updateProfileSchema.safeParse(rawInput);
	if (!parsed.success) {
		throw new UsersError('Donnees de profil invalides', 400);
	}

	const data = parsed.data;
	const emailTaken = await isEmailTakenByOther(data.email, userId);
	if (emailTaken) {
		throw new UsersError('Cet email est deja utilise par un autre compte', 409);
	}

	const tags = normalizeTags(data.tags);
	if (tags.length === 0) {
		throw new UsersError('Ajoutez au moins un interet valide', 400);
	}

	const newPhotosQueue = [...(data.newPhotos ?? [])];
	const resolvedPhotos: string[] = [];

	for (const slot of data.photoMapping) {
		if (!slot) continue;
		if (slot === 'NEW') {
			const nextBase64 = newPhotosQueue.shift();
			if (!nextBase64) {
				throw new UsersError('Photo manquante dans la requete', 400);
			}
			const savedUrl = await saveBase64Photo(nextBase64, userId);
			resolvedPhotos.push(savedUrl);
		} else if (slot.startsWith('/uploads/') || slot.startsWith('http://') || slot.startsWith('https://')) {
			resolvedPhotos.push(slot);
		}
	}

	if (resolvedPhotos.length === 0) {
		throw new UsersError('Au moins une photo de profil est requise', 400);
	}

	return updateUserProfileInDb(userId, {
		firstname: data.firstname,
		lastname: data.lastname,
		email: data.email.toLowerCase(),
		age: data.age,
		gender: data.gender ?? null,
		preference: data.preference ?? 'all',
		biography: data.biography && data.biography.length > 0 ? data.biography : null,
		tags,
		photos: resolvedPhotos.slice(0, 5),
	});
}

export async function updateCurrentUserLocation(
	userId: number,
	rawInput: unknown,
): Promise<UserProfile> {
	const parsed = updateLocationSchema.safeParse(rawInput);
	if (!parsed.success) {
		throw new UsersError('Coordonnees GPS invalides', 400);
	}

	return updateUserLocationInDb(userId, {
		city: parsed.data.city ?? null,
		latitude: parsed.data.latitude,
		longitude: parsed.data.longitude,
	});
}

export async function updateCurrentUserGdpr(
	userId: number,
	rawInput: unknown,
): Promise<UserProfile> {
	const parsed = gdprConsentSchema.safeParse(rawInput);
	if (!parsed.success) {
		throw new UsersError('Valeur de consentement invalide', 400);
	}

	return updateUserGdprConsentInDb(userId, parsed.data.consent);
}

export async function clearCurrentUserLocation(userId: number): Promise<UserProfile> {
	return clearUserLocationInDb(userId);
}
