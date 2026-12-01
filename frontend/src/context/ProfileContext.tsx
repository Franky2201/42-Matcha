/* eslint-disable react-refresh/only-export-components */
import { createContext, useEffect, useState, type ReactNode } from 'react';
import { useMutation } from '@apollo/client/react';
import { useRealtime } from './RealtimeContext';
import { useUser } from './UserContext';
import { geocodeCityQuery } from '../hooks/useLocationManager';
import { UPDATE_PROFILE_MUTATION } from '../services/profile';
import { ME_QUERY, UPDATE_LOCATION_MUTATION } from '../services/user';
import type { UpdateProfileMutation } from '../types/graphql';

export interface ProfileData {
	firstname: string;
	lastname: string;
	email: string;
	age: number | '';
	gender: string;
	preference: string;
	biography: string;
	tags: string[];
	photos: (File | string | null)[];
	locationCity: string;
	locationConsent: boolean;
}

export interface ProfileContextType {
	formData: ProfileData;
	errors: Record<string, string>;
	successMessage: string;
	isSubmitting: boolean;
	updateField: <K extends keyof ProfileData>(field: K, value: ProfileData[K]) => void;
	clearLocationFields: () => void;
	submitForm: (e: React.FormEvent) => Promise<void>;
}

export const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export function ProfileProvider({ children }: { children: ReactNode }) {
	const { user } = useUser();
	const { refreshRealtime } = useRealtime();
	const [updateProfile, { loading: isSavingProfile }] =
		useMutation<UpdateProfileMutation>(UPDATE_PROFILE_MUTATION, {
			refetchQueries: [{ query: ME_QUERY }, 'ExploreProfiles'],
			awaitRefetchQueries: true,
		});
	const [updateLocation, { loading: isSavingLocation }] = useMutation(
		UPDATE_LOCATION_MUTATION,
		{
			refetchQueries: [{ query: ME_QUERY }, 'ExploreProfiles'],
			awaitRefetchQueries: true,
		}
	);

	const [formData, setFormData] = useState<ProfileData>({
		firstname: '',
		lastname: '',
		email: '',
		age: '',
		gender: '',
		preference: '',
		biography: '',
		tags: [],
		photos: [null, null, null, null, null],
		locationCity: '',
		locationConsent: false,
	});

	const [errors, setErrors] = useState<Record<string, string>>({});
	const [successMessage, setSuccessMessage] = useState('');
	const [isGeocoding, setIsGeocoding] = useState(false);

	useEffect(() => {
		if (user) {
			// eslint-disable-next-line react-hooks/set-state-in-effect
			setFormData((prev) => {
				const prefilledPhotos: (File | string | null)[] = [null, null, null, null, null];
				user.photos.forEach((url, i) => {
					if (i < 5) prefilledPhotos[i] = url;
				});

				return {
					...prev,
					firstname: user.firstname,
					lastname: user.lastname,
					email: user.email,
					age: user.age || '',
					gender: user.gender || '',
					preference: user.preference || '',
					biography: user.biography || '',
					tags: user.tags || [],
					photos: prefilledPhotos,
					locationCity: user.city || '',
					locationConsent: Boolean(user.locationConsent),
				};
			});
		}
	}, [user]);

	const updateField = <K extends keyof ProfileData>(field: K, value: ProfileData[K]) => {
		setFormData((prev) => ({ ...prev, [field]: value }));
		setSuccessMessage('');
		if (errors[field as string]) {
			setErrors((prev) => {
				const newErrors = { ...prev };
				delete newErrors[field as string];
				return newErrors;
			});
		}
	};

	const clearLocationFields = () => {
		setFormData((prev) => ({
			...prev,
			locationCity: '',
			locationConsent: false,
		}));
	};

	const validate = (): boolean => {
		const newErrors: Record<string, string> = {};
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

		if (!formData.firstname.trim()) newErrors.firstname = 'Le prénom est requis';
		if (!formData.lastname.trim()) newErrors.lastname = 'Le nom est requis';
		if (!emailRegex.test(formData.email)) newErrors.email = 'Email invalide';
		if (!formData.age || formData.age < 18 || formData.age > 99) {
			newErrors.age = "L'âge doit être compris entre 18 et 99 ans";
		}
		if (!formData.gender) newErrors.gender = 'Veuillez sélectionner un genre';
		if (!formData.preference) newErrors.preference = 'Veuillez sélectionner une préférence';
		if (formData.biography.length > 500) {
			newErrors.biography = 'La biographie doit faire moins de 500 caractères';
		}
		if (formData.tags.length === 0) newErrors.tags = 'Ajoutez au moins un intérêt';
		if (!formData.photos[0]) newErrors.photos = 'La photo de profil est obligatoire';

		const pendingCity = formData.locationCity.trim();
		const currentCity = (user?.city || '').trim();
		if (pendingCity && pendingCity !== currentCity && !formData.locationConsent) {
			newErrors.locationCity =
				'Cochez le consentement RGPD pour enregistrer votre nouvelle localisation.';
		}

		setErrors(newErrors);
		return Object.keys(newErrors).length === 0;
	};

	const submitForm = async (e: React.FormEvent) => {
		e.preventDefault();
		setSuccessMessage('');
		if (!validate()) return;

		try {
			const pendingCity = formData.locationCity.trim();
			const currentCity = (user?.city || '').trim();
			if (pendingCity && pendingCity !== currentCity) {
				setIsGeocoding(true);
				const resolved = await geocodeCityQuery(pendingCity);
				setIsGeocoding(false);
				if (!resolved) {
					setErrors((prev) => ({
						...prev,
						locationCity: 'Lieu introuvable. Essayez avec le nom de votre ville.',
					}));
					return;
				}
				await updateLocation({
					variables: {
						latitude: resolved.latitude,
						longitude: resolved.longitude,
						city: resolved.city,
						locationConsent: true,
					},
				});
			}

			const newFiles = formData.photos.filter((p) => p instanceof File) as File[];
			const newPhotosBase64 = await Promise.all(
				newFiles.map((file) => {
					return new Promise<string>((resolve, reject) => {
						const reader = new FileReader();
						reader.readAsDataURL(file);
						reader.onload = () => resolve(reader.result as string);
						reader.onerror = reject;
					});
				})
			);

			const photoMapping = formData.photos.map((p) => {
				if (p instanceof File) return 'NEW';
				if (typeof p === 'string') return p;
				return null;
			});

			const response = await updateProfile({
				variables: {
					firstname: formData.firstname.trim(),
					lastname: formData.lastname.trim(),
					email: formData.email.trim(),
					age: Number(formData.age),
					gender: formData.gender || null,
					preference: formData.preference || null,
					biography: formData.biography.trim() || null,
					tags: formData.tags,
					newPhotos: newPhotosBase64.length > 0 ? newPhotosBase64 : null,
					photoMapping: JSON.stringify(photoMapping),
				},
			});

			const data = response.data;
			if (data?.updateProfile?.user) {
				await refreshRealtime();
				setSuccessMessage('Profil mis à jour avec succès !');
				window.scrollTo({ top: 0, behavior: 'smooth' });
			} else {
				setErrors({
					global: data?.updateProfile?.message || 'Erreur lors de la sauvegarde.',
				});
			}
		} catch (err) {
			console.error(err);
			setIsGeocoding(false);
			setErrors({ global: 'Erreur réseau lors de la sauvegarde du profil.' });
		}
	};

	return (
		<ProfileContext.Provider
			value={{
				formData,
				errors,
				successMessage,
				isSubmitting: isSavingProfile || isSavingLocation || isGeocoding,
				updateField,
				clearLocationFields,
				submitForm,
			}}
		>
			{children}
		</ProfileContext.Provider>
	);
}
