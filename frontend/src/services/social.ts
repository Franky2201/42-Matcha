import { gql, type TypedDocumentNode } from '@apollo/client';

export interface PublicUserProfileData {
	id: string;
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

export interface ProfileSummaryData {
	id: string;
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

export interface ChatMessageData {
	id: string;
	senderId: string;
	receiverId: string;
	content: string;
	isRead: boolean;
	createdAt: string;
}

export interface ConversationData {
	userId: string;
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
	lastMessageSenderId?: string | null;
	lastMessageAt?: string | null;
	unreadCount: number;
}

export interface NotificationData {
	id: string;
	actorId: string;
	actorName: string;
	actorAvatar?: string | null;
	type: string;
	message: string;
	isRead: boolean;
	createdAt: string;
}

export interface RealtimeSummaryData {
	unreadNotificationsCount: number;
	unreadMessagesCount: number;
	recentNotifications: NotificationData[];
}

export const PUBLIC_PROFILE_FIELDS = gql`
	fragment PublicProfileFields on PublicUserProfile {
		id
		username
		firstname
		lastname
		age
		gender
		preference
		biography
		fameRating
		city
		distanceKm
		isOnline
		lastConnection
		tags
		photos
		commonTagsCount
		iLiked
		likedMe
		isConnected
		isBlockedByMe
		hasBlockedMe
		isReportedByMe
		canLike
		canChat
	}
`;

export const USER_PROFILE_QUERY: TypedDocumentNode<
	{ userProfile: PublicUserProfileData },
	{ userId: string; recordVisit?: boolean }
> = gql`
	${PUBLIC_PROFILE_FIELDS}
	query UserProfile($userId: String!, $recordVisit: Boolean = true) {
		userProfile(userId: $userId, recordVisit: $recordVisit) {
			...PublicProfileFields
		}
	}
`;

export const LIKE_USER_MUTATION: TypedDocumentNode<
	{ likeUser: { success: boolean; message: string; profile: PublicUserProfileData | null } },
	{ userId: string }
> = gql`
	${PUBLIC_PROFILE_FIELDS}
	mutation LikeUser($userId: String!) {
		likeUser(userId: $userId) {
			success
			message
			profile {
				...PublicProfileFields
			}
		}
	}
`;

export const UNLIKE_USER_MUTATION: TypedDocumentNode<
	{ unlikeUser: { success: boolean; message: string; profile: PublicUserProfileData | null } },
	{ userId: string }
> = gql`
	${PUBLIC_PROFILE_FIELDS}
	mutation UnlikeUser($userId: String!) {
		unlikeUser(userId: $userId) {
			success
			message
			profile {
				...PublicProfileFields
			}
		}
	}
`;

export const BLOCK_USER_MUTATION: TypedDocumentNode<
	{ blockUser: { success: boolean; message: string; profile: PublicUserProfileData | null } },
	{ userId: string }
> = gql`
	${PUBLIC_PROFILE_FIELDS}
	mutation BlockUser($userId: String!) {
		blockUser(userId: $userId) {
			success
			message
			profile {
				...PublicProfileFields
			}
		}
	}
`;

export const UNBLOCK_USER_MUTATION: TypedDocumentNode<
	{ unblockUser: { success: boolean; message: string; profile: PublicUserProfileData | null } },
	{ userId: string }
> = gql`
	${PUBLIC_PROFILE_FIELDS}
	mutation UnblockUser($userId: String!) {
		unblockUser(userId: $userId) {
			success
			message
			profile {
				...PublicProfileFields
			}
		}
	}
`;

export const REPORT_USER_MUTATION: TypedDocumentNode<
	{ reportUser: { success: boolean; message: string; profile: PublicUserProfileData | null } },
	{ userId: string; reason?: string | null }
> = gql`
	${PUBLIC_PROFILE_FIELDS}
	mutation ReportUser($userId: String!, $reason: String) {
		reportUser(userId: $userId, reason: $reason) {
			success
			message
			profile {
				...PublicProfileFields
			}
		}
	}
`;

export const CHAT_MESSAGES_QUERY: TypedDocumentNode<
	{ chatMessages: ChatMessageData[] },
	{ userId: string }
> = gql`
	query ChatMessages($userId: String!) {
		chatMessages(userId: $userId) {
			id
			senderId
			receiverId
			content
			isRead
			createdAt
		}
	}
`;

export const SEND_MESSAGE_MUTATION: TypedDocumentNode<
	{ sendMessage: ChatMessageData },
	{ userId: string; content: string }
> = gql`
	mutation SendMessage($userId: String!, $content: String!) {
		sendMessage(userId: $userId, content: $content) {
			id
			senderId
			receiverId
			content
			isRead
			createdAt
		}
	}
`;

export const MY_CONVERSATIONS_QUERY: TypedDocumentNode<{
	myConversations: ConversationData[];
}> = gql`
	query MyConversations {
		myConversations {
			userId
			username
			firstname
			lastname
			age
			fameRating
			city
			isOnline
			lastConnection
			avatarPath
			lastMessage
			lastMessageSenderId
			lastMessageAt
			unreadCount
		}
	}
`;

export const MARK_MESSAGES_READ_MUTATION: TypedDocumentNode<
	{ markMessagesRead: boolean },
	{ userId: string }
> = gql`
	mutation MarkMessagesRead($userId: String!) {
		markMessagesRead(userId: $userId)
	}
`;

export const REALTIME_STATUS_QUERY: TypedDocumentNode<{
	realtimeStatus: RealtimeSummaryData;
}> = gql`
	query RealtimeStatus {
		realtimeStatus {
			unreadNotificationsCount
			unreadMessagesCount
			recentNotifications {
				id
				actorId
				actorName
				actorAvatar
				type
				message
				isRead
				createdAt
			}
		}
	}
`;

const SUMMARY_FIELDS = gql`
	fragment ProfileSummaryFields on ProfileSummaryNode {
		id
		username
		firstname
		lastname
		age
		fameRating
		city
		isOnline
		lastConnection
		avatarPath
		createdAt
	}
`;

export const MY_SOCIAL_DASHBOARD_QUERY: TypedDocumentNode<{
	myVisitors: ProfileSummaryData[];
	myVisitHistory: ProfileSummaryData[];
	myConnections: ProfileSummaryData[];
	myLikers: ProfileSummaryData[];
	myLikes: ProfileSummaryData[];
	myBlockedUsers: ProfileSummaryData[];
}> = gql`
	${SUMMARY_FIELDS}
	query MySocialDashboard {
		myVisitors {
			...ProfileSummaryFields
		}
		myVisitHistory {
			...ProfileSummaryFields
		}
		myConnections {
			...ProfileSummaryFields
		}
		myLikers {
			...ProfileSummaryFields
		}
		myLikes {
			...ProfileSummaryFields
		}
		myBlockedUsers {
			...ProfileSummaryFields
		}
	}
`;

export const MY_NOTIFICATIONS_QUERY: TypedDocumentNode<{
	myNotifications: NotificationData[];
}> = gql`
	query MyNotifications {
		myNotifications(limit: 20) {
			id
			actorId
			actorName
			actorAvatar
			type
			message
			isRead
			createdAt
		}
	}
`;

export const MARK_NOTIFICATIONS_READ_MUTATION: TypedDocumentNode<{
	markNotificationsRead: boolean;
}> = gql`
	mutation MarkNotificationsRead {
		markNotificationsRead
	}
`;

export const MARK_NOTIFICATION_READ_MUTATION: TypedDocumentNode<
	{ markNotificationRead: boolean },
	{ notificationId: string }
> = gql`
	mutation MarkNotificationRead($notificationId: String!) {
		markNotificationRead(notificationId: $notificationId)
	}
`;
