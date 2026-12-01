import { useState, type FormEvent } from 'react';
import { useMutation } from '@apollo/client/react';
import {
	REGISTER_MUTATION,
	VALIDATE_REGISTER_STEP_MUTATION,
} from '../services/auth';
import {
	INITIAL_REGISTER_DATA,
	getStepForField,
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
		subtitle: 'Renseignez votre prénom, votre nom et votre nom d’utilisateur.',
	},
	3: {
		label: 'Préférences',
		title: 'Vos préférences',
		subtitle: 'Dernière étape avant de rejoindre la communauté Matcha.',
	},
};

export function useRegisterWizard() {
	const [step, setStep] = useState<RegisterStep>(1);
	const [formData, setFormData] = useState<RegisterFormData>(INITIAL_REGISTER_DATA);
	const [errors, setErrors] = useState<Partial<Record<RegisterField, string>>>({});
	const [globalError, setGlobalError] = useState('');
	const [isSuccess, setIsSuccess] = useState(false);

	const [validateStepMutation, { loading: isValidatingStep }] = useMutation(
		VALIDATE_REGISTER_STEP_MUTATION
	);
	const [registerMutation, { loading: isRegistering }] = useMutation(REGISTER_MUTATION);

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

	const validateStepOnBackend = async (currentStep: 1 | 2): Promise<boolean> => {
		const variables =
			currentStep === 1
				? {
						step: 1,
						email: formData.email.trim(),
						password: formData.password,
					}
				: {
						step: 2,
						firstname: formData.firstname.trim(),
						lastname: formData.lastname.trim(),
						username: formData.username.trim(),
					};

		const { data } = await validateStepMutation({ variables });
		const payload = data?.validateRegisterStep;

		if (!payload) {
			setGlobalError('Réponse invalide du serveur.');
			return false;
		}

		if (!payload.valid) {
			const nextErrors: Partial<Record<RegisterField, string>> = {};
			for (const err of payload.errors) {
				nextErrors[err.field as RegisterField] = err.message;
			}
			setErrors(nextErrors);
			if (Object.keys(nextErrors).length === 0) {
				setGlobalError(payload.message || 'Veuillez vérifier vos informations.');
			}
			return false;
		}

		return true;
	};

	const handleNextStep = async () => {
		setGlobalError('');
		const localErrors = validateStepLocally(step, formData);
		if (Object.keys(localErrors).length > 0) {
			setErrors(localErrors);
			return;
		}

		if (step === 1 || step === 2) {
			try {
				const isValid = await validateStepOnBackend(step);
				if (!isValid) return;
				setErrors({});
				setStep(step === 1 ? 2 : 3);
			} catch {
				setGlobalError('Une erreur réseau est survenue lors de la vérification.');
			}
		}
	};

	const handleRegisterSubmit = async () => {
		setGlobalError('');
		const localErrors = validateStepLocally(3, formData);
		if (Object.keys(localErrors).length > 0) {
			setErrors(localErrors);
			return;
		}

		try {
			const { data } = await registerMutation({
				variables: {
					email: formData.email.trim(),
					username: formData.username.trim(),
					firstname: formData.firstname.trim(),
					lastname: formData.lastname.trim(),
					password: formData.password,
					gender: formData.gender,
					preference: formData.preference,
					gdprConsent: formData.gdprConsent,
				},
			});

			const payload = data?.register;
			if (payload?.user) {
				setFormData((prev) => ({ ...prev, password: '' }));
				setIsSuccess(true);
				return;
			}

			if (payload?.errors && payload.errors.length > 0) {
				const mappedErrors: Partial<Record<RegisterField, string>> = {};
				let earliestStep: RegisterStep = 3;
				for (const err of payload.errors) {
					mappedErrors[err.field as RegisterField] = err.message;
					const fieldStep = getStepForField(err.field);
					if (fieldStep < earliestStep) earliestStep = fieldStep;
				}
				setErrors(mappedErrors);
				setStep(earliestStep);
				return;
			}

			setGlobalError(payload?.message || "Erreur lors de l'inscription.");
		} catch {
			setGlobalError('Une erreur inattendue est survenue.');
		}
	};

	const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		if (step < 3) {
			await handleNextStep();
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
		isLoading: isValidatingStep || isRegistering,
		updateField,
		prevStep,
		handleSubmit,
	};
}
