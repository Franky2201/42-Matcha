import { useCallback, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import {
	CLEAR_LOCATION_MUTATION,
	ME_QUERY,
	UPDATE_LOCATION_MUTATION,
} from '../services/user';

interface NominatimAddress {
	city?: string;
	town?: string;
	village?: string;
	municipality?: string;
	suburb?: string;
}

function extractCityName(address: NominatimAddress | undefined, fallback: string): string {
	return (
		address?.city ||
		address?.town ||
		address?.village ||
		address?.municipality ||
		address?.suburb ||
		fallback
	);
}

async function reverseGeocodeCity(latitude: number, longitude: number): Promise<string> {
	try {
		const res = await fetch(
			`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&addressdetails=1`
		);
		if (!res.ok) return 'Position actuelle';
		const data = (await res.json()) as { address?: NominatimAddress };
		return extractCityName(data.address, 'Position actuelle');
	} catch {
		return 'Position actuelle';
	}
}

export async function geocodeCityQuery(
	query: string
): Promise<{ latitude: number; longitude: number; city: string } | null> {
	const trimmed = query.trim();
	if (!trimmed) return null;

	const res = await fetch(
		`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(trimmed)}&format=json&limit=1&addressdetails=1`
	);
	if (!res.ok) {
		throw new Error('Impossible de contacter le service de géocodage.');
	}

	const data = (await res.json()) as Array<{
		lat: string;
		lon: string;
		display_name: string;
		address?: NominatimAddress;
	}>;

	if (!data || data.length === 0) return null;

	const match = data[0];
	const latitude = Number.parseFloat(match.lat);
	const longitude = Number.parseFloat(match.lon);
	if (Number.isNaN(latitude) || Number.isNaN(longitude)) return null;

	const fallbackCity = match.display_name.split(',')[0]?.trim() || trimmed;
	return {
		latitude,
		longitude,
		city: extractCityName(match.address, fallbackCity),
	};
}

export function useLocationManager() {
	const [isLocating, setIsLocating] = useState(false);
	const [locationError, setLocationError] = useState('');
	const [locationSuccess, setLocationSuccess] = useState('');

	const [updateLocation, { loading: isSaving }] = useMutation(UPDATE_LOCATION_MUTATION, {
		refetchQueries: [{ query: ME_QUERY }, 'ExploreProfiles'],
		awaitRefetchQueries: true,
	});
	const [clearLocation, { loading: isClearing }] = useMutation(CLEAR_LOCATION_MUTATION, {
		refetchQueries: [{ query: ME_QUERY }, 'ExploreProfiles'],
		awaitRefetchQueries: true,
	});

	const clearFeedback = useCallback(() => {
		setLocationError('');
		setLocationSuccess('');
	}, []);

	const locateByGPS = useCallback(
		async (locationConsent: boolean): Promise<boolean> => {
			clearFeedback();
			if (!locationConsent) {
				setLocationError(
					'Veuillez cocher le consentement RGPD pour utiliser la localisation automatique.'
				);
				return false;
			}
			if (!navigator.geolocation) {
				setLocationError("La géolocalisation n'est pas supportée par votre navigateur.");
				return false;
			}

			setIsLocating(true);
			try {
				const coords = await new Promise<GeolocationCoordinates>((resolve, reject) => {
					navigator.geolocation.getCurrentPosition(
						(pos) => resolve(pos.coords),
						(err) => reject(err),
						{ enableHighAccuracy: false, timeout: 10000 }
					);
				});

				const city = await reverseGeocodeCity(coords.latitude, coords.longitude);
				await updateLocation({
					variables: {
						latitude: coords.latitude,
						longitude: coords.longitude,
						city,
						locationConsent: true,
					},
				});
				setLocationSuccess(`Localisation enregistrée (${city}).`);
				return true;
			} catch (err) {
				if (
					typeof err === 'object' &&
					err !== null &&
					'code' in err &&
					typeof (err as GeolocationPositionError).code === 'number'
				) {
					setLocationError(
						'Accès GPS refusé ou indisponible. Vous pouvez saisir votre ville manuellement.'
					);
				} else {
					setLocationError('Erreur lors de la localisation automatique.');
				}
				return false;
			} finally {
				setIsLocating(false);
			}
		},
		[clearFeedback, updateLocation]
	);

	const locateByCity = useCallback(
		async (cityQuery: string, locationConsent: boolean): Promise<string | null> => {
			clearFeedback();
			if (!locationConsent) {
				setLocationError(
					'Veuillez cocher le consentement RGPD pour enregistrer votre localisation.'
				);
				return null;
			}
			if (!cityQuery.trim()) {
				setLocationError('Veuillez saisir une ville ou une adresse.');
				return null;
			}

			setIsLocating(true);
			try {
				const resolved = await geocodeCityQuery(cityQuery);
				if (!resolved) {
					setLocationError('Lieu introuvable. Essayez avec le nom de votre ville.');
					return null;
				}

				await updateLocation({
					variables: {
						latitude: resolved.latitude,
						longitude: resolved.longitude,
						city: resolved.city,
						locationConsent: true,
					},
				});
				setLocationSuccess(`Localisation mise à jour : ${resolved.city}.`);
				return resolved.city;
			} catch {
				setLocationError('Impossible de vérifier ou enregistrer cette localisation.');
				return null;
			} finally {
				setIsLocating(false);
			}
		},
		[clearFeedback, updateLocation]
	);

	const removeLocation = useCallback(async (): Promise<boolean> => {
		clearFeedback();
		try {
			await clearLocation();
			setLocationSuccess('Votre localisation a été supprimée.');
			return true;
		} catch {
			setLocationError('Erreur lors de la suppression de la localisation.');
			return false;
		}
	}, [clearFeedback, clearLocation]);

	return {
		isBusy: isLocating || isSaving,
		isClearing,
		locationError,
		locationSuccess,
		clearFeedback,
		locateByGPS,
		locateByCity,
		removeLocation,
	};
}
