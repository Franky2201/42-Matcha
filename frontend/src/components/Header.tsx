import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useUser } from '../context/UserContext';
import { useAuth } from '../hooks/useAuth';
import { useRealtime } from '../context/RealtimeContext';
import { getImageUrl } from '../utils/getImage';

function getNotificationHref(type: string, actorId: string): string {
	if (type === 'complete_profile') return '/profile?tab=edit';
	if (type === 'message') return `/chat/${actorId}`;
	return `/profile/${actorId}`;
}

export function Header() {
	const { user } = useUser();
	const { logout } = useAuth();
	const {
		unreadNotificationsCount,
		unreadMessagesCount,
		notifications,
		markAllNotificationsRead,
		markNotificationRead,
	} = useRealtime();
	const [notifOpen, setNotifOpen] = useState(false);

	if (!user) return null;

	const handleToggleNotifs = () => {
		setNotifOpen((prev) => !prev);
	};

	const handleNotificationClick = async (id: string, isRead: boolean) => {
		setNotifOpen(false);
		if (!isRead) {
			await markNotificationRead(id);
		}
	};

	return (
		<header className="sticky top-0 z-50 w-full border-b border-olive-200 bg-olive-100 px-4 py-3 backdrop-blur-xl md:px-8">
			<div className="mx-auto flex max-w-6xl items-center justify-between">
				<Link to="/" className="text-2xl font-bold tracking-tighter text-neutral-900">
					Matcha<span className="text-primary">.</span>
				</Link>

				<nav className="flex items-center gap-3 sm:gap-4">
					<Link
						to="/chat"
						title="Messages"
						className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/70 text-neutral-700 transition hover:bg-white"
					>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							width="18"
							height="18"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2.2"
							strokeLinecap="round"
							strokeLinejoin="round"
						>
							<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
						</svg>
						{unreadMessagesCount > 0 && (
							<span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow-xs">
								{unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
							</span>
						)}
					</Link>

					<div className="relative">
						<button
							type="button"
							onClick={handleToggleNotifs}
							title="Notifications"
							className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/70 text-neutral-700 transition hover:bg-white"
						>
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="18"
								height="18"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="2.2"
								strokeLinecap="round"
								strokeLinejoin="round"
							>
								<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
								<path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
							</svg>
							{unreadNotificationsCount > 0 && (
								<span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white shadow-xs">
									{unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
								</span>
							)}
						</button>

						{notifOpen && (
							<div className="absolute right-0 mt-2 w-80 rounded-2xl border border-white/60 bg-white p-3 text-neutral-900 shadow-2xl">
								<div className="mb-2 flex items-center justify-between border-b border-neutral-100 pb-2">
									<span className="text-xs font-bold text-neutral-700 uppercase">
										Notifications {unreadNotificationsCount > 0 ? `(${unreadNotificationsCount})` : ''}
									</span>
									<div className="flex items-center gap-2">
										{unreadNotificationsCount > 0 && (
											<button
												type="button"
												onClick={() => void markAllNotificationsRead()}
												className="cursor-pointer text-xs font-semibold text-primary hover:underline"
											>
												Tout lire
											</button>
										)}
										<button
											type="button"
											onClick={() => setNotifOpen(false)}
											className="cursor-pointer text-xs font-semibold text-neutral-400 hover:text-neutral-700"
										>
											Fermer
										</button>
									</div>
								</div>
								{notifications.length === 0 ? (
									<p className="py-4 text-center text-xs text-neutral-500">
										Aucune notification récente.
									</p>
								) : (
									<div className="flex max-h-72 flex-col gap-1.5 overflow-y-auto">
										{notifications.map((n) => (
											<Link
												key={n.id}
												to={getNotificationHref(n.type, n.actorId)}
												onClick={() => void handleNotificationClick(n.id, n.isRead)}
												className={`flex items-center gap-2.5 rounded-xl p-2 text-xs transition hover:bg-neutral-100 ${
													!n.isRead ? 'bg-primary/10' : ''
												}`}
											>
												{n.type === 'complete_profile' ? (
													<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
														<Sparkles className="h-4 w-4" />
													</div>
												) : (
													<img
														src={getImageUrl(n.actorAvatar, n.actorName)}
														alt={n.actorName}
														className="h-8 w-8 shrink-0 rounded-full object-cover"
													/>
												)}
												<div className="min-w-0 flex-1">
													<p className={`${!n.isRead ? 'font-bold' : 'font-medium'} text-neutral-800`}>
														{n.message}
													</p>
												</div>
												{!n.isRead && (
													<span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
												)}
											</Link>
										))}
									</div>
								)}
							</div>
						)}
					</div>

					<Link to="/profile" className="flex cursor-pointer items-center gap-3 transition hover:opacity-90">
						<div className="hidden flex-col items-end sm:flex">
							<span className="text-sm font-semibold text-neutral-900">
								{user.username}
							</span>
							<span className="flex items-center gap-1 text-xs font-medium text-amber-500">
								⭐ {user.rating.toFixed(1)}
							</span>
						</div>
						<img
							src={user.avatarUrl}
							alt={`Avatar de ${user.username}`}
							className="h-11 w-11 rounded-full border-2 border-white object-cover shadow-sm"
						/>
					</Link>

					<button
						onClick={logout}
						title="Se déconnecter"
						className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-red-100/50 text-red-500 transition hover:bg-red-100 hover:text-red-600 focus:outline-hidden focus:ring-2 focus:ring-red-400"
					>
						<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
							<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
							<polyline points="16 17 21 12 16 7"></polyline>
							<line x1="21" y1="12" x2="9" y2="12"></line>
						</svg>
					</button>
				</nav>
			</div>
		</header>
	);
}
