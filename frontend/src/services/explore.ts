import type { ExploreResponse } from '@matcha/shared';
import { apiRequest } from './api';

export interface ExploreQueryParams {
	limit: number;
	offset: number;
	ageMin?: number | null;
	ageMax?: number | null;
	fameMin?: number | null;
	fameMax?: number | null;
	distanceMax?: number | null;
	tags?: string[] | null;
	commonTagsMin?: number | null;
	searchLat?: number | null;
	searchLng?: number | null;
	searchCity?: string | null;
	sortBy?: string | null;
	sortOrder?: string | null;
}

export function fetchExploreProfilesApi(
	params: ExploreQueryParams,
): Promise<ExploreResponse> {
	const searchParams = new URLSearchParams();
	searchParams.set('limit', String(params.limit));
	searchParams.set('offset', String(params.offset));

	if (params.ageMin != null) searchParams.set('ageMin', String(params.ageMin));
	if (params.ageMax != null) searchParams.set('ageMax', String(params.ageMax));
	if (params.fameMin != null) searchParams.set('fameMin', String(params.fameMin));
	if (params.fameMax != null) searchParams.set('fameMax', String(params.fameMax));
	if (params.distanceMax != null) searchParams.set('distanceMax', String(params.distanceMax));
	if (params.tags && params.tags.length > 0) searchParams.set('tags', params.tags.join(','));
	if (params.commonTagsMin != null) searchParams.set('commonTagsMin', String(params.commonTagsMin));
	if (params.searchLat != null) searchParams.set('searchLat', String(params.searchLat));
	if (params.searchLng != null) searchParams.set('searchLng', String(params.searchLng));
	if (params.searchCity) searchParams.set('searchCity', params.searchCity);
	if (params.sortBy) searchParams.set('sortBy', params.sortBy);
	if (params.sortOrder) searchParams.set('sortOrder', params.sortOrder);

	return apiRequest<ExploreResponse>(`/explore?${searchParams.toString()}`, {
		method: 'GET',
	});
}
