export * from './auth.js';
export * from './users.js';
export * from './social.js';

export interface ExploreProfile {
	id: number;
	firstname: string;
	lastname: string;
	age: number;
	gender: 'male' | 'female' | null;
	fameRating: number;
	distanceKm: number | null;
	city: string | null;
	commonTagsCount: number;
	tags: string[];
	photos: string[];
	latitude: number | null;
	longitude: number | null;
}

export interface ExploreResponse {
	profiles: ExploreProfile[];
	totalCount: number;
}

export interface ChatMessage {
	id: number;
	senderId: number;
	receiverId: number;
	content: string;
	isRead: boolean;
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
