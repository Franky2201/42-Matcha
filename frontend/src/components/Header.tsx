import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery } from '@apollo/client/react';
import { useUser } from '../context/UserContext';
import { useAuth } from '../hooks/useAuth';
import {
	MARK_NOTIFICATIONS_READ_MUTATION,
	MY_NOTIFICATIONS_QUERY,
} from '../services/social';
import { getImageUrl } from '../utils/getImage';

export function Header() {
	const { user } = useUser();
	const { logout } = useAuth();
	const [notifOpen, setNotifOpen] = useState(false);

	const { data: notifData, refetch } = useQuery(MY_NOTIFICATIONS_QUERY, {
		skip: !user,
		pollInterval: 15000,
	});
	const [markRead] = useMutation(MARK_NOTIFICATIONS_READ_MUTATION);

	if (!user) return null;

	const notifications = notifData?.myNotifications || [];
	const unreadCount = notifications.filter((n) => !n.isRead).length;

	const handleToggleNotifs = async () => {
		const next = !notifOpen;
		setNotifOpen(next);
		if (next && unreadCount > 0) {
			await markRead();
			await refetch();
		}
	};

	return (
		<header className="sticky top-0 z-50 w-full border-b border-olive-200 bg-olive-100 px-4 py-3 backdrop-blur-xl md:px-8">
			<div className="mx-auto flex max-w-6xl items-center justify-between">
				<Link to="/" className="text-2xl font-bold tracking-tighter text-neutral-900">
					Matcha<span className="text-primary">.</span>
				</Link>

				<nav className="flex items-center gap-4">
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
							{unreadCount > 0 && (
								<span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
									{unreadCount}
								</span>
							)}
						</button>

						{notifOpen && (
							<div className="absolute right-0 mt-2 w-80 rounded-2xl border border-white/60 bg-white p-3 shadow-2xl">
								<div className="mb-2 flex items-center justify-between border-b border-neutral-100 pb-2">
									<span className="text-xs font-bold text-neutral-700 uppercase">
										Notifications
									</span>
									<button
										type="button"
										onClick={() => setNotifOpen(false)}
										className="cursor-pointer text-xs font-semibold text-neutral-400 hover:text-neutral-700"
									>
										Fermer
									</button>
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
												to={`/profile/${n.actorId}`}
												onClick={() => setNotifOpen(false)}
												className="flex items-center gap-2.5 rounded-xl p-2 text-xs transition hover:bg-neutral-100"
											>
												<img
													src={getImageUrl(n.actorAvatar, n.actorName)}
													alt={n.actorName}
													className="h-8 w-8 shrink-0 rounded-full object-cover"
												/>
												<div className="min-w-0 flex-1">
													<p className="font-medium text-neutral-800">{n.message}</p>
												</div>
											</Link>
										))}
									</div>
								)}
							</div>
						)}
					</div>

					<Link to="/profile" className="flex cursor-pointer items-center gap-4 transition hover:opacity-90">
						<div className="flex flex-col items-end">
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
							className="h-12 w-12 rounded-full border-2 border-white object-cover shadow-sm"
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
