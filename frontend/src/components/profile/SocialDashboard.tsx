import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ProfileSummary, SocialDashboardData } from '@matcha/shared';
import {
	fetchSocialDashboardApi,
	unblockUserApi,
} from '../../services/social';
import { getImageUrl } from '../../utils/getImage';

type MainTab = 'views' | 'likes';
type ViewsTab = 'visitors' | 'history';
type LikesTab = 'connections' | 'likers' | 'likes' | 'blocked';

function SummaryList({
	items,
	emptyText,
	actionLabel,
	onAction,
}: {
	items: ProfileSummary[];
	emptyText: string;
	actionLabel?: string;
	onAction?: (id: number) => void;
}) {
	if (items.length === 0) {
		return (
			<div className="flex min-h-40 items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-white/80 px-6 py-8 text-center text-base text-neutral-500">
				{emptyText}
			</div>
		);
	}

	return (
		<div className="space-y-3">
			{items.map((item) => (
				<div
					key={item.id}
					className="flex items-center justify-between gap-4 rounded-2xl border border-neutral-200/80 bg-white p-4"
				>
					<Link
						to={`/profile/${item.id}`}
						className="flex min-w-0 flex-1 items-center gap-4"
					>
						<div className="relative shrink-0">
							<img
								src={getImageUrl(
									item.avatarPath,
									`${item.firstname}+${item.lastname}`,
								)}
								alt={item.username}
								className="h-14 w-14 rounded-full object-cover"
							/>
							{item.isOnline && (
								<span className="absolute right-0 bottom-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />
							)}
						</div>
						<div className="min-w-0">
							<p className="truncate text-base font-semibold text-neutral-900">
								{item.firstname} {item.lastname}, {item.age}
							</p>
							<p className="truncate text-sm text-neutral-500">
								@{item.username} · ★ {item.fameRating.toFixed(1)}
								{item.city ? ` · ${item.city}` : ''}
							</p>
						</div>
					</Link>

					{actionLabel && onAction ? (
						<button
							type="button"
							onClick={() => onAction(item.id)}
							className="shrink-0 cursor-pointer rounded-xl border border-neutral-200 bg-neutral-100 px-4 py-2.5 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-200"
						>
							{actionLabel}
						</button>
					) : (
						<Link
							to={`/profile/${item.id}`}
							className="shrink-0 rounded-xl bg-neutral-100 px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-200"
						>
							Voir
						</Link>
					)}
				</div>
			))}
		</div>
	);
}

export function SocialDashboard() {
	const [mainTab, setMainTab] = useState<MainTab>('views');
	const [viewsTab, setViewsTab] = useState<ViewsTab>('visitors');
	const [likesTab, setLikesTab] = useState<LikesTab>('connections');
	const [data, setData] = useState<SocialDashboardData | null>(null);
	const [loading, setLoading] = useState(true);

	const loadDashboard = useCallback(async () => {
		try {
			const result = await fetchSocialDashboardApi();
			setData(result);
		} catch {
			setData({
				visitors: [],
				visitHistory: [],
				connections: [],
				likers: [],
				likes: [],
				blockedUsers: [],
			});
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		let active = true;

		async function run() {
			try {
				const result = await fetchSocialDashboardApi();
				if (active) setData(result);
			} catch {
				if (active) {
					setData({
						visitors: [],
						visitHistory: [],
						connections: [],
						likers: [],
						likes: [],
						blockedUsers: [],
					});
				}
			} finally {
				if (active) setLoading(false);
			}
		}

		void run();
		return () => {
			active = false;
		};
	}, []);

	const handleUnblock = async (userId: number) => {
		await unblockUserApi(userId);
		await loadDashboard();
	};

	const visitors = data?.visitors ?? [];
	const visitHistory = data?.visitHistory ?? [];
	const connections = data?.connections ?? [];
	const likers = data?.likers ?? [];
	const likes = data?.likes ?? [];
	const blocked = data?.blockedUsers ?? [];

	return (
		<div className="space-y-6 rounded-3xl border border-neutral-200/80 bg-neutral-50/60 p-6 sm:p-7">
			<div className="grid grid-cols-2 gap-2 rounded-2xl bg-neutral-200/70 p-1.5">
				<button
					type="button"
					onClick={() => setMainTab('views')}
					className={`cursor-pointer rounded-xl px-4 py-3 text-base font-semibold transition ${mainTab === 'views'
						? 'bg-primary text-white shadow-xs'
						: 'text-neutral-700 hover:bg-white/60'
						}`}
				>
					Vues du profil
				</button>
				<button
					type="button"
					onClick={() => setMainTab('likes')}
					className={`cursor-pointer rounded-xl px-4 py-3 text-base font-semibold transition ${mainTab === 'likes'
						? 'bg-primary text-white shadow-xs'
						: 'text-neutral-700 hover:bg-white/60'
						}`}
				>
					Likes & Connexions
				</button>
			</div>

			{loading && !data ? (
				<div className="flex min-h-40 items-center justify-center text-base text-neutral-500">
					Chargement...
				</div>
			) : mainTab === 'views' ? (
				<div className="space-y-5">
					<div className="flex flex-wrap gap-2">
						<button
							type="button"
							onClick={() => setViewsTab('visitors')}
							className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition ${viewsTab === 'visitors'
								? 'bg-neutral-900 text-white'
								: 'bg-white text-neutral-700 border border-neutral-200'
								}`}
						>
							Visiteurs ({visitors.length})
						</button>
						<button
							type="button"
							onClick={() => setViewsTab('history')}
							className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition ${viewsTab === 'history'
								? 'bg-neutral-900 text-white'
								: 'bg-white text-neutral-700 border border-neutral-200'
								}`}
						>
							Mes visites ({visitHistory.length})
						</button>
					</div>

					{viewsTab === 'visitors' ? (
						<SummaryList
							items={visitors}
							emptyText="Personne n'a encore visité votre profil."
						/>
					) : (
						<SummaryList
							items={visitHistory}
							emptyText="Vous n'avez encore visité aucun profil."
						/>
					)}
				</div>
			) : (
				<div className="space-y-5">
					<div className="flex flex-wrap gap-2">
						<button
							type="button"
							onClick={() => setLikesTab('connections')}
							className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition ${likesTab === 'connections'
								? 'bg-neutral-900 text-white'
								: 'bg-white text-neutral-700 border border-neutral-200'
								}`}
						>
							Connectés ({connections.length})
						</button>
						<button
							type="button"
							onClick={() => setLikesTab('likers')}
							className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition ${likesTab === 'likers'
								? 'bg-neutral-900 text-white'
								: 'bg-white text-neutral-700 border border-neutral-200'
								}`}
						>
							Reçus ({likers.length})
						</button>
						<button
							type="button"
							onClick={() => setLikesTab('likes')}
							className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition ${likesTab === 'likes'
								? 'bg-neutral-900 text-white'
								: 'bg-white text-neutral-700 border border-neutral-200'
								}`}
						>
							Donnés ({likes.length})
						</button>
						<button
							type="button"
							onClick={() => setLikesTab('blocked')}
							className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition ${likesTab === 'blocked'
								? 'bg-neutral-900 text-white'
								: 'bg-white text-neutral-700 border border-neutral-200'
								}`}
						>
							Bloqués ({blocked.length})
						</button>
					</div>

					{likesTab === 'connections' ? (
						<SummaryList
							items={connections}
							emptyText="Aucune connexion mutuelle pour le moment."
						/>
					) : likesTab === 'likers' ? (
						<SummaryList
							items={likers}
							emptyText="Aucun like reçu pour le moment."
						/>
					) : likesTab === 'likes' ? (
						<SummaryList
							items={likes}
							emptyText="Vous n'avez encore liké personne."
						/>
					) : (
						<SummaryList
							items={blocked}
							emptyText="Aucun utilisateur bloqué."
							actionLabel="Débloquer"
							onAction={handleUnblock}
						/>
					)}
				</div>
			)}
		</div>
	);
}
