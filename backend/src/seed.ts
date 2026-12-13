import bcrypt from 'bcrypt';
import { pool } from './db/pool.js';

const FIRSTNAMES_MALE = [
	'Lucas', 'Hugo', 'Louis', 'Gabriel', 'Léo', 'Raphaël', 'Arthur', 'Jules',
	'Maël', 'Noah', 'Adam', 'Liam', 'Ethan', 'Paul', 'Nathan', 'Sacha',
	'Tom', 'Gabin', 'Enzo', 'Mathis', 'Maxime', 'Alexandre', 'Antoine', 'Clément',
	'Baptiste', 'Théo', 'Victor', 'Romain', 'Nicolas', 'Julien', 'Thomas', 'Camille',
];

const FIRSTNAMES_FEMALE = [
	'Emma', 'Jade', 'Louise', 'Alice', 'Chloé', 'Lina', 'Léa', 'Manon',
	'Rose', 'Anna', 'Mila', 'Inès', 'Camille', 'Sarah', 'Juliette', 'Zoé',
	'Eva', 'Lou', 'Léna', 'Nina', 'Clara', 'Victoria', 'Charlotte', 'Lucie',
	'Margaux', 'Romane', 'Océane', 'Mathilde', 'Anaïs', 'Élise', 'Laura', 'Pauline',
];

const LASTNAMES = [
	'Martin', 'Bernard', 'Thomas', 'Petit', 'Robert', 'Richard', 'Durand', 'Dubois',
	'Moreau', 'Laurent', 'Simon', 'Michel', 'Lefebvre', 'Leroy', 'Roux', 'David',
	'Bertrand', 'Morel', 'Fournier', 'Girard', 'Bonnet', 'Dupont', 'Lambert', 'Fontaine',
	'Rousseau', 'Vincent', 'Muller', 'Lefevre', 'Faure', 'Andre', 'Mercier', 'Blanc',
	'Guerin', 'Boyer', 'Garnier', 'Chevalier', 'Francois', 'Legrand', 'Gauthier', 'Garcia',
];

const CITIES: Array<{ name: string; lat: number; lng: number }> = [
	{ name: 'Paris', lat: 48.8566, lng: 2.3522 },
	{ name: 'Lyon', lat: 45.764, lng: 4.8357 },
	{ name: 'Marseille', lat: 43.2965, lng: 5.3698 },
	{ name: 'Toulouse', lat: 43.6047, lng: 1.4442 },
	{ name: 'Nice', lat: 43.7102, lng: 7.262 },
	{ name: 'Nantes', lat: 47.2184, lng: -1.5536 },
	{ name: 'Strasbourg', lat: 48.5734, lng: 7.7521 },
	{ name: 'Montpellier', lat: 43.6108, lng: 3.8767 },
	{ name: 'Bordeaux', lat: 44.8378, lng: -0.5792 },
	{ name: 'Lille', lat: 50.6292, lng: 3.0573 },
	{ name: 'Rennes', lat: 48.1173, lng: -1.6778 },
	{ name: 'Bruxelles', lat: 50.8503, lng: 4.3517 },
];

const TAGS_POOL = [
	'voyage', 'cinema', 'musique', 'sport', 'cuisine', 'lecture', 'randonnee',
	'photographie', 'gaming', 'yoga', 'cafe', 'art', 'technologie', 'nature',
	'danse', 'concert', 'gastronomie', 'series', 'escalade', 'running', 'animaux',
	'mode', 'design', 'vin', 'festivals', 'surf', 'velo', 'theatre',
];

const BIOGRAPHIES = [
	'Passionné de voyages et de découvertes culinaires. Toujours partant pour un café ou une balade improvisée.',
	'Amateur de cinéma indépendant, de randonnées le week-end et de bons petits plats maison.',
	'À la recherche de belles rencontres autour d’un verre, d’un concert ou d’une exposition.',
	'Sportif le matin, cinéphile le soir. J’adore refaire le monde autour d’un bon restaurant.',
	'Curieux de tout, fan de musique live et de photographie argentique. Et toi, quelle est ta prochaine destination ?',
	'Entre deux projets créatifs, je profite de la vie en terrasse ou en pleine nature.',
	'Souriant, spontané et toujours prêt pour une nouvelle aventure ou un escape game.',
	'Grand fan de séries, de jeux de société et de week-ends au bord de la mer.',
];

const MALE_PORTRAITS = [
	'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1504257432389-52343af06ae3?auto=format&fit=crop&w=800&q=80',
];

const FEMALE_PORTRAITS = [
	'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=800&q=80',
];

const LIFESTYLE_PHOTOS = [
	'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80',
	'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',
];

function randomInt(min: number, max: number): number {
	return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom<T>(arr: T[]): T {
	return arr[Math.floor(Math.random() * arr.length)];
}

function pickManyUnique<T>(arr: T[], count: number): T[] {
	const copy = [...arr];
	for (let i = copy.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[copy[i], copy[j]] = [copy[j], copy[i]];
	}
	return copy.slice(0, count);
}

function slugify(str: string): string {
	return str
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]/g, '');
}

async function seed(): Promise<void> {
	const rawCount = process.argv[2];
	const rawPass = process.argv[3];

	const count = Number(rawCount);
	if (!Number.isInteger(count) || count <= 0 || count > 10000) {
		console.error('Usage: tsx src/scripts/seed.ts <count> <password>');
		process.exit(1);
	}

	const password = rawPass && rawPass.trim().length > 0 ? rawPass.trim() : 'Azerty12';
	console.log(`Hashing password and generating ${count} users...`);

	const passwordHash = await bcrypt.hash(password, 10);
	const uniqueSuffix = Date.now().toString(36).slice(-4);
	const preferences: Array<'male' | 'female' | 'all'> = ['male', 'female', 'all', 'all'];

	const client = await pool.connect();
	try {
		await client.query('BEGIN');

		const batchSize = 100;
		for (let offset = 0; offset < count; offset += batchSize) {
			const currentBatch = Math.min(batchSize, count - offset);
			const values: unknown[] = [];
			const placeholders: string[] = [];

			for (let i = 0; i < currentBatch; i++) {
				const idx = offset + i + 1;
				const isMale = Math.random() < 0.5;
				const gender = isMale ? 'male' : 'female';
				const firstname = pickRandom(isMale ? FIRSTNAMES_MALE : FIRSTNAMES_FEMALE);
				const lastname = pickRandom(LASTNAMES);
				const username = `${slugify(firstname)}.${slugify(lastname)}${idx}_${uniqueSuffix}`;
				const email = `${username}@seed.matcha.local`;
				const age = randomInt(18, 55);
				const preference = pickRandom(preferences);
				const biography = pickRandom(BIOGRAPHIES);
				const fameRating = Number((Math.random() * 4.5 + 0.5).toFixed(2));
				const cityObj = pickRandom(CITIES);
				const latitude = Number((cityObj.lat + (Math.random() - 0.5) * 0.14).toFixed(6));
				const longitude = Number((cityObj.lng + (Math.random() - 0.5) * 0.14).toFixed(6));
				const tags = pickManyUnique(TAGS_POOL, randomInt(3, 7));

				const mainPhoto = pickRandom(isMale ? MALE_PORTRAITS : FEMALE_PORTRAITS);
				const extraPhotos = pickManyUnique(LIFESTYLE_PHOTOS, randomInt(1, 3));
				const photos = [mainPhoto, ...extraPhotos];

				const isOnline = Math.random() < 0.25;
				const lastConnection = new Date(
					Date.now() - randomInt(1, 72) * 3600 * 1000,
				).toISOString();

				const base = i * 17;
				placeholders.push(
					`($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, TRUE, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9}, $${base + 10}, $${base + 11}, $${base + 12}, $${base + 13}, TRUE, NOW(), TRUE, $${base + 14}, $${base + 15}, $${base + 16}::text[], $${base + 17}::text[])`,
				);

				values.push(
					email,
					username,
					lastname,
					firstname,
					passwordHash,
					age,
					gender,
					preference,
					biography,
					fameRating,
					latitude,
					longitude,
					cityObj.name,
					lastConnection,
					isOnline,
					tags,
					photos,
				);
			}

			await client.query(
				`INSERT INTO users (
					email,
					username,
					lastname,
					firstname,
					password_hash,
					is_verified,
					age,
					gender,
					preference,
					biography,
					fame_rating,
					latitude,
					longitude,
					city,
					gdpr_consent,
					gdpr_consent_at,
					location_consent,
					last_connection,
					is_online,
					tags,
					photos
				) VALUES ${placeholders.join(', ')}`,
				values,
			);
		}

		await client.query('COMMIT');
		console.log(`Successfully seeded ${count} users (password: "${password}").`);
	} catch (err) {
		await client.query('ROLLBACK');
		console.error('Seed failed:', err);
		process.exitCode = 1;
	} finally {
		client.release();
		await pool.end();
	}
}

void seed();
