import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ProfileSummary, SocialDashboardData } from '@matcha/shared';
import {
	fetchSocialDashboardApi,
	unblockUserApi,
} from '../../services/social';
import { getImageUrl } from '../../utils/getImage';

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
			<div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-black/10 bg-black/5 px-4 text-center text-sm text-neutral-500">
				{emptyText}
			</div>
		);
	}

	return (
		<div className="flex max-h-64 flex-col gap-2 overflow-y-auto pr-1">
			{items.map((item) => (
				<div
					key={item.id}
					className="flex items-center justify-between gap-3 rounded-xl bg-white/75 p-2.5 shadow-xs transition hover:bg-white"
				>
					<Link to={`/profile/${item.id}`} className="flex min-w-0 flex-1 items-center gap-3">
						<div className="relative shrink-0">
							<img
								src={getImageUrl(item.avatarPath, `${item.firstname}+${item.lastname}`)}
								alt={item.username}
								className="h-10 w-10 rounded-full object-cover"
							/>
							{item.isOnline && (
								<span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border border-white bg-emerald-500" />
							)}
						</div>
						<div className="min-w-0">
							<p className="truncate text-sm font-bold text-neutral-900">
								{item.firstname} {item.lastname}, {item.age}
							</p>
							<p className="truncate text-xs text-neutral-500">
								@{item.username} • ⭐ {item.fameRating.toFixed(1)}
								{item.city ? ` • ${item.city}` : ''}
							</p>
						</div>
					</Link>
					{actionLabel && onAction && (
						<button
							type="button"
							onClick={() => onAction(item.id)}
							className="shrink-0 cursor-pointer rounded-lg border border-neutral-200 bg-neutral-100 px-2.5 py-1 text-xs font-semibold text-neutral-700 hover:bg-neutral-200"
						>
							{actionLabel}
						</button>
					)}
				</div>
			))}
		</div>
	);
}

export function SocialDashboard() {
	const [viewsTab, setViewsTab] = useState<'visitors' | 'history'>('visitors');
	const [likesTab, setLikesTab] = useState<'connections' | 'likers' | 'likes' | 'blocked'>(
		'connections'
	);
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
		loadDashboard();
	}, [loadDashboard]);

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
		<div className="grid gap-6 sm:grid-cols-2">
			<div className="rounded-2xl border border-neutral-200/80 bg-neutral-50/60 p-6">
				<div className="mb-3 flex flex-wrap items-center justify-between gap-2">
					<h3 className="text-lg font-semibold text-neutral-800">Vues du profil</h3>
					<div className="flex gap-1 rounded-lg bg-neutral-200/70 p-0.5 text-xs font-semibold">
						<button
							type="button"
							onClick={() => setViewsTab('visitors')}
							className={`cursor-pointer rounded-md px-2.5 py-1 transition ${viewsTab === 'visitors' ? 'bg-primary text-white' : 'text-neutral-700'
								}`}
						>
							Visiteurs ({visitors.length})
						</button>
						<button
							type="button"
							onClick={() => setViewsTab('history')}
							className={`cursor-pointer rounded-md px-2.5 py-1 transition ${viewsTab === 'history' ? 'bg-primary text-white' : 'text-neutral-700'
								}`}
						>
							Mes visites ({visitHistory.length})
						</button>
					</div>
				</div>
				{loading && !data ? (
					<div className="flex h-36 items-center justify-center text-sm text-neutral-500">
						Chargement...
					</div>
				) : viewsTab === 'visitors' ? (
					<SummaryList items={visitors} emptyText="Personne n'a encore visité votre profil." />
				) : (
					<SummaryList items={visitHistory} emptyText="Vous n'avez encore visité aucun profil." />
				)}
			</div>

			<div className="rounded-2xl border border-neutral-200/80 bg-neutral-50/60 p-6">
				<div className="mb-3 flex flex-wrap items-center justify-between gap-2">
					<h3 className="text-lg font-semibold text-neutral-800">Likes & Connexions</h3>
					<div className="flex flex-wrap gap-1 rounded-lg bg-neutral-200/70 p-0.5 text-xs font-semibold">
						<button
							type="button"
							onClick={() => setLikesTab('connections')}
							className={`cursor-pointer rounded-md px-2 py-1 transition ${likesTab === 'connections' ? 'bg-primary text-white' : 'text-neutral-700'
								}`}
						>
							Connectés ({connections.length})
						</button>
						<button
							type="button"
							onClick={() => setLikesTab('likers')}
							className={`cursor-pointer rounded-md px-2 py-1 transition ${likesTab === 'likers' ? 'bg-primary text-white' : 'text-neutral-700'
								}`}
						>
							Reçus ({likers.length})
						</button>
						<button
							type="button"
							onClick={() => setLikesTab('likes')}
							className={`cursor-pointer rounded-md px-2 py-1 transition ${likesTab === 'likes' ? 'bg-primary text-white' : 'text-neutral-700'
								}`}
						>
							Donnés ({likes.length})
						</button>
						<button
							type="button"
							onClick={() => setLikesTab('blocked')}
							className={`cursor-pointer rounded-md px-2 py-1 transition ${likesTab === 'blocked' ? 'bg-neutral-800 text-white' : 'text-neutral-700'
								}`}
						>
							Bloqués ({blocked.length})
						</button>
					</div>
				</div>
				{loading && !data ? (
					<div className="flex h-36 items-center justify-center text-sm text-neutral-500">
						Chargement...
					</div>
				) : likesTab === 'connections' ? (
					<SummaryList
						items={connections}
						emptyText="Aucune connexion mutuelle pour le moment."
					/>
				) : likesTab === 'likers' ? (
					<SummaryList items={likers} emptyText="Aucun like reçu pour le moment." />
				) : likesTab === 'likes' ? (
					<SummaryList items={likes} emptyText="Vous n'avez encore liké personne." />
				) : (
					<SummaryList
						items={blocked}
						emptyText="Aucun utilisateur bloqué."
						actionLabel="Débloquer"
						onAction={handleUnblock}
					/>
				)}
			</div>
		</div>
	);
}
