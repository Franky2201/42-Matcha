from app.features.social.repository import (
    add_block_in_db,
    add_like_in_db,
    create_notification_if_allowed,
    get_blocked_users,
    get_chat_messages,
    get_connections,
    get_conversations,
    get_given_likes,
    get_notifications,
    get_public_user_profile_record,
    get_received_likes,
    get_relationship_flags,
    get_unread_messages_count,
    get_unread_notifications_count,
    get_visit_history,
    get_visitors,
    insert_chat_message,
    mark_messages_read_in_db,
    mark_notifications_read_in_db,
    mark_single_notification_read_in_db,
    remove_block_in_db,
    remove_like_in_db,
    upsert_profile_view,
    upsert_report_in_db,
)
from app.features.social.schemas import (
    ChatMessageNode,
    ConversationNode,
    NotificationNode,
    ProfileSummaryNode,
    PublicUserProfile,
    RealtimeSummary,
    SocialActionPayload,
)
from app.features.users.popularity import recalculate_fame_rating


def _build_public_profile(
    record: dict, flags: dict, current_user: dict
) -> PublicUserProfile:
    i_liked = bool(flags.get("i_liked"))
    liked_me = bool(flags.get("liked_me"))
    is_blocked_by_me = bool(flags.get("is_blocked_by_me"))
    has_blocked_me = bool(flags.get("has_blocked_me"))
    is_blocked = is_blocked_by_me or has_blocked_me
    is_connected = i_liked and liked_me and not is_blocked
    has_photo = bool(current_user.get("photos"))

    return PublicUserProfile(
        id=str(record["id"]),
        username=record["username"],
        firstname=record["firstname"],
        lastname=record["lastname"],
        age=int(record.get("age") or 18),
        gender=record.get("gender"),
        preference=record.get("preference") or "all",
        biography=record.get("biography"),
        fameRating=float(record.get("fame_rating") or 0.0),
        city=record.get("city"),
        distanceKm=record.get("distance_km"),
        isOnline=bool(record.get("is_online")),
        lastConnection=record.get("last_connection"),
        tags=record.get("tags") or [],
        photos=record.get("photos") or [],
        commonTagsCount=int(record.get("common_tags_count") or 0),
        iLiked=i_liked,
        likedMe=liked_me,
        isConnected=is_connected,
        isBlockedByMe=is_blocked_by_me,
        hasBlockedMe=has_blocked_me,
        isReportedByMe=bool(flags.get("is_reported_by_me")),
        canLike=has_photo and not is_blocked,
        canChat=is_connected,
    )


def _to_summary_nodes(rows: list[dict]) -> list[ProfileSummaryNode]:
    return [
        ProfileSummaryNode(
            id=str(r["id"]),
            username=r["username"],
            firstname=r["firstname"],
            lastname=r["lastname"],
            age=int(r.get("age") or 18),
            fameRating=float(r.get("fame_rating") or 0.0),
            city=r.get("city"),
            isOnline=bool(r.get("is_online")),
            lastConnection=r.get("last_connection"),
            avatarPath=r.get("avatar_path"),
            createdAt=r["created_at"],
        )
        for r in rows
    ]


def fetch_user_profile(
    pool, current_user: dict, target_user_id: int, record_visit: bool = True
) -> PublicUserProfile:
    record = get_public_user_profile_record(pool, current_user, target_user_id)
    if not record:
        raise Exception("Profil introuvable")

    flags = get_relationship_flags(pool, current_user["id"], target_user_id)
    is_blocked = bool(flags.get("is_blocked_by_me")) or bool(
        flags.get("has_blocked_me")
    )

    if record_visit and current_user["id"] != target_user_id and not is_blocked:
        should_notify = upsert_profile_view(pool, current_user["id"], target_user_id)
        if should_notify:
            actor_name = (
                f"{current_user.get('firstname', '')} "
                f"{current_user.get('lastname', '')}"
            ).strip()
            create_notification_if_allowed(
                pool,
                target_user_id,
                current_user["id"],
                "visit",
                f"{actor_name} a consulté votre profil.",
            )
        new_fame = recalculate_fame_rating(pool, target_user_id)
        if new_fame is not None:
            record["fame_rating"] = new_fame

    return _build_public_profile(record, flags, current_user)


def perform_like_user(
    pool, current_user: dict, target_user_id: int
) -> SocialActionPayload:
    if current_user["id"] == target_user_id:
        return SocialActionPayload(
            success=False, message="Vous ne pouvez pas liker votre propre profil."
        )

    if not current_user.get("photos"):
        return SocialActionPayload(
            success=False,
            message=(
                "Vous devez ajouter au moins une photo de profil "
                "avant de pouvoir liker d'autres utilisateurs."
            ),
        )

    flags = get_relationship_flags(pool, current_user["id"], target_user_id)
    if flags.get("is_blocked_by_me") or flags.get("has_blocked_me"):
        return SocialActionPayload(
            success=False,
            message="Action impossible : cet utilisateur est bloqué.",
        )

    record = get_public_user_profile_record(pool, current_user, target_user_id)
    if not record:
        return SocialActionPayload(success=False, message="Profil introuvable.")

    add_like_in_db(pool, current_user["id"], target_user_id)
    recalculate_fame_rating(pool, target_user_id)
    recalculate_fame_rating(pool, current_user["id"])

    actor_name = (
        f"{current_user.get('firstname', '')} {current_user.get('lastname', '')}"
    ).strip()

    if flags.get("liked_me"):
        create_notification_if_allowed(
            pool,
            target_user_id,
            current_user["id"],
            "match",
            f"C'est un match avec {actor_name} ! Vous pouvez désormais discuter.",
        )
        msg = "Vous êtes maintenant connectés ! Vous pouvez commencer à discuter."
    else:
        create_notification_if_allowed(
            pool,
            target_user_id,
            current_user["id"],
            "like",
            f"{actor_name} a liké votre photo de profil.",
        )
        msg = "Like envoyé !"

    updated = fetch_user_profile(pool, current_user, target_user_id, record_visit=False)
    return SocialActionPayload(success=True, message=msg, profile=updated)


def perform_unlike_user(
    pool, current_user: dict, target_user_id: int
) -> SocialActionPayload:
    flags = get_relationship_flags(pool, current_user["id"], target_user_id)
    was_connected = bool(flags.get("i_liked")) and bool(flags.get("liked_me"))

    remove_like_in_db(pool, current_user["id"], target_user_id)
    recalculate_fame_rating(pool, target_user_id)
    recalculate_fame_rating(pool, current_user["id"])

    if was_connected:
        actor_name = (
            f"{current_user.get('firstname', '')} {current_user.get('lastname', '')}"
        ).strip()
        create_notification_if_allowed(
            pool,
            target_user_id,
            current_user["id"],
            "unlike",
            f"{actor_name} s'est déconnecté(e) de votre profil.",
        )

    updated = fetch_user_profile(pool, current_user, target_user_id, record_visit=False)
    msg = (
        "Vous vous êtes déconnecté(e). Le chat et les notifications "
        "de cet utilisateur sont désactivés."
        if was_connected
        else "Like retiré. Vous ne recevrez plus de notifications de cet utilisateur."
    )
    return SocialActionPayload(success=True, message=msg, profile=updated)


def perform_block_user(
    pool, current_user: dict, target_user_id: int
) -> SocialActionPayload:
    if current_user["id"] == target_user_id:
        return SocialActionPayload(
            success=False, message="Vous ne pouvez pas vous bloquer vous-même."
        )

    add_block_in_db(pool, current_user["id"], target_user_id)
    recalculate_fame_rating(pool, target_user_id)
    recalculate_fame_rating(pool, current_user["id"])

    updated = fetch_user_profile(pool, current_user, target_user_id, record_visit=False)
    return SocialActionPayload(
        success=True,
        message=(
            "Utilisateur bloqué. Il n'apparaîtra plus dans vos recherches, "
            "ne générera plus de notifications et le chat est désactivé."
        ),
        profile=updated,
    )


def perform_unblock_user(
    pool, current_user: dict, target_user_id: int
) -> SocialActionPayload:
    remove_block_in_db(pool, current_user["id"], target_user_id)
    recalculate_fame_rating(pool, target_user_id)
    updated = fetch_user_profile(pool, current_user, target_user_id, record_visit=False)
    return SocialActionPayload(
        success=True,
        message="Utilisateur débloqué.",
        profile=updated,
    )


def perform_report_user(
    pool, current_user: dict, target_user_id: int, reason: str | None = None
) -> SocialActionPayload:
    if current_user["id"] == target_user_id:
        return SocialActionPayload(
            success=False, message="Vous ne pouvez pas vous signaler vous-même."
        )

    clean_reason = (reason or "").strip()[:300] or "Faux compte"
    upsert_report_in_db(pool, current_user["id"], target_user_id, clean_reason)
    recalculate_fame_rating(pool, target_user_id)

    updated = fetch_user_profile(pool, current_user, target_user_id, record_visit=False)
    return SocialActionPayload(
        success=True,
        message="Utilisateur signalé comme faux compte.",
        profile=updated,
    )


def list_visit_history(pool, user_id: int, limit: int = 20) -> list[ProfileSummaryNode]:
    return _to_summary_nodes(get_visit_history(pool, user_id, limit))


def list_visitors(pool, user_id: int, limit: int = 20) -> list[ProfileSummaryNode]:
    return _to_summary_nodes(get_visitors(pool, user_id, limit))


def list_given_likes(pool, user_id: int, limit: int = 20) -> list[ProfileSummaryNode]:
    return _to_summary_nodes(get_given_likes(pool, user_id, limit))


def list_received_likes(
    pool, user_id: int, limit: int = 20
) -> list[ProfileSummaryNode]:
    return _to_summary_nodes(get_received_likes(pool, user_id, limit))


def list_connections(pool, user_id: int, limit: int = 20) -> list[ProfileSummaryNode]:
    return _to_summary_nodes(get_connections(pool, user_id, limit))


def list_blocked_users(pool, user_id: int) -> list[ProfileSummaryNode]:
    return _to_summary_nodes(get_blocked_users(pool, user_id))


def list_chat_messages(
    pool, current_user_id: int, target_user_id: int
) -> list[ChatMessageNode]:
    flags = get_relationship_flags(pool, current_user_id, target_user_id)
    is_blocked = bool(flags.get("is_blocked_by_me")) or bool(
        flags.get("has_blocked_me")
    )
    is_connected = bool(flags.get("i_liked")) and bool(flags.get("liked_me"))
    if is_blocked or not is_connected:
        return []

    rows = get_chat_messages(pool, current_user_id, target_user_id)
    return [
        ChatMessageNode(
            id=str(r["id"]),
            senderId=str(r["sender_id"]),
            receiverId=str(r["receiver_id"]),
            content=r["content"],
            isRead=bool(r.get("is_read", False)),
            createdAt=r["created_at"],
        )
        for r in rows
    ]


def list_conversations(pool, user_id: int) -> list[ConversationNode]:
    rows = get_conversations(pool, user_id)
    return [
        ConversationNode(
            userId=str(r["user_id"]),
            username=r["username"],
            firstname=r["firstname"],
            lastname=r["lastname"],
            age=int(r.get("age") or 18),
            fameRating=float(r.get("fame_rating") or 0.0),
            city=r.get("city"),
            isOnline=bool(r.get("is_online")),
            lastConnection=r.get("last_connection"),
            avatarPath=r.get("avatar_path"),
            lastMessage=r.get("last_message"),
            lastMessageSenderId=(
                str(r["last_message_sender_id"])
                if r.get("last_message_sender_id") is not None
                else None
            ),
            lastMessageAt=r.get("last_message_at"),
            unreadCount=int(r.get("unread_count") or 0),
        )
        for r in rows
    ]


def perform_mark_messages_read(pool, current_user_id: int, sender_id: int) -> bool:
    mark_messages_read_in_db(pool, current_user_id, sender_id)
    return True


def perform_send_message(
    pool, current_user: dict, target_user_id: int, content: str
) -> ChatMessageNode:
    clean_content = content.strip()
    if not clean_content:
        raise ValueError("Le message ne peut pas être vide.")
    if len(clean_content) > 1000:
        raise ValueError("Le message est trop long (max 1000 caractères).")

    flags = get_relationship_flags(pool, current_user["id"], target_user_id)
    if flags.get("is_blocked_by_me") or flags.get("has_blocked_me"):
        raise Exception("Impossible d'envoyer un message : utilisateur bloqué.")
    if not (flags.get("i_liked") and flags.get("liked_me")):
        raise Exception("Vous devez être connectés (like mutuel) pour discuter.")

    row = insert_chat_message(pool, current_user["id"], target_user_id, clean_content)
    actor_name = (
        f"{current_user.get('firstname', '')} {current_user.get('lastname', '')}"
    ).strip()
    create_notification_if_allowed(
        pool,
        target_user_id,
        current_user["id"],
        "message",
        f"Nouveau message de {actor_name}.",
    )
    return ChatMessageNode(
        id=str(row["id"]),
        senderId=str(row["sender_id"]),
        receiverId=str(row["receiver_id"]),
        content=row["content"],
        isRead=bool(row.get("is_read", False)),
        createdAt=row["created_at"],
    )


def list_notifications(pool, user_id: int, limit: int = 20) -> list[NotificationNode]:
    rows = get_notifications(pool, user_id, limit)
    return [
        NotificationNode(
            id=str(r["id"]),
            actorId=str(r["actor_id"]),
            actorName=r["actor_name"],
            actorAvatar=r.get("actor_avatar"),
            type=r["type"],
            message=r["message"],
            isRead=bool(r["is_read"]),
            createdAt=r["created_at"],
        )
        for r in rows
    ]


def get_realtime_summary(pool, user_id: int) -> RealtimeSummary:
    return RealtimeSummary(
        unreadNotificationsCount=get_unread_notifications_count(pool, user_id),
        unreadMessagesCount=get_unread_messages_count(pool, user_id),
        recentNotifications=list_notifications(pool, user_id, limit=20),
    )


def perform_mark_notifications_read(pool, user_id: int) -> bool:
    mark_notifications_read_in_db(pool, user_id)
    return True


def perform_mark_notification_read(pool, user_id: int, notification_id: int) -> bool:
    mark_single_notification_read_in_db(pool, user_id, notification_id)
    return True
