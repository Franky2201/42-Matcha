import { useState, type SubmitEvent } from 'react';
import { registerUserApi } from '../services/auth';
import { ApiClientError } from '../services/api';
import {
	INITIAL_REGISTER_DATA,
	validateStepLocally,
	type RegisterField,
	type RegisterFormData,
	type RegisterStep,
} from '../utils/registerValidation';

export const REGISTER_STEP_META: Record<
	RegisterStep,
	{ label: string; title: string; subtitle: string }
> = {
	1: {
		label: 'Identifiants',
		title: 'Créer un compte',
		subtitle: 'Entrez votre adresse mail et choisissez un mot de passe sécurisé.',
	},
	2: {
		label: 'Identité',
		title: 'Votre identité',
		subtitle: "Renseignez votre prénom, votre nom et votre nom d'utilisateur.",
	},
	3: {
		label: 'Préférences',
		title: 'Vos préférences',
		subtitle: 'Dernière étape avant de rejoindre la communauté Matcha.',
	},
};

export function useRegister() {
	const [step, setStep] = useState<RegisterStep>(1);
	const [formData, setFormData] = useState<RegisterFormData>(INITIAL_REGISTER_DATA);
	const [errors, setErrors] = useState<Partial<Record<RegisterField, string>>>({});
	const [globalError, setGlobalError] = useState('');
	const [isSuccess, setIsSuccess] = useState(false);
	const [isLoading, setIsLoading] = useState(false);

	const updateField = <K extends RegisterField>(
		field: K,
		value: RegisterFormData[K]
	) => {
		setFormData((prev) => ({ ...prev, [field]: value }));
		setGlobalError('');
		setErrors((prev) => {
			if (!prev[field]) return prev;
			const next = { ...prev };
			delete next[field];
			return next;
		});
	};

	const prevStep = () => {
		setErrors({});
		setGlobalError('');
		setStep((prev) => (prev === 3 ? 2 : 1));
	};

	const handleNextStep = () => {
		setGlobalError('');
		const localErrors = validateStepLocally(step, formData);
		if (Object.keys(localErrors).length > 0) {
			setErrors(localErrors);
			return;
		}
		setErrors({});
		setStep(step === 1 ? 2 : 3);
	};

	const handleRegisterSubmit = async () => {
		setGlobalError('');
		const localErrors = validateStepLocally(3, formData);
		if (Object.keys(localErrors).length > 0) {
			setErrors(localErrors);
			return;
		}

		setIsLoading(true);
		try {
			await registerUserApi({
				email: formData.email.trim(),
				username: formData.username.trim(),
				firstname: formData.firstname.trim(),
				lastname: formData.lastname.trim(),
				password: formData.password,
				gender: formData.gender || undefined,
				preference: formData.preference || 'all',
				gdprConsent: formData.gdprConsent,
			});

			setFormData((prev) => ({ ...prev, password: '' }));
			setIsSuccess(true);
		} catch (err) {
			if (err instanceof ApiClientError) {
				if (err.statusCode === 409) {
					const isEmailConflict = err.message.toLowerCase().includes('email');
					setErrors({
						[isEmailConflict ? 'email' : 'username']: err.message,
					});
					setStep(isEmailConflict ? 1 : 2);
					return;
				}
				setGlobalError(err.message);
			} else {
				setGlobalError('Une erreur inattendue est survenue.');
			}
		} finally {
			setIsLoading(false);
		}
	};

	const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
		e.preventDefault();
		if (step < 3) {
			handleNextStep();
		} else {
			await handleRegisterSubmit();
		}
	};

	return {
		step,
		stepMeta: REGISTER_STEP_META[step],
		formData,
		errors,
		globalError,
		isSuccess,
		isLoading,
		updateField,
		prevStep,
		handleSubmit,
	};
}
