import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@apollo/client/react';
import { useAuth } from '../hooks/useAuth';
import { useUser } from '../context/UserContext';
import { useRealtime } from '../context/RealtimeContext';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import {
	CHAT_MESSAGES_QUERY,
	MARK_MESSAGES_READ_MUTATION,
	MY_CONVERSATIONS_QUERY,
	SEND_MESSAGE_MUTATION,
} from '../services/social';
import { getImageUrl } from '../utils/getImage';

export default function ChatPage() {
	const { id: paramUserId } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const { isAuthenticated } = useAuth();
	const { user } = useUser();
	const { refreshRealtime } = useRealtime();

	const [messageInput, setMessageInput] = useState('');
	const [sendError, setSendError] = useState('');
	const messagesEndRef = useRef<HTMLDivElement>(null);

	const {
		data: convData,
		loading: convLoading,
		refetch: refetchConvs,
	} = useQuery(MY_CONVERSATIONS_QUERY, {
		skip: !isAuthenticated || !user,
		pollInterval: 3000,
		fetchPolicy: 'network-only',
	});

	const conversations = convData?.myConversations || [];
	const activeConv =
		conversations.find((c) => c.userId === paramUserId) ||
		(!paramUserId && conversations.length > 0 ? conversations[0] : null);
	const activeUserId = activeConv?.userId || null;

	const {
		data: msgData,
		refetch: refetchMessages,
	} = useQuery(CHAT_MESSAGES_QUERY, {
		variables: { userId: activeUserId || '' },
		skip: !isAuthenticated || !activeUserId,
		pollInterval: 2500,
		fetchPolicy: 'network-only',
	});

	const [sendMessage, { loading: sending }] = useMutation(SEND_MESSAGE_MUTATION);
	const [markMessagesRead] = useMutation(MARK_MESSAGES_READ_MUTATION);

	const messages = msgData?.chatMessages || [];
	const hasUnreadFromActive =
		(activeConv?.unreadCount || 0) > 0 ||
		messages.some((m) => m.senderId === activeUserId && !m.isRead);

	useEffect(() => {
		if (!activeUserId || !hasUnreadFromActive) return;
		void markMessagesRead({ variables: { userId: activeUserId } }).then(async () => {
			await Promise.all([refetchConvs(), refreshRealtime()]);
		});
	}, [activeUserId, hasUnreadFromActive, markMessagesRead, refetchConvs, refreshRealtime]);

	useEffect(() => {
		messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
	}, [messages.length, activeUserId]);

	if (!isAuthenticated) return <Navigate to="/login" replace />;
	if (!user) return null;

	const handleSend = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!activeUserId || !messageInput.trim()) return;
		setSendError('');
		try {
			await sendMessage({
				variables: { userId: activeUserId, content: messageInput.trim() },
			});
			setMessageInput('');
			await Promise.all([refetchMessages(), refetchConvs()]);
		} catch (err) {
			setSendError((err as Error).message);
		}
	};

	return (
		<div className="relative z-10 flex min-h-screen flex-col bg-zinc-200">
			<Header />

			<main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6 md:px-8">
				<div className="mb-4 flex items-center justify-between">
					<div>
						<h1 className="text-2xl font-bold text-neutral-900">Messagerie en temps réel</h1>
						<p className="text-xs text-neutral-600">
							Discutez avec vos profils connectés (likes mutuels).
						</p>
					</div>
					<Link
						to="/"
						className="rounded-xl bg-white/80 px-4 py-2 text-xs font-semibold text-neutral-800 shadow-xs transition hover:bg-white"
					>
						← Explorer les profils
					</Link>
				</div>

				<div className="grid flex-1 overflow-hidden rounded-3xl border border-white/60 bg-white/75 shadow-xl backdrop-blur-2xl md:grid-cols-12">
					{/* Conversations Sidebar */}
					<aside className="flex flex-col border-b border-neutral-200/70 md:col-span-4 md:border-r md:border-b-0">
						<div className="border-b border-neutral-200/70 p-4">
							<h2 className="text-xs font-bold tracking-wider text-neutral-500 uppercase">
								Conversations ({conversations.length})
							</h2>
						</div>

						{convLoading && conversations.length === 0 ? (
							<div className="flex flex-1 items-center justify-center p-6 text-sm text-neutral-500">
								Chargement...
							</div>
						) : conversations.length === 0 ? (
							<div className="flex flex-1 flex-col items-center justify-center p-6 text-center text-sm text-neutral-500">
								<p className="font-semibold">Aucune connexion pour le moment.</p>
								<p className="mt-1 text-xs">
									Likez des profils et obtenez un like en retour pour discuter.
								</p>
							</div>
						) : (
							<div className="flex max-h-[65vh] flex-col divide-y divide-neutral-100 overflow-y-auto">
								{conversations.map((conv) => {
									const isActive = conv.userId === activeUserId;
									return (
										<button
											key={conv.userId}
											type="button"
											onClick={() => navigate(`/chat/${conv.userId}`)}
											className={`flex w-full cursor-pointer items-center gap-3 p-4 text-left transition ${
												isActive ? 'bg-primary/10' : 'hover:bg-white/80'
											}`}
										>
											<div className="relative shrink-0">
												<img
													src={getImageUrl(
														conv.avatarPath,
														`${conv.firstname}+${conv.lastname}`
													)}
													alt={conv.username}
													className="h-12 w-12 rounded-full object-cover"
												/>
												<span
													className={`absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-white ${
														conv.isOnline ? 'bg-emerald-500' : 'bg-neutral-400'
													}`}
												/>
											</div>
											<div className="min-w-0 flex-1">
												<div className="flex items-center justify-between gap-2">
													<p className="truncate text-sm font-bold text-neutral-900">
														{conv.firstname} {conv.lastname}
													</p>
													{conv.unreadCount > 0 && (
														<span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
															{conv.unreadCount}
														</span>
													)}
												</div>
												<p className="truncate text-xs text-neutral-500">
													{conv.lastMessage || 'Nouvelle connexion — dites bonjour !'}
												</p>
											</div>
										</button>
									);
								})}
							</div>
						)}
					</aside>

					{/* Active Chat Panel */}
					<section className="flex flex-col md:col-span-8">
						{activeConv ? (
							<>
								<div className="flex items-center justify-between border-b border-neutral-200/70 bg-white/50 px-5 py-3.5">
									<Link
										to={`/profile/${activeConv.userId}`}
										className="flex items-center gap-3 transition hover:opacity-80"
									>
										<img
											src={getImageUrl(
												activeConv.avatarPath,
												`${activeConv.firstname}+${activeConv.lastname}`
											)}
											alt={activeConv.username}
											className="h-10 w-10 rounded-full object-cover"
										/>
										<div>
											<p className="text-sm font-bold text-neutral-900">
												{activeConv.firstname} {activeConv.lastname}, {activeConv.age}
											</p>
											<p className="text-xs text-neutral-500">
												{activeConv.isOnline ? '🟢 En ligne' : '⚫ Hors ligne'}
												{activeConv.city ? ` • ${activeConv.city}` : ''}
											</p>
										</div>
									</Link>
									<Link
										to={`/profile/${activeConv.userId}`}
										className="rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
									>
										Voir le profil
									</Link>
								</div>

								<div className="flex h-[52vh] flex-1 flex-col gap-2.5 overflow-y-auto p-5">
									{messages.length === 0 ? (
										<div className="flex flex-1 items-center justify-center text-center text-sm text-neutral-500">
											Aucun message pour l'instant. Lancez la conversation !
										</div>
									) : (
										messages.map((msg) => {
											const isMine = msg.senderId !== activeConv.userId;
											const timeLabel = new Date(msg.createdAt).toLocaleTimeString(
												'fr-FR',
												{ hour: '2-digit', minute: '2-digit' }
											);
											return (
												<div
													key={msg.id}
													className={`flex max-w-[78%] flex-col rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
														isMine
															? 'self-end bg-primary text-white'
															: 'self-start bg-white text-neutral-800'
													}`}
												>
													<p className="break-words">{msg.content}</p>
													<span
														className={`mt-1 self-end text-[10px] ${
															isMine ? 'text-white/75' : 'text-neutral-400'
														}`}
													>
														{timeLabel}
													</span>
												</div>
											);
										})
									)}
									<div ref={messagesEndRef} />
								</div>

								{sendError && (
									<div className="mx-5 mb-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">
										{sendError}
									</div>
								)}

								<form
									onSubmit={handleSend}
									className="flex gap-2 border-t border-neutral-200/70 bg-white/60 p-4"
								>
									<input
										type="text"
										value={messageInput}
										onChange={(e) => setMessageInput(e.target.value)}
										placeholder={`Écrire un message à ${activeConv.firstname}...`}
										maxLength={1000}
										className="h-11 flex-1 rounded-xl border border-neutral-200 bg-white px-4 text-sm text-neutral-800 focus:border-primary focus:outline-hidden"
									/>
									<button
										type="submit"
										disabled={sending || !messageInput.trim()}
										className="h-11 cursor-pointer rounded-xl bg-primary px-6 text-sm font-bold text-white transition hover:bg-primary-hover disabled:opacity-50"
									>
										{sending ? '...' : 'Envoyer'}
									</button>
								</form>
							</>
						) : (
							<div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-neutral-500">
								{paramUserId ? (
									<>
										<p className="text-sm font-bold text-neutral-700">
											Discussion indisponible avec cet utilisateur
										</p>
										<p className="mt-1 max-w-md text-xs">
											Vous devez être mutuellement connectés (et non bloqués) pour discuter.
										</p>
										<Link
											to={`/profile/${paramUserId}`}
											className="mt-4 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary-hover"
										>
											Voir son profil
										</Link>
									</>
								) : (
									<p className="text-sm font-medium">
										Sélectionnez une conversation pour commencer à discuter.
									</p>
								)}
							</div>
						)}
					</section>
				</div>
			</main>

			<Footer />
		</div>
	);
}
