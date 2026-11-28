from datetime import datetime

import strawberry


@strawberry.type
class PublicUserProfile:
    id: str
    username: str
    firstname: str
    lastname: str
    age: int
    gender: str | None
    preference: str
    biography: str | None
    fameRating: float
    city: str | None
    distanceKm: int | None
    isOnline: bool
    lastConnection: datetime | None
    tags: list[str]
    photos: list[str]
    commonTagsCount: int
    iLiked: bool
    likedMe: bool
    isConnected: bool
    isBlockedByMe: bool
    hasBlockedMe: bool
    isReportedByMe: bool
    canLike: bool
    canChat: bool


@strawberry.type
class ProfileSummaryNode:
    id: str
    username: str
    firstname: str
    lastname: str
    age: int
    fameRating: float
    city: str | None
    isOnline: bool
    lastConnection: datetime | None
    avatarPath: str | None
    createdAt: datetime


@strawberry.type
class SocialActionPayload:
    success: bool
    message: str
    profile: PublicUserProfile | None = None


@strawberry.type
class ChatMessageNode:
    id: str
    senderId: str
    receiverId: str
    content: str
    isRead: bool
    createdAt: datetime


@strawberry.type
class ConversationNode:
    userId: str
    username: str
    firstname: str
    lastname: str
    age: int
    fameRating: float
    city: str | None
    isOnline: bool
    lastConnection: datetime | None
    avatarPath: str | None
    lastMessage: str | None
    lastMessageSenderId: str | None
    lastMessageAt: datetime | None
    unreadCount: int


@strawberry.type
class NotificationNode:
    id: str
    actorId: str
    actorName: str
    actorAvatar: str | None
    type: str
    message: str
    isRead: bool
    createdAt: datetime


@strawberry.type
class RealtimeSummary:
    unreadNotificationsCount: int
    unreadMessagesCount: int
    recentNotifications: list[NotificationNode]
