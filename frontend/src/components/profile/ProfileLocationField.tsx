import { Check, MapPin, Trash2 } from 'lucide-react';
import { useUser } from '../../context/UserContext';
import { useLocationManager } from '../../hooks/useLocationManager';
import { useProfile } from '../../hooks/useProfile';
import { SecondaryButton } from '../ui/Button';
import { Input } from '../ui/Input';

export function ProfileLocationField() {
	const { user } = useUser();
	const { formData, updateField, clearLocationFields, errors } = useProfile();
	const {
		isBusy,
		isClearing,
		locationError,
		locationSuccess,
		clearFeedback,
		locateByCity,
		removeLocation,
	} = useLocationManager();

	const hasSavedLocation =
		user?.latitude !== null &&
		user?.latitude !== undefined &&
		user?.longitude !== null &&
		user?.longitude !== undefined;

	const handleApplyManualCity = async () => {
		const updatedCity = await locateByCity(
			formData.locationCity,
			formData.locationConsent
		);
		if (updatedCity) {
			updateField('locationCity', updatedCity);
			updateField('locationConsent', true);
		}
	};

	const handleClearLocation = async () => {
		const cleared = await removeLocation();
		if (cleared) {
			clearLocationFields();
		}
	};

	return (
		<div className="space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50/50 p-5">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div className="flex items-center gap-2">
					<MapPin className="h-4 w-4 text-primary" />
					<span className="text-sm font-semibold text-neutral-800">
						Localisation
					</span>
				</div>
				<span className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-600">
					{hasSavedLocation
						? `Position actuelle : ${user.city || 'Coordonnées enregistrées'}`
						: 'Aucune localisation enregistrée'}
				</span>
			</div>

			<Input
				id="profile-location-city"
				label="Modifier ma localisation manuellement"
				type="text"
				placeholder="Ex: Paris, Lyon, Bruxelles..."
				variant="solid"
				inputSize="lg"
				value={formData.locationCity}
				onChange={(e) => {
					updateField('locationCity', e.target.value);
					clearFeedback();
				}}
				error={errors.locationCity || locationError}
			/>

			<label
				className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-colors ${
					formData.locationConsent
						? 'border-primary/40 bg-primary/[0.03]'
						: 'border-neutral-200 bg-white hover:border-neutral-300'
				}`}
			>
				<span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
					<input
						type="checkbox"
						checked={formData.locationConsent}
						onChange={(e) => {
							updateField('locationConsent', e.target.checked);
							clearFeedback();
						}}
						className="peer sr-only"
					/>
					<span
						className={`flex h-5 w-5 items-center justify-center rounded-md border transition-all ${
							formData.locationConsent
								? 'border-primary bg-primary text-white'
								: 'border-neutral-300 bg-white peer-focus-visible:ring-2 peer-focus-visible:ring-primary/30'
						}`}
					>
						{formData.locationConsent && <Check className="h-3.5 w-3.5 stroke-[3]" />}
					</span>
				</span>
				<span className="text-xs leading-relaxed text-neutral-600">
					J&apos;autorise Matcha à utiliser ma localisation approximative pour les suggestions de proximité (RGPD).
				</span>
			</label>

			{locationSuccess && (
				<p className="text-sm font-medium text-emerald-600">{locationSuccess}</p>
			)}

			<div className="flex flex-col gap-3 sm:flex-row">
				<SecondaryButton
					onClick={handleApplyManualCity}
					isLoading={isBusy}
					loadingText="Mise à jour..."
					disabled={!formData.locationCity.trim()}
					className="flex-1"
				>
					Mettre à jour la localisation
				</SecondaryButton>

				{hasSavedLocation && (
					<SecondaryButton
						onClick={handleClearLocation}
						isLoading={isClearing}
						loadingText="Suppression..."
						leftIcon={<Trash2 className="h-4 w-4" />}
						className="border-red-200 text-red-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
					>
						Supprimer ma localisation
					</SecondaryButton>
				)}
			</div>
		</div>
	);
}
