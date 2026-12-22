import type { ApiResponse } from '@matcha/shared';

export class ApiClientError extends Error {
	statusCode: number;

	constructor(message: string, statusCode = 400) {
		super(message);
		this.statusCode = statusCode;
	}
}

export async function apiRequest<T>(
	endpoint: string,
	options: RequestInit = {},
): Promise<T> {
	const response = await fetch(`/api${endpoint}`, {
		...options,
		credentials: 'include',
		headers: {
			'Content-Type': 'application/json',
			...(options.headers ?? {}),
		},
	});

	const json = (await response.json().catch(() => ({}))) as ApiResponse<T>;

	if (!response.ok || json.error) {
		throw new ApiClientError(
			json.error || `Erreur HTTP ${response.status}`,
			response.status,
		);
	}

	return json.data as T;
}
