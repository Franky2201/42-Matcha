import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import type { ExploreProfile } from '@matcha/shared';
import { useAuth } from '../hooks/useAuth';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { FilterSection } from '../components/home/Filter';
import { ProfileGrid } from '../components/home/ProfileGrid';
import { MapView } from '../components/home/MapView';
import { LocationRequiredGate } from '../components/home/LocationRequiredGate';
import { useUser } from '../context/UserContext';
import { FilterProvider, useFilter } from '../context/FilterContext';
import { ApiClientError } from '../services/api';
import { fetchExploreProfilesApi } from '../services/explore';
import { updateGdprConsentApi } from '../services/users';
import { getImageUrl } from '../utils/getImage';
import type { GridProfile } from '../types/ui';

const ITEMS_PER_PAGE = 20;

function HomeContent() {
	const { isAuthenticated, isLoading } = useAuth();
	const { user, setUserProfile } = useUser();
	const { filters, currentPage, setCurrentPage } = useFilter();

	const [exploreProfiles, setExploreProfiles] = useState<ExploreProfile[]>([]);
	const [totalCount, setTotalCount] = useState(0);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [acceptingGdpr, setAcceptingGdpr] = useState(false);

	const hasLocation =
		user?.latitude !== null &&
		user?.latitude !== undefined &&
		user?.longitude !== null &&
		user?.longitude !== undefined;

	useEffect(() => {
		if (!isAuthenticated || !user || !hasLocation) return;

		let active = true;

		async function run() {
			setLoading(true);
			setError(null);
			try {
				const response = await fetchExploreProfilesApi({
					limit: ITEMS_PER_PAGE,
					offset: (currentPage - 1) * ITEMS_PER_PAGE,
					ageMin: filters.ageMin !== '' ? Number(filters.ageMin) : null,
					ageMax: filters.ageMax !== '' ? Number(filters.ageMax) : null,
					fameMin: filters.fameMin !== '' ? Number(filters.fameMin) : null,
					fameMax: filters.fameMax !== '' ? Number(filters.fameMax) : null,
					distanceMax: filters.distanceMax !== '' ? Number(filters.distanceMax) : null,
					tags: filters.tags.length > 0 ? filters.tags : null,
					commonTagsMin: filters.commonTagsMin !== '' ? Number(filters.commonTagsMin) : null,
					searchLat: filters.searchLat,
					searchLng: filters.searchLng,
					searchCity: filters.searchCity || null,
					sortBy: filters.sortBy,
					sortOrder: filters.sortOrder,
				});
				if (!active) return;
				setExploreProfiles(response.profiles);
				setTotalCount(response.totalCount);
			} catch (err) {
				if (!active) return;
				setError(err instanceof ApiClientError ? err.message : 'Erreur lors du chargement des profils.');
			} finally {
				if (active) setLoading(false);
			}
		}

		void run();
		return () => {
			active = false;
		};
	}, [isAuthenticated, user, hasLocation, currentPage, filters]);

	const handleAcceptGdpr = async () => {
		setAcceptingGdpr(true);
		try {
			const updated = await updateGdprConsentApi({ consent: true });
			setUserProfile(updated);
		} finally {
			setAcceptingGdpr(false);
		}
	};

	if (isLoading) return null;
	if (!isAuthenticated) return <Navigate to="/login" replace />;
	if (!user) return null;

	const totalPages = Math.max(1, Math.ceil(totalCount / ITEMS_PER_PAGE));

	const gridProfiles: GridProfile[] = exploreProfiles.map((p) => ({
		id: p.id.toString(),
		firstname: p.firstname,
		lastname: p.lastname,
		age: p.age,
		gender: p.gender,
		fameRating: p.fameRating,
		distanceKm: p.distanceKm ?? null,
		city: p.city,
		commonTagsCount: p.commonTagsCount,
		tags: p.tags || [],
		avatarUrl: getImageUrl(p.photos?.[0], `${p.firstname}+${p.lastname}`),
		latitude: p.latitude,
		longitude: p.longitude,
	}));

	return (
		<div className="relative z-10 flex min-h-screen flex-col bg-zinc-100">
			<Header />

			<main className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col px-4 py-6 md:px-8">
				{!user.gdprConsent && (
					<div className="mb-4 flex flex-col items-start justify-between gap-3 rounded-2xl border border-primary/30 bg-white/80 p-4 text-sm text-neutral-800 shadow-xs sm:flex-row sm:items-center">
						<p>
							<strong>Respect de votre vie privée (RGPD) :</strong> confirmez votre consentement explicite au traitement de vos données de profil pour un matching personnalisé.
						</p>
						<button
							type="button"
							disabled={acceptingGdpr}
							onClick={handleAcceptGdpr}
							className="shrink-0 cursor-pointer rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white transition hover:bg-primary-hover disabled:opacity-50"
						>
							{acceptingGdpr ? 'Enregistrement...' : 'Accepter (RGPD)'}
						</button>
					</div>
				)}

				{!hasLocation ? (
					<LocationRequiredGate initialConsent={user.locationConsent} />
				) : (
					<>
						<FilterSection />

						<div className="my-4 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
							<div className="text-xs font-semibold text-neutral-600">
								<span>
									{totalCount} profil{totalCount > 1 ? 's' : ''} trouvé{totalCount > 1 ? 's' : ''}
								</span>
								{filters.searchCity && (
									<span className="ml-2">| Zone recherchée : {filters.searchCity}</span>
								)}
							</div>
						</div>

						{error && (
							<div className="mb-4 rounded-xl bg-red-100 p-4 text-center font-bold text-red-600">
								Erreur de chargement: {error}
							</div>
						)}

						<div className="flex flex-col gap-6 lg:flex-row lg:items-start">
							<div className="z-0 h-[450px] w-full overflow-hidden rounded-2xl border border-white/50 shadow-sm lg:sticky lg:top-24 lg:h-[calc(100vh-160px)] lg:flex-1">
								<MapView
									key={`${user.latitude}-${user.longitude}`}
									profiles={gridProfiles}
									userLat={user.latitude}
									userLng={user.longitude}
								/>
							</div>

							<div className="w-full lg:w-[400px] xl:w-[480px] lg:h-[calc(100vh-160px)] lg:overflow-y-auto lg:pr-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-neutral-300 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar]:w-1.5">
								{loading && gridProfiles.length === 0 ? (
									<div className="flex h-40 items-center justify-center font-bold text-neutral-500">
										Chargement des profils...
									</div>
								) : (
									<ProfileGrid
										profiles={gridProfiles}
										userTags={user.tags}
										currentPage={currentPage}
										totalPages={totalPages}
										isLoading={loading}
										onPageChange={setCurrentPage}
									/>
								)}
							</div>
						</div>
					</>
				)}
			</main>

			<Footer />
		</div>
	);
}

export default function Home() {
	return (
		<FilterProvider>
			<HomeContent />
		</FilterProvider>
	);
}
