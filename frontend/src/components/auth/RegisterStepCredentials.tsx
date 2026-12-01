import { useState } from 'react';
import { Check } from 'lucide-react';
import { Input } from '../ui/Input';
import { PasswordVisibilityToggle } from './PasswordVisibilityToggle';
import {
	getPasswordCriteria,
	type RegisterField,
	type RegisterFormData,
} from '../../utils/registerValidation';

interface RegisterStepCredentialsProps {
	formData: RegisterFormData;
	errors: Partial<Record<RegisterField, string>>;
	onFieldChange: <K extends RegisterField>(field: K, value: RegisterFormData[K]) => void;
}

export function RegisterStepCredentials({
	formData,
	errors,
	onFieldChange,
}: RegisterStepCredentialsProps) {
	const [showPassword, setShowPassword] = useState(false);
	const criteria = getPasswordCriteria(formData.password);

	return (
		<div className="space-y-5">
			<Input
				id="register-email"
				label="Adresse mail"
				type="email"
				autoComplete="email"
				placeholder="exemple@matcha.fr"
				variant="solid"
				inputSize="lg"
				value={formData.email}
				onChange={(e) => onFieldChange('email', e.target.value)}
				error={errors.email}
				autoFocus
				required
			/>

			<div>
				<Input
					id="register-password"
					label="Mot de passe"
					type={showPassword ? 'text' : 'password'}
					autoComplete="new-password"
					placeholder="Créez un mot de passe sécurisé"
					variant="solid"
					inputSize="lg"
					value={formData.password}
					onChange={(e) => onFieldChange('password', e.target.value)}
					error={errors.password}
					rightElement={
						<PasswordVisibilityToggle
							visible={showPassword}
							onToggle={() => setShowPassword((prev) => !prev)}
						/>
					}
					required
				/>

				<div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 px-1">
					{criteria.map((rule) => (
						<div
							key={rule.label}
							className={`flex items-center gap-1.5 text-xs font-medium transition-colors ${
								rule.met ? 'text-emerald-600' : 'text-neutral-400'
							}`}
						>
							<span
								className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
									rule.met
										? 'border-emerald-500 bg-emerald-500 text-white'
										: 'border-neutral-300 bg-white'
								}`}
							>
								{rule.met && <Check className="h-2.5 w-2.5 stroke-[3]" />}
							</span>
							<span>{rule.label}</span>
						</div>
					))}
				</div>
			</div>
		</div>
	);
}
