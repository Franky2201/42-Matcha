import { useState, type FormEvent } from 'react';
import { Check, LocateFixed, MapPin } from 'lucide-react';
import { useLocationManager } from '../../hooks/useLocationManager';
import { PrimaryButton, SecondaryButton } from '../ui/Button';
import { Input } from '../ui/Input';

interface LocationRequiredGateProps {
	initialConsent?: boolean;
}

export function LocationRequiredGate({ initialConsent = false }: LocationRequiredGateProps) {
	const [cityInput, setCityInput] = useState('');
	const [consent, setConsent] = useState(initialConsent);

	const { isBusy, locationError, clearFeedback, locateByGPS, locateByCity } =
		useLocationManager();

	const handleManualSubmit = async (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		await locateByCity(cityInput, consent);
	};

	const handleGpsClick = async () => {
		await locateByGPS(consent);
	};

	return (
		<div className="flex flex-1 items-center justify-center py-8">
			<div className="mx-auto w-full max-w-xl rounded-3xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:p-10">
				<div className="mb-6 text-center">
					<div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
						<MapPin className="h-7 w-7" />
					</div>
					<h1 className="text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">
						Activez votre localisation
					</h1>
					<p className="mt-2 text-sm font-normal text-neutral-500 sm:text-base">
						Renseignez votre ville ou activez la localisation automatique pour accéder à la carte et découvrir les profils autour de vous.
					</p>
				</div>

				<div className="space-y-6">
					<label
						className={`flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 transition-all duration-200 ${
							consent
								? 'border-primary/40 bg-primary/[0.03]'
								: 'border-neutral-200 bg-neutral-50/40 hover:border-neutral-300'
						}`}
					>
						<span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
							<input
								type="checkbox"
								checked={consent}
								onChange={(e) => {
									setConsent(e.target.checked);
									clearFeedback();
								}}
								className="peer sr-only"
							/>
							<span
								className={`flex h-5 w-5 items-center justify-center rounded-md border transition-all ${
									consent
										? 'border-primary bg-primary text-white'
										: 'border-neutral-300 bg-white peer-focus-visible:ring-2 peer-focus-visible:ring-primary/30'
								}`}
							>
								{consent && <Check className="h-3.5 w-3.5 stroke-[3]" />}
							</span>
						</span>
						<span className="text-xs leading-relaxed text-neutral-600">
							<strong className="font-semibold text-neutral-800">
								Consentement RGPD (Localisation) :
							</strong>{' '}
							J&apos;autorise Matcha à enregistrer ma position approximative afin d&apos;afficher la carte et de calculer les distances avec les autres membres. Mes coordonnées exactes ne sont jamais divulguées.
						</span>
					</label>

					{locationError && (
						<div
							role="alert"
							className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm font-medium text-red-600"
						>
							{locationError}
						</div>
					)}

					<PrimaryButton
						fullWidth
						onClick={handleGpsClick}
						isLoading={isBusy}
						loadingText="Localisation en cours..."
						leftIcon={<LocateFixed className="h-5 w-5" />}
					>
						Me localiser automatiquement
					</PrimaryButton>

					<div className="flex items-center">
						<div className="flex-grow border-t border-neutral-200" />
						<span className="mx-4 text-xs font-semibold uppercase tracking-wider text-neutral-400">
							Ou
						</span>
						<div className="flex-grow border-t border-neutral-200" />
					</div>

					<form onSubmit={handleManualSubmit} noValidate className="space-y-4">
						<Input
							id="home-location-city"
							label="Renseigner ma localisation manuellement"
							type="text"
							placeholder="Ex: Paris, Lyon, Bruxelles..."
							variant="solid"
							inputSize="lg"
							value={cityInput}
							onChange={(e) => {
								setCityInput(e.target.value);
								clearFeedback();
							}}
						/>
						<SecondaryButton
							type="submit"
							fullWidth
							isLoading={isBusy}
							loadingText="Enregistrement..."
						>
							Valider cette localisation
						</SecondaryButton>
					</form>
				</div>
			</div>
		</div>
	);
}
