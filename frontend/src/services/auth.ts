import type {
	AuthPayload,
	ForgotPasswordPayload,
	LoginPayload,
	RegisterInput,
	ResetPasswordPayload,
	UserProfile,
	VerifyEmailPayload,
} from '@matcha/shared';
import { apiRequest } from './api';

export function registerUserApi(payload: RegisterInput): Promise<AuthPayload> {
	return apiRequest<AuthPayload>('/auth/register', {
		method: 'POST',
		body: JSON.stringify(payload),
	});
}

export function loginUserApi(payload: LoginPayload): Promise<AuthPayload> {
	return apiRequest<AuthPayload>('/auth/login', {
		method: 'POST',
		body: JSON.stringify(payload),
	});
}

export function logoutUserApi(): Promise<{ loggedOut: boolean }> {
	return apiRequest<{ loggedOut: boolean }>('/auth/logout', {
		method: 'POST',
	});
}

export function fetchCurrentUserApi(): Promise<UserProfile> {
	return apiRequest<UserProfile>('/auth/me', {
		method: 'GET',
	});
}

export function forgotPasswordApi(payload: ForgotPasswordPayload): Promise<{ message: string }> {
	return apiRequest<{ message: string }>('/auth/forgot-password', {
		method: 'POST',
		body: JSON.stringify(payload),
	});
}

export function resetPasswordApi(payload: ResetPasswordPayload): Promise<{ message: string }> {
	return apiRequest<{ message: string }>('/auth/reset-password', {
		method: 'POST',
		body: JSON.stringify(payload),
	});
}

export function verifyEmailApi(payload: VerifyEmailPayload): Promise<{ message: string }> {
	return apiRequest<{ message: string }>('/auth/verify-email', {
		method: 'POST',
		body: JSON.stringify(payload),
	});
}
