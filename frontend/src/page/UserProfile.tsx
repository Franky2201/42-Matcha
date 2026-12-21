import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import type { PublicSocialProfile } from '@matcha/shared';
import { ArrowLeft, Ban, Flag, Heart, HeartOff, MessageCircle } from 'lucide-react';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { PrimaryButton, SecondaryButton } from '../components/ui/Button';
import { useUser } from '../context/UserContext';
import { useAuth } from '../hooks/useAuth';
import { ApiClientError } from '../services/api';
import {
	blockUserApi,
	fetchSocialUserProfileApi,
	likeUserApi,
	reportUserApi,
	unblockUserApi,
	unlikeUserApi,
} from '../services/social';
import { getImageUrl } from '../utils/getImage';

function formatLastConnection(dateStr?: string | null): string {
	if (!dateStr) return 'Dernière connexion inconnue';
	const date = new Date(dateStr);
	if (Number.isNaN(date.getTime())) return 'Dernière connexion inconnue';
	return `Dernière connexion le ${date.toLocaleDateString('fr-FR')} à ${date.toLocaleTimeString('fr-FR', {
		hour: '2-digit',
		minute: '2-digit',
	})}`;
}

function formatGender(gender?: string | null): string {
	if (gender === 'male') return 'Homme';
	if (gender === 'female') return 'Femme';
	return 'Non renseigné';
}

function formatPreference(pref: string): string {
	if (pref === 'male') return 'Hommes';
	if (pref === 'female') return 'Femmes';
	return 'Tous (bisexuel)';
}

export default function UserProfilePage() {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const { isAuthenticated, isLoading } = useAuth();
	const { user } = useUser();

	const [profile, setProfile] = useState<PublicSocialProfile | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);
	const [feedback, setFeedback] = useState<{
		type: 'success' | 'error';
		text: string;
	} | null>(null);
	const [showReportModal, setShowReportModal] = useState(false);
	const [reportReason, setReportReason] = useState('Faux compte / Usurpation');

	const [liking, setLiking] = useState(false);
	const [unliking, setUnliking] = useState(false);
	const [blocking, setBlocking] = useState(false);
	const [unblocking, setUnblocking] = useState(false);
	const [reporting, setReporting] = useState(false);

	const targetId = Number(id);

	const loadProfile = useCallback(async () => {
		if (!isAuthenticated || !user || !Number.isInteger(targetId) || targetId <= 0) {
			setLoading(false);
			return;
		}

		setLoading(true);
		setError(null);
		try {
			const data = await fetchSocialUserProfileApi(targetId, true);
			setProfile(data);
		} catch (err) {
			if (err instanceof ApiClientError) {
				setError(err.message);
			} else {
				setError('Profil introuvable.');
			}
		} finally {
			setLoading(false);
		}
	}, [isAuthenticated, user, targetId]);

	useEffect(() => {
		loadProfile();
	}, [loadProfile]);

	if (isLoading) return null;
	if (!isAuthenticated) return <Navigate to="/login" replace />;
	if (!user) return null;
	if (!id || !Number.isInteger(targetId) || targetId <= 0) return <Navigate to="/" replace />;

	const userHasPhoto = user.photos.length > 0;
	const normalizedUserTags = new Set(user.tags.map((t) => t.toLowerCase()));

	const handleLike = async () => {
		setFeedback(null);
		setLiking(true);
		try {
			const payload = await likeUserApi(targetId);
			if (payload.profile) setProfile(payload.profile);
			setFeedback({
				type: payload.success ? 'success' : 'error',
				text: payload.message,
			});
		} catch (err) {
			setFeedback({
				type: 'error',
				text: err instanceof ApiClientError ? err.message : 'Une erreur est survenue.',
			});
		} finally {
			setLiking(false);
		}
	};

	const handleUnlike = async () => {
		setFeedback(null);
		setUnliking(true);
		try {
			const payload = await unlikeUserApi(targetId);
			if (payload.profile) setProfile(payload.profile);
			setFeedback({
				type: payload.success ? 'success' : 'error',
				text: payload.message,
			});
		} catch (err) {
			setFeedback({
				type: 'error',
				text: err instanceof ApiClientError ? err.message : 'Une erreur est survenue.',
			});
		} finally {
			setUnliking(false);
		}
	};

	const handleBlock = async () => {
		setFeedback(null);
		setBlocking(true);
		try {
			const payload = await blockUserApi(targetId);
			if (payload.profile) setProfile(payload.profile);
			setFeedback({
				type: payload.success ? 'success' : 'error',
				text: payload.message,
			});
		} catch (err) {
			setFeedback({
				type: 'error',
				text: err instanceof ApiClientError ? err.message : 'Une erreur est survenue.',
			});
		} finally {
			setBlocking(false);
		}
	};

	const handleUnblock = async () => {
		setFeedback(null);
		setUnblocking(true);
		try {
			const payload = await unblockUserApi(targetId);
			if (payload.profile) setProfile(payload.profile);
			setFeedback({
				type: payload.success ? 'success' : 'error',
				text: payload.message,
			});
		} catch (err) {
			setFeedback({
				type: 'error',
				text: err instanceof ApiClientError ? err.message : 'Une erreur est survenue.',
			});
		} finally {
			setUnblocking(false);
		}
	};

	const handleReportSubmit = async (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		setFeedback(null);
		setReporting(true);
		try {
			const payload = await reportUserApi(targetId, reportReason);
			setShowReportModal(false);
			if (payload.profile) setProfile(payload.profile);
			setFeedback({
				type: payload.success ? 'success' : 'error',
				text: payload.message,
			});
		} catch (err) {
			setFeedback({
				type: 'error',
				text: err instanceof ApiClientError ? err.message : 'Une erreur est survenue.',
			});
		} finally {
			setReporting(false);
		}
	};

	const photos =
		profile?.photos && profile.photos.length > 0 ? profile.photos : [undefined];
	const activePhotoUrl = getImageUrl(
		photos[selectedPhotoIdx] || photos[0],
		profile ? `${profile.firstname}+${profile.lastname}` : 'User'
	);

	return (
		<div className="relative z-10 flex min-h-screen flex-col bg-neutral-50/70 bg-zinc-100">
			<Header />

			<main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 md:px-8">
				<div className="mb-6 flex items-center justify-between">
					<Link
						to="/"
						className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-semibold text-neutral-700 shadow-xs transition hover:bg-neutral-50 hover:text-neutral-900"
					>
						<ArrowLeft className="h-4 w-4" />
						Retour aux profils
					</Link>
				</div>

				{loading ? (
					<div className="flex flex-1 items-center justify-center rounded-3xl border border-neutral-200/80 bg-white p-12 font-semibold text-neutral-500">
						Chargement du profil...
					</div>
				) : error || !profile ? (
					<div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center font-semibold text-red-600">
						{error || 'Profil introuvable.'}
					</div>
				) : (
					<div className="flex flex-col gap-6">
						{feedback && (
							<div
								role="status"
								className={`rounded-2xl p-4 text-sm font-semibold ${feedback.type === 'success'
										? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
										: 'border border-red-200 bg-red-50 text-red-700'
									}`}
							>
								{feedback.text}
							</div>
						)}

						{profile.isBlockedByMe ? (
							<div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center">
								<span>
									<strong>Profil bloqué :</strong> cet utilisateur n&apos;apparaît plus dans vos recherches et le chat est désactivé.
								</span>
								<SecondaryButton
									onClick={handleUnblock}
									isLoading={unblocking}
									loadingText="Déblocage..."
									className="h-10 shrink-0 rounded-xl border-red-300 px-4 text-xs text-red-700 hover:bg-red-100"
								>
									Débloquer
								</SecondaryButton>
							</div>
						) : profile.hasBlockedMe ? (
							<div className="rounded-2xl border border-neutral-200 bg-neutral-100 p-4 text-sm font-medium text-neutral-700">
								Cet utilisateur a restreint les interactions avec votre compte.
							</div>
						) : (
							<div className="flex flex-wrap gap-3">
								{profile.isConnected && (
									<div className="w-full rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm font-semibold text-emerald-900">
										✨ Vous avez matché mutuellement ! Vous pouvez désormais échanger en DM.
									</div>
								)}
								{!profile.isConnected && profile.likedMe && (
									<div className="w-full rounded-2xl border border-pink-200 bg-pink-50 px-5 py-3.5 text-sm font-semibold text-pink-900">
										❤️ Ce profil vous a liké ! Cliquez sur MATCH pour vous connecter.
									</div>
								)}
								{!profile.isConnected && profile.iLiked && (
									<div className="w-full rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-sm font-semibold text-amber-900">
										👍 Vous avez liké ce profil. En attente de son retour.
									</div>
								)}
							</div>
						)}

						<div className="grid gap-8 lg:grid-cols-12">
							<div className="flex flex-col gap-4 lg:col-span-5">
								<div className="relative aspect-[3/4] w-full overflow-hidden rounded-3xl border border-neutral-200/80 bg-white shadow-xs">
									<img
										src={activePhotoUrl}
										alt={`${profile.firstname} ${profile.lastname}`}
										className="h-full w-full object-cover"
									/>
									<div className="absolute top-4 right-4 left-4 flex items-center justify-between">
										<span
											className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold backdrop-blur-md ${profile.isOnline
													? 'bg-emerald-500/90 text-white'
													: 'bg-black/60 text-neutral-200'
												}`}
										>
											<span
												className={`h-2 w-2 rounded-full ${profile.isOnline ? 'bg-white' : 'bg-neutral-400'
													}`}
											/>
											{profile.isOnline ? 'En ligne' : 'Hors ligne'}
										</span>
										<span className="rounded-full bg-black/60 px-3 py-1 text-xs font-bold text-amber-300 backdrop-blur-md">
											⭐ {profile.fameRating.toFixed(2)} / 5
										</span>
									</div>
								</div>

								{profile.photos.length > 1 && (
									<div className="grid grid-cols-5 gap-2">
										{profile.photos.map((photo, idx) => (
											<button
												key={idx}
												type="button"
												onClick={() => setSelectedPhotoIdx(idx)}
												className={`aspect-square cursor-pointer overflow-hidden rounded-xl border-2 transition ${selectedPhotoIdx === idx
														? 'border-primary shadow-sm'
														: 'border-neutral-200 opacity-75 hover:opacity-100'
													}`}
											>
												<img
													src={getImageUrl(photo)}
													alt={`Photo ${idx + 1}`}
													className="h-full w-full object-cover"
												/>
											</button>
										))}
									</div>
								)}

								{!profile.isBlockedByMe && !profile.hasBlockedMe && (
									<div className="flex items-center justify-center gap-3 pt-1">
										<button
											type="button"
											onClick={() => setShowReportModal(true)}
											disabled={profile.isReportedByMe}
											className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-4 py-2 text-xs font-medium text-neutral-500 transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
										>
											<Flag className="h-3.5 w-3.5" />
											{profile.isReportedByMe ? 'Déjà signalé' : 'Signaler'}
										</button>
										<button
											type="button"
											onClick={handleBlock}
											disabled={blocking}
											className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-4 py-2 text-xs font-medium text-neutral-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
										>
											<Ban className="h-3.5 w-3.5" />
											{blocking ? 'Blocage...' : 'Bloquer'}
										</button>
									</div>
								)}
							</div>

							<div className="flex flex-col gap-6 lg:col-span-7">
								<section className="rounded-3xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:p-8">
									<div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-100 pb-5">
										<div>
											<h1 className="text-3xl font-bold tracking-tight text-neutral-900">
												{profile.firstname} {profile.lastname}, {profile.age} ans
											</h1>
											<p className="mt-1 text-sm font-medium text-neutral-500">
												@{profile.username}
											</p>
										</div>
										<div className="text-right">
											<p className="text-xs font-bold tracking-wider text-neutral-400 uppercase">
												Popularité
											</p>
											<p className="text-xl font-bold text-amber-600">
												⭐ {profile.fameRating.toFixed(2)} / 5
											</p>
										</div>
									</div>

									<div className="mt-5 grid gap-4 sm:grid-cols-2">
										<div className="rounded-2xl border border-neutral-100 bg-neutral-50/70 p-4">
											<p className="text-xs font-bold text-neutral-400 uppercase">
												Statut
											</p>
											<p className="mt-1 text-sm font-semibold text-neutral-800">
												{profile.isOnline
													? '🟢 Actuellement en ligne'
													: formatLastConnection(profile.lastConnection)}
											</p>
										</div>
										<div className="rounded-2xl border border-neutral-100 bg-neutral-50/70 p-4">
											<p className="text-xs font-bold text-neutral-400 uppercase">
												Localisation
											</p>
											<p className="mt-1 text-sm font-semibold text-neutral-800">
												{profile.city || 'Ville non renseignée'}
												{profile.distanceKm !== null &&
													profile.distanceKm !== undefined
													? ` (à ${profile.distanceKm} km)`
													: ''}
											</p>
										</div>
										<div className="rounded-2xl border border-neutral-100 bg-neutral-50/70 p-4">
											<p className="text-xs font-bold text-neutral-400 uppercase">
												Genre
											</p>
											<p className="mt-1 text-sm font-semibold text-neutral-800">
												{formatGender(profile.gender)}
											</p>
										</div>
										<div className="rounded-2xl border border-neutral-100 bg-neutral-50/70 p-4">
											<p className="text-xs font-bold text-neutral-400 uppercase">
												Orientation / Recherche
											</p>
											<p className="mt-1 text-sm font-semibold text-neutral-800">
												{formatPreference(profile.preference)}
											</p>
										</div>
									</div>

									<div className="mt-6">
										<h2 className="text-sm font-bold text-neutral-600 uppercase">
											Biographie
										</h2>
										<p className="mt-2 rounded-2xl border border-neutral-100 bg-neutral-50/70 p-4 text-base leading-relaxed font-normal text-neutral-700">
											{profile.biography || 'Aucune biographie renseignée.'}
										</p>
									</div>

									<div className="mt-6">
										<div className="flex items-center justify-between">
											<h2 className="text-sm font-bold text-neutral-600 uppercase">
												Centres d&apos;intérêt
											</h2>
											{profile.commonTagsCount > 0 && (
												<span className="rounded-full bg-primary/10 px-3 py-0.5 text-xs font-bold text-primary">
													{profile.commonTagsCount} en commun
												</span>
											)}
										</div>
										{profile.tags.length === 0 ? (
											<p className="mt-2 text-sm text-neutral-500">
												Aucun tag renseigné.
											</p>
										) : (
											<div className="mt-3 flex flex-wrap gap-2">
												{profile.tags.map((tag) => {
													const isCommon = normalizedUserTags.has(
														tag.toLowerCase()
													);
													return (
														<span
															key={tag}
															className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${isCommon
																	? 'bg-primary text-white'
																	: 'border border-neutral-200 bg-neutral-50 text-neutral-700'
																}`}
														>
															#{tag}
														</span>
													);
												})}
											</div>
										)}
									</div>
								</section>

								{!profile.isBlockedByMe && !profile.hasBlockedMe && (
									<section className="rounded-3xl border border-neutral-200/80 bg-white p-6 shadow-xs">
										<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
											{profile.iLiked ? (
												profile.isConnected ? (
													<SecondaryButton
														fullWidth
														onClick={handleUnlike}
														isLoading={unliking}
														loadingText="Traitement..."
														leftIcon={<HeartOff className="h-5 w-5" />}
														className="h-16 border-red-200 text-lg text-red-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
													>
														UNMATCH
													</SecondaryButton>
												) : (
													<PrimaryButton
														fullWidth
														onClick={handleUnlike}
														isLoading={unliking}
														loadingText="Traitement..."
														leftIcon={<HeartOff className="h-5 w-5" />}
														className="h-16 text-lg"
													>
														UNMATCH
													</PrimaryButton>
												)
											) : (
												<PrimaryButton
													fullWidth
													onClick={handleLike}
													disabled={!userHasPhoto}
													isLoading={liking}
													loadingText="Envoi..."
													leftIcon={<Heart className="h-5 w-5" />}
													className="h-16 text-lg"
												>
													MATCH
												</PrimaryButton>
											)}

											{profile.canChat ? (
												<PrimaryButton
													fullWidth
													onClick={() => navigate(`/chat/${profile.id}`)}
													leftIcon={<MessageCircle className="h-5 w-5" />}
													className="h-16 text-lg"
												>
													DM
												</PrimaryButton>
											) : (
												<SecondaryButton
													fullWidth
													disabled
													title="Disponible lorsque le match est réciproque"
													leftIcon={<MessageCircle className="h-5 w-5" />}
													className="h-16 text-lg"
												>
													DM
												</SecondaryButton>
											)}
										</div>

										{!profile.iLiked && !userHasPhoto && (
											<p className="mt-3 text-center text-sm font-medium text-amber-700">
												Vous devez{' '}
												<Link to="/profile?tab=edit" className="underline">
													ajouter une photo de profil
												</Link>{' '}
												pour pouvoir matcher.
											</p>
										)}
									</section>
								)}
							</div>
						</div>
					</div>
				)}
			</main>

			{showReportModal && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
					<form
						onSubmit={handleReportSubmit}
						className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
					>
						<h3 className="text-lg font-bold text-neutral-900">
							Signaler ce profil comme faux compte
						</h3>
						<p className="mt-1 text-sm font-normal text-neutral-500">
							Précisez la raison de votre signalement :
						</p>
						<textarea
							value={reportReason}
							onChange={(e) => setReportReason(e.target.value)}
							rows={3}
							maxLength={300}
							className="mt-3 w-full rounded-2xl border border-neutral-200 p-3.5 text-sm text-neutral-800 focus:border-primary focus:outline-hidden focus:ring-4 focus:ring-primary/10"
						/>
						<div className="mt-4 flex justify-end gap-3">
							<SecondaryButton
								onClick={() => setShowReportModal(false)}
								className="h-11 rounded-xl px-4 text-sm"
							>
								Annuler
							</SecondaryButton>
							<PrimaryButton
								type="submit"
								isLoading={reporting}
								loadingText="Envoi..."
								className="h-11 rounded-xl px-5 text-sm"
							>
								Confirmer
							</PrimaryButton>
						</div>
					</form>
				</div>
			)}

			<Footer />
		</div>
	);
}
