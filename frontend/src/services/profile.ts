import type { UpdateProfilePayload, UserProfile } from '@matcha/shared';
import { apiRequest } from './api';

export function updateProfileApi(payload: UpdateProfilePayload): Promise<UserProfile> {
	return apiRequest<UserProfile>('/users/me', {
		method: 'PATCH',
		body: JSON.stringify(payload),
	});
}
