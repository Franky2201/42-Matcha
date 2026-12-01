import { Link } from 'react-router-dom';
import type { GridProfile } from '../../types/ui';

interface ProfileGridProps {
	profiles: GridProfile[];
	userTags?: string[];
	currentPage: number;
	totalPages: number;
	isLoading?: boolean;
	onPageChange: (page: number) => void;
}

export function ProfileGrid({
	profiles,
	userTags = [],
	currentPage,
	totalPages,
	isLoading = false,
	onPageChange,
}: ProfileGridProps) {
	const normalizedUserTags = new Set(userTags.map((t) => t.toLowerCase()));

	return (
		<div className="flex w-full flex-col gap-4 pb-6">
			{profiles.length === 0 && !isLoading ? (
				<div className="flex w-full items-center justify-center rounded-2xl border border-white/50 bg-white/40 p-8 text-center font-bold text-neutral-500">
					Aucun profil ne correspond à vos critères.
				</div>
			) : (
				<div className={`flex flex-col gap-4 transition-opacity duration-300 ${isLoading ? 'pointer-events-none opacity-50' : 'opacity-100'}`}>
					{profiles.map((profile) => (
						<Link
							to={`/profile/${profile.id}`}
							key={profile.id}
							className="group flex h-36 w-full cursor-pointer overflow-hidden rounded-2xl border border-white/60 bg-white/60 shadow-sm backdrop-blur-md transition-all hover:-translate-y-1 hover:shadow-md"
						>
							<div className="relative h-full w-28 shrink-0 overflow-hidden sm:w-36">
								<img
									src={profile.avatarUrl}
									alt={`${profile.firstname} ${profile.lastname}`}
									className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
								/>
								<div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-80" />
								<div className="absolute bottom-2 left-2 flex flex-col gap-1">
									{profile.commonTagsCount > 0 && (
										<span className="w-fit rounded-full bg-primary/90 px-2 py-0.5 text-[9px] font-bold text-white shadow-sm backdrop-blur-md">
											{profile.commonTagsCount} en commun
										</span>
									)}
								</div>
							</div>

							<div className="flex flex-1 flex-col justify-center p-3 sm:p-4">
								<div className="flex items-start justify-between gap-2">
									<h3 className="truncate font-bold text-neutral-800">
										{profile.firstname} {profile.lastname}, {profile.age}
									</h3>
									<span className="shrink-0 rounded-full bg-black/5 px-2 py-0.5 text-[10px] font-bold text-amber-500">
										⭐ {profile.fameRating.toFixed(1)}
									</span>
								</div>

								<div className="mt-1 flex items-center gap-1 text-xs font-medium text-neutral-500">
									<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
										<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
										<circle cx="12" cy="10" r="3" />
									</svg>
									<span className="truncate">
										{profile.distanceKm !== null
											? `À ${profile.distanceKm} km${profile.city ? ` • ${profile.city}` : ''}`
											: profile.city || 'Distance non renseignée'}
									</span>
								</div>

								<div className="mt-2.5 flex flex-wrap gap-1.5">
									{profile.tags.slice(0, 3).map((tag) => {
										const isCommon = normalizedUserTags.has(tag.toLowerCase());
										return (
											<span
												key={tag}
												className={`rounded-md px-1.5 py-0.5 text-[9px] font-semibold tracking-wide ${
													isCommon
														? 'bg-primary/10 text-primary'
														: 'bg-neutral-200/60 text-neutral-600'
												}`}
											>
												#{tag}
											</span>
										);
									})}
									{profile.tags.length > 3 && (
										<span className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-[9px] font-semibold text-neutral-500">
											+{profile.tags.length - 3}
										</span>
									)}
								</div>
							</div>
						</Link>
					))}
				</div>
			)}

			{totalPages > 0 && (
				<div className="mt-2 flex items-center justify-center gap-2">
					<button
						onClick={() => onPageChange(currentPage - 1)}
						disabled={currentPage === 1 || isLoading}
						className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white font-bold text-neutral-800 shadow-sm transition hover:bg-neutral-50 focus:outline-hidden focus:ring-2 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
					>
						<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
					</button>

					<span className="min-w-[3rem] text-center text-xs font-semibold text-neutral-600">
						{currentPage} / {totalPages}
					</span>

					<button
						onClick={() => onPageChange(currentPage + 1)}
						disabled={currentPage >= totalPages || isLoading}
						className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white font-bold text-neutral-800 shadow-sm transition hover:bg-neutral-50 focus:outline-hidden focus:ring-2 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
					>
						<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
					</button>
				</div>
			)}
		</div>
	);
}
