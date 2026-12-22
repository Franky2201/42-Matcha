export interface PublicSocialProfile {
	id: number;
	username: string;
	firstname: string;
	lastname: string;
	age: number;
	gender?: string | null;
	preference: string;
	biography?: string | null;
	fameRating: number;
	city?: string | null;
	distanceKm?: number | null;
	isOnline: boolean;
	lastConnection?: string | null;
	tags: string[];
	photos: string[];
	commonTagsCount: number;
	iLiked: boolean;
	likedMe: boolean;
	isConnected: boolean;
	isBlockedByMe: boolean;
	hasBlockedMe: boolean;
	isReportedByMe: boolean;
	canLike: boolean;
	canChat: boolean;
}

export interface ProfileSummary {
	id: number;
	username: string;
	firstname: string;
	lastname: string;
	age: number;
	fameRating: number;
	city?: string | null;
	isOnline: boolean;
	lastConnection?: string | null;
	avatarPath?: string | null;
	createdAt: string;
}

export interface SocialDashboardData {
	visitors: ProfileSummary[];
	visitHistory: ProfileSummary[];
	connections: ProfileSummary[];
	likers: ProfileSummary[];
	likes: ProfileSummary[];
	blockedUsers: ProfileSummary[];
}

export interface SocialActionResult {
	success: boolean;
	message: string;
	profile: PublicSocialProfile | null;
}

export interface ConversationSummary {
	userId: number;
	username: string;
	firstname: string;
	lastname: string;
	age: number;
	fameRating: number;
	city?: string | null;
	isOnline: boolean;
	lastConnection?: string | null;
	avatarPath?: string | null;
	lastMessage?: string | null;
	lastMessageSenderId?: number | null;
	lastMessageAt?: string | null;
	unreadCount: number;
}

export interface NotificationItem {
	id: number;
	actorId: number;
	actorName: string;
	actorAvatar?: string | null;
	type: string;
	message: string;
	isRead: boolean;
	createdAt: string;
}

export interface RealtimeSummary {
	unreadNotificationsCount: number;
	unreadMessagesCount: number;
	recentNotifications: NotificationItem[];
}
