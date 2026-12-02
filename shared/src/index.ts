export type Gender = 'male' | 'female';
export type Preference = 'male' | 'female' | 'all';

export interface UserProfile {
	id: number;
	email: string;
	username: string;
	firstname: string;
	lastname: string;
	age: number;
	gender: Gender | null;
	preference: Preference;
	biography: string | null;
	fameRating: number;
	city: string | null;
	latitude: number | null;
	longitude: number | null;
	tags: string[];
	photos: string[];
	isVerified: boolean;
	isOnline: boolean;
}

export interface ExploreProfile {
	id: number;
	firstname: string;
	lastname: string;
	age: number;
	gender: Gender | null;
	fameRating: number;
	distanceKm: number | null;
	city: string | null;
	commonTagsCount: number;
	tags: string[];
	photos: string[];
	latitude: number | null;
	longitude: number | null;
}

export interface ChatMessage {
	id: number;
	senderId: number;
	receiverId: number;
	content: string;
	createdAt: string;
}

export type WsClientEvent =
	| { type: 'chat:send'; receiverId: number; content: string }
	| { type: 'presence:ping' };

export type WsServerEvent =
	| { type: 'chat:message'; message: ChatMessage }
	| { type: 'presence:update'; userId: number; isOnline: boolean }
	| { type: 'error'; message: string };

export interface ApiResponse<T> {
	data?: T;
	message?: string;
	error?: string;
}
