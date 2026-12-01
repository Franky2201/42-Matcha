import { Input } from '../ui/Input';
import type { RegisterField, RegisterFormData } from '../../utils/registerValidation';

interface RegisterStepIdentityProps {
	formData: RegisterFormData;
	errors: Partial<Record<RegisterField, string>>;
	onFieldChange: <K extends RegisterField>(field: K, value: RegisterFormData[K]) => void;
}

export function RegisterStepIdentity({
	formData,
	errors,
	onFieldChange,
}: RegisterStepIdentityProps) {
	return (
		<div className="space-y-5">
			<Input
				id="register-firstname"
				label="Prénom"
				type="text"
				autoComplete="given-name"
				placeholder="Jean"
				variant="solid"
				inputSize="lg"
				value={formData.firstname}
				onChange={(e) => onFieldChange('firstname', e.target.value)}
				error={errors.firstname}
				autoFocus
				required
			/>

			<Input
				id="register-lastname"
				label="Nom"
				type="text"
				autoComplete="family-name"
				placeholder="Dupont"
				variant="solid"
				inputSize="lg"
				value={formData.lastname}
				onChange={(e) => onFieldChange('lastname', e.target.value)}
				error={errors.lastname}
				required
			/>

			<Input
				id="register-username"
				label="Nom d'utilisateur"
				type="text"
				autoComplete="username"
				placeholder="jeandupont"
				hint="3 à 30 caractères : lettres, chiffres, '.', '_' ou '-'"
				variant="solid"
				inputSize="lg"
				value={formData.username}
				onChange={(e) => onFieldChange('username', e.target.value)}
				error={errors.username}
				required
			/>
		</div>
	);
}
