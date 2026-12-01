import { gql, type TypedDocumentNode } from '@apollo/client';

export interface ExploreProfileNode {
	id: string;
	firstname: string;
	lastname: string;
	age: number;
	gender?: string | null;
	fameRating: number;
	distanceKm: number | null;
	city?: string | null;
	commonTagsCount: number;
	tags: string[];
	photos: string[];
	latitude?: number | null;
	longitude?: number | null;
}

export interface ExploreQueryData {
	exploreProfilesCount: number;
	exploreProfiles: ExploreProfileNode[];
}

export interface ExploreQueryVars {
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

export const EXPLORE_PROFILES_QUERY: TypedDocumentNode<ExploreQueryData, ExploreQueryVars> = gql`
	query ExploreProfiles(
		$limit: Int!
		$offset: Int!
		$ageMin: Int
		$ageMax: Int
		$fameMin: Float
		$fameMax: Float
		$distanceMax: Float
		$tags: [String!]
		$commonTagsMin: Int
		$searchLat: Float
		$searchLng: Float
		$searchCity: String
		$sortBy: String
		$sortOrder: String
	) {
		exploreProfilesCount(
			ageMin: $ageMin
			ageMax: $ageMax
			fameMin: $fameMin
			fameMax: $fameMax
			distanceMax: $distanceMax
			tags: $tags
			commonTagsMin: $commonTagsMin
			searchLat: $searchLat
			searchLng: $searchLng
			searchCity: $searchCity
		)
		exploreProfiles(
			limit: $limit
			offset: $offset
			ageMin: $ageMin
			ageMax: $ageMax
			fameMin: $fameMin
			fameMax: $fameMax
			distanceMax: $distanceMax
			tags: $tags
			commonTagsMin: $commonTagsMin
			searchLat: $searchLat
			searchLng: $searchLng
			searchCity: $searchCity
			sortBy: $sortBy
			sortOrder: $sortOrder
		) {
			id
			firstname
			lastname
			age
			gender
			fameRating
			distanceKm
			city
			commonTagsCount
			tags
			photos
			latitude
			longitude
		}
	}
`;
