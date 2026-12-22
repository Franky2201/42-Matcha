import type {
	ChatMessage,
	ConversationSummary,
	NotificationItem,
	PublicSocialProfile,
	RealtimeSummary,
	SocialActionResult,
	SocialDashboardData,
} from '@matcha/shared';
import { apiRequest } from './api';

export function fetchSocialUserProfileApi(
	userId: number,
	recordVisit = true,
): Promise<PublicSocialProfile> {
	const query = recordVisit ? '?visit=true' : '?visit=false';
	return apiRequest<PublicSocialProfile>(`/social/profiles/${userId}${query}`, {
		method: 'GET',
	});
}

export function likeUserApi(userId: number): Promise<SocialActionResult> {
	return apiRequest<SocialActionResult>(`/social/likes/${userId}`, {
		method: 'POST',
	});
}

export function unlikeUserApi(userId: number): Promise<SocialActionResult> {
	return apiRequest<SocialActionResult>(`/social/likes/${userId}`, {
		method: 'DELETE',
	});
}

export function blockUserApi(userId: number): Promise<SocialActionResult> {
	return apiRequest<SocialActionResult>(`/social/blocks/${userId}`, {
		method: 'POST',
	});
}

export function unblockUserApi(userId: number): Promise<SocialActionResult> {
	return apiRequest<SocialActionResult>(`/social/blocks/${userId}`, {
		method: 'DELETE',
	});
}

export function reportUserApi(
	userId: number,
	reason?: string | null,
): Promise<SocialActionResult> {
	return apiRequest<SocialActionResult>(`/social/reports/${userId}`, {
		method: 'POST',
		body: JSON.stringify({ reason: reason ?? null }),
	});
}

export function fetchSocialDashboardApi(): Promise<SocialDashboardData> {
	return apiRequest<SocialDashboardData>('/social/dashboard', {
		method: 'GET',
	});
}

export function fetchConversationsApi(): Promise<ConversationSummary[]> {
	return apiRequest<ConversationSummary[]>('/chat/conversations', {
		method: 'GET',
	});
}

export function fetchChatMessagesApi(userId: number): Promise<ChatMessage[]> {
	return apiRequest<ChatMessage[]>(`/chat/messages/${userId}`, {
		method: 'GET',
	});
}

export function sendMessageApi(userId: number, content: string): Promise<ChatMessage> {
	return apiRequest<ChatMessage>(`/chat/messages/${userId}`, {
		method: 'POST',
		body: JSON.stringify({ content }),
	});
}

export function markMessagesReadApi(userId: number): Promise<{ success: boolean }> {
	return apiRequest<{ success: boolean }>(`/chat/messages/${userId}/read`, {
		method: 'PATCH',
	});
}

export function fetchRealtimeStatusApi(): Promise<RealtimeSummary> {
	return apiRequest<RealtimeSummary>('/notifications/status', {
		method: 'GET',
	});
}

export function fetchNotificationsApi(limit = 20): Promise<NotificationItem[]> {
	return apiRequest<NotificationItem[]>(`/notifications?limit=${limit}`, {
		method: 'GET',
	});
}

export function markNotificationsReadApi(): Promise<{ success: boolean }> {
	return apiRequest<{ success: boolean }>('/notifications/read-all', {
		method: 'PATCH',
	});
}

export function markNotificationReadApi(notificationId: number): Promise<{ success: boolean }> {
	return apiRequest<{ success: boolean }>(`/notifications/${notificationId}/read`, {
		method: 'PATCH',
	});
}
