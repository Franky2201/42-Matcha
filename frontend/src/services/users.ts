import type {
	GdprConsentPayload,
	PublicUserProfile,
	UpdateLocationPayload,
	UpdateProfilePayload,
	UserProfile,
} from '@matcha/shared';
import { apiRequest } from './api';

export function fetchPublicUserApi(userId: number): Promise<PublicUserProfile> {
	return apiRequest<PublicUserProfile>(`/users/${userId}`, {
		method: 'GET',
	});
}

export function updateProfileApi(payload: UpdateProfilePayload): Promise<UserProfile> {
	return apiRequest<UserProfile>('/users/me', {
		method: 'PATCH',
		body: JSON.stringify(payload),
	});
}

export function updateLocationApi(payload: UpdateLocationPayload): Promise<UserProfile> {
	return apiRequest<UserProfile>('/users/me/location', {
		method: 'PATCH',
		body: JSON.stringify(payload),
	});
}

export function updateGdprConsentApi(payload: GdprConsentPayload): Promise<UserProfile> {
	return apiRequest<UserProfile>('/users/me/gdpr', {
		method: 'PATCH',
		body: JSON.stringify(payload),
	});
}

export function clearLocationApi(): Promise<UserProfile> {
	return apiRequest<UserProfile>('/users/me/location', {
		method: 'DELETE',
	});
}
