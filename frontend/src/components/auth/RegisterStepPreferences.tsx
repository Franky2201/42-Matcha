import { Check } from 'lucide-react';
import type {
	GenderOption,
	PreferenceOption,
	RegisterField,
	RegisterFormData,
} from '../../utils/registerValidation';

interface RegisterStepPreferencesProps {
	formData: RegisterFormData;
	errors: Partial<Record<RegisterField, string>>;
	onFieldChange: <K extends RegisterField>(field: K, value: RegisterFormData[K]) => void;
}

interface ChoiceOption<T extends string> {
	value: T;
	label: string;
}

const GENDER_OPTIONS: ChoiceOption<GenderOption>[] = [
	{ value: 'male', label: 'Homme' },
	{ value: 'female', label: 'Femme' },
];

const PREFERENCE_OPTIONS: ChoiceOption<PreferenceOption>[] = [
	{ value: 'male', label: 'Homme' },
	{ value: 'female', label: 'Femme' },
	{ value: 'all', label: 'Tout' },
];

function ChoiceGroup<T extends string>({
	label,
	value,
	options,
	error,
	columnsClass,
	onChange,
}: {
	label: string;
	value: T | '';
	options: ChoiceOption<T>[];
	error?: string;
	columnsClass: string;
	onChange: (nextValue: T) => void;
}) {
	return (
		<div>
			<span className="mb-2.5 block text-sm font-semibold text-neutral-700">
				{label}
			</span>
			<div className={`grid gap-3 ${columnsClass}`} role="radiogroup" aria-label={label}>
				{options.map((option) => {
					const isSelected = value === option.value;
					return (
						<button
							key={option.value}
							type="button"
							role="radio"
							aria-checked={isSelected}
							onClick={() => onChange(option.value)}
							className={`flex h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl border px-4 text-base font-semibold transition-all duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/40 ${
								isSelected
									? 'border-primary bg-primary/5 text-primary ring-2 ring-primary/15'
									: error
										? 'border-red-300 bg-red-50/20 text-neutral-700 hover:border-red-400'
										: 'border-neutral-200 bg-neutral-50/40 text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50'
							}`}
						>
							<span>{option.label}</span>
						</button>
					);
				})}
			</div>
			{error && (
				<p role="alert" className="mt-1.5 text-sm font-medium text-red-500">
					{error}
				</p>
			)}
		</div>
	);
}

export function RegisterStepPreferences({
	formData,
	errors,
	onFieldChange,
}: RegisterStepPreferencesProps) {
	return (
		<div className="space-y-6">
			<ChoiceGroup
				label="Je suis"
				value={formData.gender}
				options={GENDER_OPTIONS}
				error={errors.gender}
				columnsClass="grid-cols-2"
				onChange={(val) => onFieldChange('gender', val)}
			/>

			<ChoiceGroup
				label="Je préfère"
				value={formData.preference}
				options={PREFERENCE_OPTIONS}
				error={errors.preference}
				columnsClass="grid-cols-3"
				onChange={(val) => onFieldChange('preference', val)}
			/>

			<div>
				<label
					className={`flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 transition-all duration-200 ${
						formData.gdprConsent
							? 'border-primary/40 bg-primary/[0.03]'
							: errors.gdprConsent
								? 'border-red-400 bg-red-50/30'
								: 'border-neutral-200 bg-neutral-50/40 hover:border-neutral-300'
					}`}
				>
					<span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
						<input
							type="checkbox"
							checked={formData.gdprConsent}
							onChange={(e) => onFieldChange('gdprConsent', e.target.checked)}
							aria-invalid={Boolean(errors.gdprConsent)}
							className="peer sr-only"
						/>
						<span
							className={`flex h-5 w-5 items-center justify-center rounded-md border transition-all ${
								formData.gdprConsent
									? 'border-primary bg-primary text-white'
									: 'border-neutral-300 bg-white peer-focus-visible:ring-2 peer-focus-visible:ring-primary/30'
							}`}
						>
							{formData.gdprConsent && <Check className="h-3.5 w-3.5 stroke-[3]" />}
						</span>
					</span>

					<span className="text-xs leading-relaxed text-neutral-600">
						Conformément au <strong className="font-semibold text-neutral-800">RGPD</strong>, j&apos;accepte explicitement que Matcha traite mes données de profil (identité, genre, préférences, centres d&apos;intérêt) pour le fonctionnement du matching. La géolocalisation reste optionnelle et nécessite un consentement séparé.
					</span>
				</label>

				{errors.gdprConsent && (
					<p role="alert" className="mt-1.5 text-sm font-medium text-red-500">
						{errors.gdprConsent}
					</p>
				)}
			</div>
		</div>
	);
}
