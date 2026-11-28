/* eslint-disable react-refresh/only-export-components */
import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
	type ReactNode,
} from 'react';
import { useApolloClient, useMutation } from '@apollo/client/react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useUser } from './UserContext';
import {
	MARK_NOTIFICATION_READ_MUTATION,
	MARK_NOTIFICATIONS_READ_MUTATION,
	REALTIME_STATUS_QUERY,
	type NotificationData,
} from '../services/social';
import { getImageUrl } from '../utils/getImage';

interface RealtimeContextType {
	unreadNotificationsCount: number;
	unreadMessagesCount: number;
	notifications: NotificationData[];
	refreshRealtime: () => Promise<void>;
	markAllNotificationsRead: () => Promise<void>;
	markNotificationRead: (notificationId: string) => Promise<void>;
}

const RealtimeContext = createContext<RealtimeContextType | undefined>(undefined);

const POLL_INTERVAL_MS = 3000;

export function RealtimeProvider({ children }: { children: ReactNode }) {
	const { isAuthenticated } = useAuth();
	const { user } = useUser();
	const client = useApolloClient();
	const navigate = useNavigate();

	const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
	const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
	const [notifications, setNotifications] = useState<NotificationData[]>([]);
	const [toasts, setToasts] = useState<NotificationData[]>([]);

	const initializedRef = useRef(false);
	const seenNotifIdsRef = useRef<Set<string>>(new Set());

	const [markAllMutation] = useMutation(MARK_NOTIFICATIONS_READ_MUTATION);
	const [markOneMutation] = useMutation(MARK_NOTIFICATION_READ_MUTATION);

	const fetchStatus = useCallback(async () => {
		if (!isAuthenticated || !user) return;
		try {
			const res = await client.query({
				query: REALTIME_STATUS_QUERY,
				fetchPolicy: 'network-only',
			});
			const summary = res.data?.realtimeStatus;
			if (!summary) return;

			setUnreadNotificationsCount(summary.unreadNotificationsCount);
			setUnreadMessagesCount(summary.unreadMessagesCount);
			setNotifications(summary.recentNotifications);

			if (!initializedRef.current) {
				summary.recentNotifications.forEach((n) => seenNotifIdsRef.current.add(n.id));
				initializedRef.current = true;
				return;
			}

			const freshUnread = summary.recentNotifications.filter(
				(n) => !n.isRead && !seenNotifIdsRef.current.has(n.id)
			);
			summary.recentNotifications.forEach((n) => seenNotifIdsRef.current.add(n.id));

			if (freshUnread.length > 0) {
				setToasts((prev) => [...freshUnread, ...prev].slice(0, 4));
				freshUnread.forEach((n) => {
					window.setTimeout(() => {
						setToasts((prev) => prev.filter((t) => t.id !== n.id));
					}, 6000);
				});
			}
		} catch {
			// Silent polling error tolerance
		}
	}, [client, isAuthenticated, user]);

	useEffect(() => {
		if (!isAuthenticated || !user) {
			initializedRef.current = false;
			seenNotifIdsRef.current.clear();
			return;
		}

		const initialTimer = window.setTimeout(() => {
			void fetchStatus();
		}, 0);
		const interval = window.setInterval(() => {
			void fetchStatus();
		}, POLL_INTERVAL_MS);

		return () => {
			window.clearTimeout(initialTimer);
			window.clearInterval(interval);
		};
	}, [fetchStatus, isAuthenticated, user]);

	const markAllNotificationsRead = useCallback(async () => {
		await markAllMutation();
		await fetchStatus();
	}, [fetchStatus, markAllMutation]);

	const markNotificationRead = useCallback(
		async (notificationId: string) => {
			await markOneMutation({ variables: { notificationId } });
			await fetchStatus();
		},
		[fetchStatus, markOneMutation]
	);

	const handleToastClick = async (toast: NotificationData) => {
		setToasts((prev) => prev.filter((t) => t.id !== toast.id));
		if (!toast.isRead) {
			void markNotificationRead(toast.id);
		}
		if (toast.type === 'message') {
			navigate(`/chat/${toast.actorId}`);
		} else {
			navigate(`/profile/${toast.actorId}`);
		}
	};

	const dismissToast = (id: string) => {
		setToasts((prev) => prev.filter((t) => t.id !== id));
	};

	return (
		<RealtimeContext.Provider
			value={{
				unreadNotificationsCount,
				unreadMessagesCount,
				notifications,
				refreshRealtime: fetchStatus,
				markAllNotificationsRead,
				markNotificationRead,
			}}
		>
			{children}
			{isAuthenticated && user && toasts.length > 0 && (
				<div className="fixed right-4 bottom-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
					{toasts.map((toast) => (
						<div
							key={toast.id}
							className="flex items-start gap-3 rounded-2xl border border-white/60 bg-white/95 p-3 text-neutral-900 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-2 duration-200"
						>
							<button
								type="button"
								onClick={() => void handleToastClick(toast)}
								className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
							>
								<img
									src={getImageUrl(toast.actorAvatar, toast.actorName)}
									alt={toast.actorName}
									className="h-9 w-9 shrink-0 rounded-full object-cover"
								/>
								<div className="min-w-0 flex-1">
									<p className="text-[11px] font-bold tracking-wide text-primary uppercase">
										{toast.type === 'message'
											? 'Nouveau message'
											: toast.type === 'match'
												? 'Nouvelle connexion'
												: toast.type === 'like'
													? 'Nouveau like'
													: toast.type === 'visit'
														? 'Nouvelle visite'
														: 'Déconnexion'}
									</p>
									<p className="line-clamp-2 text-xs font-medium text-neutral-800">
										{toast.message}
									</p>
								</div>
							</button>
							<button
								type="button"
								onClick={() => dismissToast(toast.id)}
								className="cursor-pointer px-1 text-sm font-bold text-neutral-400 hover:text-neutral-700"
								aria-label="Fermer la notification"
							>
								×
							</button>
						</div>
					))}
				</div>
			)}
		</RealtimeContext.Provider>
	);
}

export function useRealtime() {
	const context = useContext(RealtimeContext);
	if (!context) {
		throw new Error('useRealtime must be used within a RealtimeProvider');
	}
	return context;
}
