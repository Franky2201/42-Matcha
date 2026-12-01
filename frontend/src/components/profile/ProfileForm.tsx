import { useProfile } from '../../hooks/useProfile';
import { PrimaryButton } from '../ui/Button';
import { Input } from '../ui/Input';
import { PhotoUploader } from './PhotoUploader';
import { ProfileLocationField } from './ProfileLocationField';
import { TagInput } from './TagInput';

export function ProfileForm() {
	const { formData, updateField, submitForm, errors, successMessage, isSubmitting } =
		useProfile();

	return (
		<form onSubmit={submitForm} noValidate className="space-y-6">
			{successMessage && (
				<div
					role="status"
					className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm font-medium text-emerald-700"
				>
					{successMessage}
				</div>
			)}

			<div className="grid gap-4 md:grid-cols-2">
				<Input
					label="Prénom"
					variant="solid"
					inputSize="lg"
					value={formData.firstname}
					onChange={(e) => updateField('firstname', e.target.value)}
					error={errors.firstname}
				/>
				<Input
					label="Nom"
					variant="solid"
					inputSize="lg"
					value={formData.lastname}
					onChange={(e) => updateField('lastname', e.target.value)}
					error={errors.lastname}
				/>
			</div>

			<div className="grid gap-4 md:grid-cols-2">
				<Input
					label="Adresse Email"
					type="email"
					variant="solid"
					inputSize="lg"
					value={formData.email}
					onChange={(e) => updateField('email', e.target.value)}
					error={errors.email}
				/>
				<Input
					label="Âge"
					type="number"
					min="18"
					max="99"
					variant="solid"
					inputSize="lg"
					value={formData.age}
					onChange={(e) =>
						updateField('age', e.target.value ? Number(e.target.value) : '')
					}
					error={errors.age}
				/>
			</div>

			<div className="grid gap-4 md:grid-cols-2">
				<Input
					as="select"
					label="Genre"
					variant="solid"
					inputSize="lg"
					value={formData.gender}
					onChange={(e) => updateField('gender', e.target.value)}
					error={errors.gender}
					options={[
						{ label: 'Homme', value: 'male' },
						{ label: 'Femme', value: 'female' },
					]}
				/>
				<Input
					as="select"
					label="Préférence sexuelle"
					variant="solid"
					inputSize="lg"
					value={formData.preference}
					onChange={(e) => updateField('preference', e.target.value)}
					error={errors.preference}
					options={[
						{ label: 'Hommes', value: 'male' },
						{ label: 'Femmes', value: 'female' },
						{ label: 'Tous', value: 'all' },
					]}
				/>
			</div>

			<Input
				as="textarea"
				label="Biographie"
				variant="solid"
				value={formData.biography}
				onChange={(e) => updateField('biography', e.target.value)}
				error={errors.biography}
				placeholder="Parlez de vous en quelques mots..."
			/>

			<ProfileLocationField />

			<TagInput />
			<PhotoUploader />

			{errors.global && (
				<div
					role="alert"
					className="rounded-2xl border border-red-200 bg-red-50 p-4 text-center text-sm font-medium text-red-600"
				>
					{errors.global}
				</div>
			)}

			<PrimaryButton
				type="submit"
				fullWidth
				isLoading={isSubmitting}
				loadingText="Sauvegarde en cours..."
			>
				Enregistrer le profil
			</PrimaryButton>
		</form>
	);
}
