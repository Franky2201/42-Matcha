import { z } from 'zod';

export type RegisterStep = 1 | 2 | 3;
export type GenderOption = 'male' | 'female';
export type PreferenceOption = 'male' | 'female' | 'all';

export interface RegisterFormData {
	email: string;
	password: string;
	firstname: string;
	lastname: string;
	username: string;
	gender: GenderOption | '';
	preference: PreferenceOption | '';
	gdprConsent: boolean;
}

export type RegisterField = keyof RegisterFormData;

export const INITIAL_REGISTER_DATA: RegisterFormData = {
	email: '',
	password: '',
	firstname: '',
	lastname: '',
	username: '',
	gender: '',
	preference: '',
	gdprConsent: false,
};

export const FORBIDDEN_PASSWORDS = [
	'password',
	'admin',
	'qwerty',
	'123456',
	'welcome',
	'love',
] as const;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_REGEX = /^\p{L}[\p{L}\s'\-’]*$/u;
const USERNAME_REGEX = /^[a-zA-Z0-9_.-]+$/;

const normalizeWhitespace = (value: string) => value.trim().replace(/\s+/g, ' ');

const nameSchema = (label: string) =>
	z
		.string()
		.transform(normalizeWhitespace)
		.refine((val) => val.length > 0, `Le ${label} est obligatoire.`)
		.refine((val) => val.length >= 2, `Le ${label} doit contenir au moins 2 caractères.`)
		.refine((val) => val.length <= 100, `Le ${label} ne doit pas dépasser 100 caractères.`)
		.refine((val) => NAME_REGEX.test(val), `Le ${label} contient des caractères invalides.`);

export const step1Schema = z.object({
	email: z
		.string()
		.trim()
		.min(1, "L'adresse email est obligatoire.")
		.max(255, "L'adresse email est trop longue.")
		.refine((val) => EMAIL_REGEX.test(val), "Format d'adresse email invalide."),
	password: z
		.string()
		.min(1, 'Le mot de passe est obligatoire.')
		.min(8, 'Le mot de passe doit contenir au moins 8 caractères.')
		.refine(
			(val) => new TextEncoder().encode(val).length <= 72,
			'Le mot de passe ne doit pas dépasser 72 octets.'
		)
		.refine(
			(val) => /[a-z]/.test(val) && /[A-Z]/.test(val) && /\d/.test(val),
			'Le mot de passe doit contenir au moins une majuscule, une minuscule et un chiffre.'
		)
		.refine(
			(val) => !FORBIDDEN_PASSWORDS.some((word) => val.toLowerCase().includes(word)),
			'Votre mot de passe contient un mot courant interdit.'
		),
});

export const step2Schema = z.object({
	firstname: nameSchema('prénom'),
	lastname: nameSchema('nom'),
	username: z
		.string()
		.trim()
		.min(1, "Le nom d'utilisateur est obligatoire.")
		.min(3, "Le nom d'utilisateur doit contenir au moins 3 caractères.")
		.max(30, "Le nom d'utilisateur ne doit pas dépasser 30 caractères.")
		.refine(
			(val) => USERNAME_REGEX.test(val),
			"Le nom d'utilisateur ne peut contenir que des lettres, chiffres, '.', '_' ou '-'."
		),
});

export const step3Schema = z.object({
	gender: z.enum(['male', 'female'], {
		error: 'Veuillez sélectionner votre genre.',
	}),
	preference: z.enum(['male', 'female', 'all'], {
		error: 'Veuillez sélectionner votre préférence.',
	}),
	gdprConsent: z.boolean().refine(
		(val) => val === true,
		'Vous devez accepter la politique de confidentialité (RGPD) pour créer un compte.'
	),
});

export function validateStepLocally(
	step: RegisterStep,
	formData: RegisterFormData
): Partial<Record<RegisterField, string>> {
	const result =
		step === 1
			? step1Schema.safeParse({ email: formData.email, password: formData.password })
			: step === 2
				? step2Schema.safeParse({
						firstname: formData.firstname,
						lastname: formData.lastname,
						username: formData.username,
					})
				: step3Schema.safeParse({
						gender: formData.gender,
						preference: formData.preference,
						gdprConsent: formData.gdprConsent,
					});

	if (result.success) return {};

	const fieldErrors: Partial<Record<RegisterField, string>> = {};
	for (const issue of result.error.issues) {
		const field = issue.path[0] as RegisterField | undefined;
		if (field && !fieldErrors[field]) {
			fieldErrors[field] = issue.message;
		}
	}
	return fieldErrors;
}

export function getPasswordCriteria(password: string) {
	return [
		{ label: '8 caractères min.', met: password.length >= 8 },
		{ label: '1 majuscule', met: /[A-Z]/.test(password) },
		{ label: '1 minuscule', met: /[a-z]/.test(password) },
		{ label: '1 chiffre', met: /\d/.test(password) },
	];
}

const FIELD_TO_STEP: Record<RegisterField, RegisterStep> = {
	email: 1,
	password: 1,
	firstname: 2,
	lastname: 2,
	username: 2,
	gender: 3,
	preference: 3,
	gdprConsent: 3,
};

export function getStepForField(field: string): RegisterStep {
	return FIELD_TO_STEP[field as RegisterField] ?? 1;
}
