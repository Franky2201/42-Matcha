import strawberry

from app.core.security import get_current_user_id
from app.features.social.schemas import (
    ChatMessageNode,
    ConversationNode,
    NotificationNode,
    ProfileSummaryNode,
    PublicUserProfile,
    RealtimeSummary,
    SocialActionPayload,
)
from app.features.social.service import (
    fetch_user_profile,
    get_realtime_summary,
    list_blocked_users,
    list_chat_messages,
    list_connections,
    list_conversations,
    list_given_likes,
    list_notifications,
    list_received_likes,
    list_visit_history,
    list_visitors,
    perform_block_user,
    perform_like_user,
    perform_mark_messages_read,
    perform_mark_notification_read,
    perform_mark_notifications_read,
    perform_report_user,
    perform_send_message,
    perform_unblock_user,
    perform_unlike_user,
)
from app.features.users.repository import get_user_by_id, touch_user_activity


def _require_auth_user(info: strawberry.Info) -> dict:
    user_id = get_current_user_id(info.context.request)
    if not user_id:
        raise Exception("Token invalide ou non autorisé")
    user = get_user_by_id(info.context.db_pool, user_id)
    if not user:
        raise Exception("Utilisateur introuvable")
    touch_user_activity(info.context.db_pool, user_id)
    return user


def _parse_target_id(user_id: str) -> int:
    try:
        return int(user_id)
    except ValueError:
        raise Exception("Identifiant utilisateur invalide")


@strawberry.type
class SocialQuery:
    @strawberry.field
    def userProfile(
        self,
        info: strawberry.Info,
        userId: str,
        recordVisit: bool = True,
    ) -> PublicUserProfile:
        user = _require_auth_user(info)
        return fetch_user_profile(
            info.context.db_pool,
            user,
            _parse_target_id(userId),
            record_visit=recordVisit,
        )

    @strawberry.field
    def myVisitHistory(
        self, info: strawberry.Info, limit: int = 20
    ) -> list[ProfileSummaryNode]:
        user = _require_auth_user(info)
        return list_visit_history(info.context.db_pool, user["id"], limit)

    @strawberry.field
    def myVisitors(
        self, info: strawberry.Info, limit: int = 20
    ) -> list[ProfileSummaryNode]:
        user = _require_auth_user(info)
        return list_visitors(info.context.db_pool, user["id"], limit)

    @strawberry.field
    def myLikes(
        self, info: strawberry.Info, limit: int = 20
    ) -> list[ProfileSummaryNode]:
        user = _require_auth_user(info)
        return list_given_likes(info.context.db_pool, user["id"], limit)

    @strawberry.field
    def myLikers(
        self, info: strawberry.Info, limit: int = 20
    ) -> list[ProfileSummaryNode]:
        user = _require_auth_user(info)
        return list_received_likes(info.context.db_pool, user["id"], limit)

    @strawberry.field
    def myConnections(
        self, info: strawberry.Info, limit: int = 20
    ) -> list[ProfileSummaryNode]:
        user = _require_auth_user(info)
        return list_connections(info.context.db_pool, user["id"], limit)

    @strawberry.field
    def myBlockedUsers(self, info: strawberry.Info) -> list[ProfileSummaryNode]:
        user = _require_auth_user(info)
        return list_blocked_users(info.context.db_pool, user["id"])

    @strawberry.field
    def chatMessages(self, info: strawberry.Info, userId: str) -> list[ChatMessageNode]:
        user = _require_auth_user(info)
        return list_chat_messages(
            info.context.db_pool, user["id"], _parse_target_id(userId)
        )

    @strawberry.field
    def myNotifications(
        self, info: strawberry.Info, limit: int = 20
    ) -> list[NotificationNode]:
        user = _require_auth_user(info)
        return list_notifications(info.context.db_pool, user["id"], limit)

    @strawberry.field
    def myConversations(self, info: strawberry.Info) -> list[ConversationNode]:
        user = _require_auth_user(info)
        return list_conversations(info.context.db_pool, user["id"])

    @strawberry.field
    def realtimeStatus(self, info: strawberry.Info) -> RealtimeSummary:
        user = _require_auth_user(info)
        return get_realtime_summary(info.context.db_pool, user["id"])


@strawberry.type
class SocialMutation:
    @strawberry.mutation
    def likeUser(self, info: strawberry.Info, userId: str) -> SocialActionPayload:
        user = _require_auth_user(info)
        return perform_like_user(info.context.db_pool, user, _parse_target_id(userId))

    @strawberry.mutation
    def unlikeUser(self, info: strawberry.Info, userId: str) -> SocialActionPayload:
        user = _require_auth_user(info)
        return perform_unlike_user(info.context.db_pool, user, _parse_target_id(userId))

    @strawberry.mutation
    def blockUser(self, info: strawberry.Info, userId: str) -> SocialActionPayload:
        user = _require_auth_user(info)
        return perform_block_user(info.context.db_pool, user, _parse_target_id(userId))

    @strawberry.mutation
    def unblockUser(self, info: strawberry.Info, userId: str) -> SocialActionPayload:
        user = _require_auth_user(info)
        return perform_unblock_user(
            info.context.db_pool, user, _parse_target_id(userId)
        )

    @strawberry.mutation
    def reportUser(
        self,
        info: strawberry.Info,
        userId: str,
        reason: str | None = None,
    ) -> SocialActionPayload:
        user = _require_auth_user(info)
        return perform_report_user(
            info.context.db_pool, user, _parse_target_id(userId), reason
        )

    @strawberry.mutation
    def sendMessage(
        self, info: strawberry.Info, userId: str, content: str
    ) -> ChatMessageNode:
        user = _require_auth_user(info)
        return perform_send_message(
            info.context.db_pool, user, _parse_target_id(userId), content
        )

    @strawberry.mutation
    def markNotificationsRead(self, info: strawberry.Info) -> bool:
        user = _require_auth_user(info)
        return perform_mark_notifications_read(info.context.db_pool, user["id"])

    @strawberry.mutation
    def markNotificationRead(self, info: strawberry.Info, notificationId: str) -> bool:
        user = _require_auth_user(info)
        return perform_mark_notification_read(
            info.context.db_pool, user["id"], _parse_target_id(notificationId)
        )

    @strawberry.mutation
    def markMessagesRead(self, info: strawberry.Info, userId: str) -> bool:
        user = _require_auth_user(info)
        return perform_mark_messages_read(
            info.context.db_pool, user["id"], _parse_target_id(userId)
        )
