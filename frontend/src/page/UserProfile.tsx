import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@apollo/client/react';
import { useAuth } from '../hooks/useAuth';
import { useUser } from '../context/UserContext';
import { useRealtime } from '../context/RealtimeContext';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { getImageUrl } from '../utils/getImage';
import {
	BLOCK_USER_MUTATION,
	CHAT_MESSAGES_QUERY,
	LIKE_USER_MUTATION,
	MARK_MESSAGES_READ_MUTATION,
	REPORT_USER_MUTATION,
	SEND_MESSAGE_MUTATION,
	UNBLOCK_USER_MUTATION,
	UNLIKE_USER_MUTATION,
	USER_PROFILE_QUERY,
} from '../services/social';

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
	const { isAuthenticated } = useAuth();
	const { user } = useUser();
	const { refreshRealtime } = useRealtime();

	const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);
	const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
	const [showReportModal, setShowReportModal] = useState(false);
	const [reportReason, setReportReason] = useState('Faux compte / Usurpation');
	const [chatInput, setChatInput] = useState('');

	const { data, loading, error } = useQuery(USER_PROFILE_QUERY, {
		variables: { userId: id || '', recordVisit: true },
		skip: !isAuthenticated || !user || !id,
		fetchPolicy: 'network-only',
	});

	const profile = data?.userProfile;

	const {
		data: chatData,
		refetch: refetchChat,
	} = useQuery(CHAT_MESSAGES_QUERY, {
		variables: { userId: id || '' },
		skip: !isAuthenticated || !id || !profile?.canChat,
		pollInterval: profile?.canChat ? 2500 : 0,
		fetchPolicy: 'network-only',
	});

	const [markMessagesRead] = useMutation(MARK_MESSAGES_READ_MUTATION);

	const hasUnreadChat = (chatData?.chatMessages || []).some(
		(m) => m.senderId === id && !m.isRead
	);

	useEffect(() => {
		if (!id || !profile?.canChat || !hasUnreadChat) return;
		void markMessagesRead({ variables: { userId: id } }).then(() => {
			void refreshRealtime();
		});
	}, [id, profile?.canChat, hasUnreadChat, markMessagesRead, refreshRealtime]);

	const [likeUser, { loading: liking }] = useMutation(LIKE_USER_MUTATION);
	const [unlikeUser, { loading: unliking }] = useMutation(UNLIKE_USER_MUTATION);
	const [blockUser, { loading: blocking }] = useMutation(BLOCK_USER_MUTATION);
	const [unblockUser, { loading: unblocking }] = useMutation(UNBLOCK_USER_MUTATION);
	const [reportUser, { loading: reporting }] = useMutation(REPORT_USER_MUTATION);
	const [sendMessage, { loading: sendingMsg }] = useMutation(SEND_MESSAGE_MUTATION);

	if (!isAuthenticated) return <Navigate to="/login" replace />;
	if (!user) return null;
	if (!id) return <Navigate to="/" replace />;

	const userHasPhoto = user.photos.length > 0;
	const normalizedUserTags = new Set(user.tags.map((t) => t.toLowerCase()));

	const handleLike = async () => {
		setFeedback(null);
		try {
			const res = await likeUser({ variables: { userId: id } });
			const payload = res.data?.likeUser;
			if (payload) {
				setFeedback({
					type: payload.success ? 'success' : 'error',
					text: payload.message,
				});
			}
		} catch (e) {
			setFeedback({ type: 'error', text: (e as Error).message });
		}
	};

	const handleUnlike = async () => {
		setFeedback(null);
		try {
			const res = await unlikeUser({ variables: { userId: id } });
			const payload = res.data?.unlikeUser;
			if (payload) {
				setFeedback({
					type: payload.success ? 'success' : 'error',
					text: payload.message,
				});
			}
		} catch (e) {
			setFeedback({ type: 'error', text: (e as Error).message });
		}
	};

	const handleBlock = async () => {
		setFeedback(null);
		try {
			const res = await blockUser({ variables: { userId: id } });
			const payload = res.data?.blockUser;
			if (payload) {
				setFeedback({
					type: payload.success ? 'success' : 'error',
					text: payload.message,
				});
			}
		} catch (e) {
			setFeedback({ type: 'error', text: (e as Error).message });
		}
	};

	const handleUnblock = async () => {
		setFeedback(null);
		try {
			const res = await unblockUser({ variables: { userId: id } });
			const payload = res.data?.unblockUser;
			if (payload) {
				setFeedback({
					type: payload.success ? 'success' : 'error',
					text: payload.message,
				});
			}
		} catch (e) {
			setFeedback({ type: 'error', text: (e as Error).message });
		}
	};

	const handleReportSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setFeedback(null);
		try {
			const res = await reportUser({
				variables: { userId: id, reason: reportReason },
			});
			const payload = res.data?.reportUser;
			setShowReportModal(false);
			if (payload) {
				setFeedback({
					type: payload.success ? 'success' : 'error',
					text: payload.message,
				});
			}
		} catch (e) {
			setFeedback({ type: 'error', text: (e as Error).message });
		}
	};

	const handleSendMessage = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!chatInput.trim() || !profile?.canChat) return;
		try {
			await sendMessage({
				variables: { userId: id, content: chatInput.trim() },
			});
			setChatInput('');
			await refetchChat();
		} catch (e) {
			setFeedback({ type: 'error', text: (e as Error).message });
		}
	};

	const photos = profile?.photos && profile.photos.length > 0 ? profile.photos : [undefined];
	const activePhotoUrl = getImageUrl(
		photos[selectedPhotoIdx] || photos[0],
		profile ? `${profile.firstname}+${profile.lastname}` : 'User'
	);

	return (
		<div className="relative z-10 flex min-h-screen flex-col bg-zinc-200">
			<Header />

			<main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 md:px-8">
				<div className="mb-6 flex items-center justify-between">
					<Link
						to="/"
						className="inline-flex items-center gap-2 rounded-xl bg-white/70 px-4 py-2 text-sm font-semibold text-neutral-800 shadow-xs transition hover:bg-white"
					>
						← Retour aux profils
					</Link>
				</div>

				{loading ? (
					<div className="flex flex-1 items-center justify-center rounded-3xl border border-white/50 bg-white/60 p-12 font-bold text-neutral-500">
						Chargement du profil...
					</div>
				) : error || !profile ? (
					<div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center font-semibold text-red-600">
						{error ? error.message : 'Profil introuvable.'}
					</div>
				) : (
					<div className="flex flex-col gap-8">
						{feedback && (
							<div
								className={`rounded-2xl p-4 text-sm font-semibold ${
									feedback.type === 'success'
										? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
										: 'border border-red-200 bg-red-50 text-red-700'
								}`}
							>
								{feedback.text}
							</div>
						)}

						{/* Relationship status banners */}
						{profile.isBlockedByMe ? (
							<div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center">
								<span>
									<strong>Profil bloqué :</strong> cet utilisateur n'apparaît plus dans vos recherches, ne génère plus de notifications et le chat est désactivé.
								</span>
								<button
									type="button"
									onClick={handleUnblock}
									disabled={unblocking}
									className="shrink-0 cursor-pointer rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
								>
									{unblocking ? 'Déblocage...' : 'Débloquer'}
								</button>
							</div>
						) : profile.hasBlockedMe ? (
							<div className="rounded-2xl border border-neutral-300 bg-neutral-100 p-4 text-sm font-medium text-neutral-700">
								Cet utilisateur a restreint les interactions avec votre compte.
							</div>
						) : (
							<div className="flex flex-wrap gap-3">
								{profile.isConnected && (
									<div className="flex w-full flex-col items-start justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900 sm:flex-row sm:items-center">
										<span>
											✨ <strong>Vous êtes connectés !</strong> Vous vous êtes mutuellement likés et pouvez discuter.
										</span>
										<button
											type="button"
											onClick={handleUnlike}
											disabled={unliking}
											className="shrink-0 cursor-pointer rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
										>
											{unliking ? '...' : 'Se déconnecter / Retirer le like'}
										</button>
									</div>
								)}
								{!profile.isConnected && profile.likedMe && (
									<div className="w-full rounded-2xl border border-pink-300 bg-pink-50 p-4 text-sm font-semibold text-pink-900">
										❤️ Ce profil vous a liké ! Likez son profil en retour pour vous connecter et commencer à discuter.
									</div>
								)}
								{!profile.isConnected && profile.iLiked && (
									<div className="w-full rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
										👍 Vous avez liké ce profil. En attente d'un like en retour pour être connectés.
									</div>
								)}
							</div>
						)}

						<div className="grid gap-8 lg:grid-cols-12">
							{/* Left column: Photos & Main Actions */}
							<div className="flex flex-col gap-4 lg:col-span-5">
								<div className="relative aspect-[3/4] w-full overflow-hidden rounded-3xl border border-white/60 bg-white/40 shadow-xl">
									<img
										src={activePhotoUrl}
										alt={`${profile.firstname} ${profile.lastname}`}
										className="h-full w-full object-cover"
									/>
									<div className="absolute top-4 right-4 left-4 flex items-center justify-between">
										<span
											className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold backdrop-blur-md ${
												profile.isOnline
													? 'bg-emerald-500/90 text-white'
													: 'bg-black/60 text-neutral-200'
											}`}
										>
											<span
												className={`h-2 w-2 rounded-full ${
													profile.isOnline ? 'bg-white' : 'bg-neutral-400'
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
												className={`aspect-square cursor-pointer overflow-hidden rounded-xl border-2 transition ${
													selectedPhotoIdx === idx
														? 'border-primary shadow-md'
														: 'border-white/50 opacity-75 hover:opacity-100'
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

								{/* Action Buttons */}
								{!profile.isBlockedByMe && !profile.hasBlockedMe && (
									<div className="flex flex-col gap-3 rounded-2xl border border-white/50 bg-white/70 p-4 shadow-sm backdrop-blur-lg">
										{profile.iLiked ? (
											<button
												type="button"
												onClick={handleUnlike}
												disabled={unliking}
												className="w-full cursor-pointer rounded-xl border border-red-200 bg-red-50 px-4 py-3 font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
											>
												{unliking
													? 'Traitement...'
													: profile.isConnected
														? '💔 Se déconnecter (Retirer le like)'
														: '💔 Retirer mon like'}
											</button>
										) : (
											<>
												<button
													type="button"
													onClick={handleLike}
													disabled={liking || !userHasPhoto}
													className="w-full cursor-pointer rounded-xl bg-primary px-4 py-3 font-bold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
												>
													{liking ? 'Envoi...' : '❤️ Liker la photo de profil'}
												</button>
												{!userHasPhoto && (
													<p className="text-center text-xs font-medium text-amber-700">
														Vous devez{' '}
														<Link to="/profile" className="underline">
															ajouter une photo de profil
														</Link>{' '}
														pour pouvoir liker un utilisateur.
													</p>
												)}
											</>
										)}

										<div className="grid grid-cols-2 gap-2">
											<button
												type="button"
												onClick={() => setShowReportModal(true)}
												disabled={profile.isReportedByMe}
												className="cursor-pointer rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
											>
												{profile.isReportedByMe ? '🚩 Déjà signalé' : '🚩 Signaler faux compte'}
											</button>
											<button
												type="button"
												onClick={handleBlock}
												disabled={blocking}
												className="cursor-pointer rounded-xl border border-neutral-300 bg-neutral-100 px-3 py-2 text-xs font-bold text-neutral-700 transition hover:bg-neutral-200 disabled:opacity-50"
											>
												{blocking ? 'Blocage...' : '🚫 Bloquer'}
											</button>
										</div>
									</div>
								)}
							</div>

							{/* Right column: Full Details & Chat */}
							<div className="flex flex-col gap-6 lg:col-span-7">
								<section className="rounded-3xl border border-white/50 bg-white/70 p-6 shadow-xl backdrop-blur-2xl sm:p-8">
									<div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-200/70 pb-5">
										<div>
											<h1 className="text-3xl font-bold tracking-tight text-neutral-900">
												{profile.firstname} {profile.lastname}, {profile.age} ans
											</h1>
											<p className="mt-1 text-sm font-medium text-neutral-500">
												@{profile.username}
											</p>
										</div>
										<div className="text-right">
											<p className="text-xs font-bold tracking-wider text-neutral-500 uppercase">
												Popularité
											</p>
											<p className="text-xl font-bold text-amber-600">
												⭐ {profile.fameRating.toFixed(2)} / 5
											</p>
										</div>
									</div>

									<div className="mt-5 grid gap-4 sm:grid-cols-2">
										<div className="rounded-2xl bg-white/60 p-4">
											<p className="text-xs font-bold text-neutral-500 uppercase">Statut</p>
											<p className="mt-1 text-sm font-semibold text-neutral-800">
												{profile.isOnline
													? '🟢 Actuellement en ligne'
													: formatLastConnection(profile.lastConnection)}
											</p>
										</div>
										<div className="rounded-2xl bg-white/60 p-4">
											<p className="text-xs font-bold text-neutral-500 uppercase">Localisation</p>
											<p className="mt-1 text-sm font-semibold text-neutral-800">
												{profile.city || 'Ville non renseignée'}
												{profile.distanceKm !== null && profile.distanceKm !== undefined
													? ` (à ${profile.distanceKm} km)`
													: ''}
											</p>
										</div>
										<div className="rounded-2xl bg-white/60 p-4">
											<p className="text-xs font-bold text-neutral-500 uppercase">Genre</p>
											<p className="mt-1 text-sm font-semibold text-neutral-800">
												{formatGender(profile.gender)}
											</p>
										</div>
										<div className="rounded-2xl bg-white/60 p-4">
											<p className="text-xs font-bold text-neutral-500 uppercase">
												Orientation / Recherche
											</p>
											<p className="mt-1 text-sm font-semibold text-neutral-800">
												{formatPreference(profile.preference)}
											</p>
										</div>
									</div>

									<div className="mt-6">
										<h2 className="text-sm font-bold text-neutral-700 uppercase">Biographie</h2>
										<p className="mt-2 rounded-2xl bg-white/60 p-4 text-sm leading-relaxed text-neutral-700">
											{profile.biography || 'Aucune biographie renseignée.'}
										</p>
									</div>

									<div className="mt-6">
										<div className="flex items-center justify-between">
											<h2 className="text-sm font-bold text-neutral-700 uppercase">
												Centres d'intérêt
											</h2>
											{profile.commonTagsCount > 0 && (
												<span className="rounded-full bg-primary/15 px-3 py-0.5 text-xs font-bold text-primary">
													{profile.commonTagsCount} en commun
												</span>
											)}
										</div>
										{profile.tags.length === 0 ? (
											<p className="mt-2 text-sm text-neutral-500">Aucun tag renseigné.</p>
										) : (
											<div className="mt-2 flex flex-wrap gap-2">
												{profile.tags.map((tag) => {
													const isCommon = normalizedUserTags.has(tag.toLowerCase());
													return (
														<span
															key={tag}
															className={`rounded-full px-3 py-1 text-xs font-semibold ${
																isCommon
																	? 'bg-primary text-white'
																	: 'bg-white text-neutral-700'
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

								{/* Chat Section */}
								<section className="rounded-3xl border border-white/50 bg-white/70 p-6 shadow-xl backdrop-blur-2xl">
									<div className="flex items-center justify-between border-b border-neutral-200/70 pb-3">
										<h2 className="text-lg font-bold text-neutral-900">Discussion</h2>
										<div className="flex items-center gap-2">
											{profile.canChat && (
												<Link
													to={`/chat/${profile.id}`}
													className="rounded-full bg-primary/10 px-3 py-0.5 text-xs font-bold text-primary hover:bg-primary/20"
												>
													Ouvrir dans le Chat
												</Link>
											)}
											<span
												className={`rounded-full px-3 py-0.5 text-xs font-bold ${
													profile.canChat
														? 'bg-emerald-100 text-emerald-700'
														: 'bg-neutral-200 text-neutral-600'
												}`}
											>
												{profile.canChat ? 'Activée' : 'Désactivée'}
											</span>
										</div>
									</div>

									{profile.canChat ? (
										<div className="mt-4 flex flex-col gap-4">
											<div className="flex max-h-64 flex-col gap-2 overflow-y-auto rounded-2xl bg-white/60 p-4">
												{(chatData?.chatMessages || []).length === 0 ? (
													<p className="text-center text-xs text-neutral-500">
														Vous êtes connectés ! Envoyez le premier message.
													</p>
												) : (
													(chatData?.chatMessages || []).map((msg) => {
														const isMine = msg.senderId !== profile.id;
														return (
															<div
																key={msg.id}
																className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${
																	isMine
																		? 'self-end bg-primary text-white'
																		: 'self-start bg-white text-neutral-800 shadow-xs'
																}`}
															>
																<p>{msg.content}</p>
															</div>
														);
													})
												)}
											</div>
											<form onSubmit={handleSendMessage} className="flex gap-2">
												<input
													type="text"
													value={chatInput}
													onChange={(e) => setChatInput(e.target.value)}
													placeholder={`Écrire à ${profile.firstname}...`}
													className="h-11 flex-1 rounded-xl border border-neutral-200 bg-white px-4 text-sm text-neutral-800 focus:border-primary focus:outline-hidden"
												/>
												<button
													type="submit"
													disabled={sendingMsg || !chatInput.trim()}
													className="h-11 cursor-pointer rounded-xl bg-primary px-5 text-sm font-bold text-white transition hover:bg-primary-hover disabled:opacity-50"
												>
													Envoyer
												</button>
											</form>
										</div>
									) : (
										<p className="mt-4 rounded-2xl bg-neutral-100/80 p-4 text-sm text-neutral-600">
											{profile.isBlockedByMe || profile.hasBlockedMe
												? 'Le chat est désactivé car cet utilisateur est bloqué.'
												: 'Le chat est uniquement disponible lorsque vous êtes mutuellement connectés (like réciproque).'}
										</p>
									)}
								</section>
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
						<p className="mt-1 text-xs text-neutral-600">
							Précisez la raison de votre signalement :
						</p>
						<textarea
							value={reportReason}
							onChange={(e) => setReportReason(e.target.value)}
							rows={3}
							maxLength={300}
							className="mt-3 w-full rounded-xl border border-neutral-200 p-3 text-sm text-neutral-800 focus:border-primary focus:outline-hidden"
						/>
						<div className="mt-4 flex justify-end gap-2">
							<button
								type="button"
								onClick={() => setShowReportModal(false)}
								className="cursor-pointer rounded-xl bg-neutral-100 px-4 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-200"
							>
								Annuler
							</button>
							<button
								type="submit"
								disabled={reporting}
								className="cursor-pointer rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold text-white hover:bg-amber-700 disabled:opacity-50"
							>
								{reporting ? 'Envoi...' : 'Confirmer le signalement'}
							</button>
						</div>
					</form>
				</div>
			)}

			<Footer />
		</div>
	);
}
