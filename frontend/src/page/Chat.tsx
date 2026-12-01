import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@apollo/client/react';
import { ArrowLeft, MessageCircle, Send, Sparkles } from 'lucide-react';
import { Header } from '../components/Header';
import { PrimaryButton, SecondaryButton } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useRealtime } from '../context/RealtimeContext';
import { useUser } from '../context/UserContext';
import { useAuth } from '../hooks/useAuth';
import {
	CHAT_MESSAGES_QUERY,
	MARK_MESSAGES_READ_MUTATION,
	MY_CONVERSATIONS_QUERY,
	SEND_MESSAGE_MUTATION,
	type ConversationData,
} from '../services/social';
import { getImageUrl } from '../utils/getImage';

function ConversationItem({
	conv,
	isActive,
	isNewMatch,
	onSelect,
}: {
	conv: ConversationData;
	isActive: boolean;
	isNewMatch: boolean;
	onSelect: () => void;
}) {
	const cardClasses = isNewMatch
		? isActive
			? 'border-2 border-primary bg-primary/10'
			: 'border-2 border-primary bg-primary/[0.03] hover:bg-primary/[0.07]'
		: isActive
			? 'border border-primary/50 bg-primary/5'
			: 'border border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50';

	return (
		<button
			type="button"
			onClick={onSelect}
			className={`flex w-full cursor-pointer items-center gap-3.5 rounded-2xl p-3.5 text-left transition-all duration-150 ${cardClasses}`}
		>
			<div className="relative shrink-0">
				<img
					src={getImageUrl(
						conv.avatarPath,
						`${conv.firstname}+${conv.lastname}`
					)}
					alt={conv.username}
					className="h-14 w-14 rounded-full object-cover"
				/>
				<span
					className={`absolute right-0 bottom-0 h-3.5 w-3.5 rounded-full border-2 border-white ${conv.isOnline ? 'bg-emerald-500' : 'bg-neutral-300'
						}`}
				/>
			</div>

			<div className="min-w-0 flex-1">
				<div className="flex items-center justify-between gap-2">
					<p className="truncate text-base font-bold text-neutral-900">
						{conv.firstname} {conv.lastname}
					</p>
					{conv.unreadCount > 0 ? (
						<span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-primary px-2 text-xs font-bold text-white">
							{conv.unreadCount}
						</span>
					) : isNewMatch ? (
						<Sparkles className="h-4 w-4 shrink-0 text-primary" />
					) : null}
				</div>

				<p
					className={`mt-0.5 truncate text-sm ${isNewMatch
						? 'font-semibold text-primary'
						: 'font-normal text-neutral-500'
						}`}
				>
					{conv.lastMessage || 'Nouveau match'}
				</p>
			</div>
		</button>
	);
}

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
	const newMatches = conversations.filter((c) => !c.lastMessage);
	const startedChats = conversations.filter((c) => Boolean(c.lastMessage));

	const activeConv =
		conversations.find((c) => c.userId === paramUserId) ||
		(!paramUserId && conversations.length > 0 ? conversations[0] : null);
	const activeUserId = activeConv?.userId || null;

	const { data: msgData, refetch: refetchMessages } = useQuery(
		CHAT_MESSAGES_QUERY,
		{
			variables: { userId: activeUserId || '' },
			skip: !isAuthenticated || !activeUserId,
			pollInterval: 2500,
			fetchPolicy: 'network-only',
		}
	);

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
	}, [
		activeUserId,
		hasUnreadFromActive,
		markMessagesRead,
		refetchConvs,
		refreshRealtime,
	]);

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

	const showMobileChat = Boolean(paramUserId);

	return (
		<div className="flex h-screen flex-col overflow-hidden bg-white bg-zinc-100">
			<Header />

			<div className="flex min-h-0 flex-1 overflow-hidden">
				{/* Left Vertical Conversations & New Matches Sidebar */}
				<aside
					className={`${showMobileChat ? 'hidden md:flex' : 'flex'
						} w-full shrink-0 flex-col border-r border-neutral-200 bg-white md:w-80 lg:w-96`}
				>
					<div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
						<h1 className="text-xl font-bold tracking-tight text-neutral-900">
							Messages
						</h1>
						<span className="rounded-full bg-neutral-100 px-3 py-1 text-sm font-semibold text-neutral-600">
							{conversations.length}
						</span>
					</div>

					<div className="flex-1 space-y-5 overflow-y-auto p-4">
						{convLoading && conversations.length === 0 ? (
							<div className="flex h-40 items-center justify-center text-base font-medium text-neutral-400">
								Chargement...
							</div>
						) : conversations.length === 0 ? (
							<div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
								<MessageCircle className="h-10 w-10 text-neutral-300" />
								<p className="text-base font-semibold text-neutral-600">
									Aucun match pour le moment
								</p>
								<PrimaryButton onClick={() => navigate('/')}>
									Explorer
								</PrimaryButton>
							</div>
						) : (
							<>
								{newMatches.length > 0 && (
									<div className="space-y-2.5">
										<p className="px-1 text-xs font-bold tracking-wider text-primary uppercase">
											Nouveaux matchs ({newMatches.length})
										</p>
										{newMatches.map((conv) => (
											<ConversationItem
												key={conv.userId}
												conv={conv}
												isActive={conv.userId === activeUserId}
												isNewMatch
												onSelect={() => navigate(`/chat/${conv.userId}`)}
											/>
										))}
									</div>
								)}

								{startedChats.length > 0 && (
									<div className="space-y-2.5">
										{newMatches.length > 0 && (
											<p className="px-1 text-xs font-bold tracking-wider text-neutral-400 uppercase">
												Discussions ({startedChats.length})
											</p>
										)}
										{startedChats.map((conv) => (
											<ConversationItem
												key={conv.userId}
												conv={conv}
												isActive={conv.userId === activeUserId}
												isNewMatch={false}
												onSelect={() => navigate(`/chat/${conv.userId}`)}
											/>
										))}
									</div>
								)}
							</>
						)}
					</div>
				</aside>

				{/* Main Centered Chat Area */}
				<section
					className={`${showMobileChat ? 'flex' : 'hidden md:flex'
						} min-w-0 flex-1 flex-col bg-neutral-50/40`}
				>
					{activeConv ? (
						<>
							<div className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3.5 sm:px-6">
								<div className="flex min-w-0 items-center gap-3">
									<SecondaryButton
										onClick={() => navigate('/chat')}
										aria-label="Retour aux discussions"
										className="h-11 w-11 shrink-0 rounded-xl px-0 md:hidden"
									>
										<ArrowLeft className="h-5 w-5" />
									</SecondaryButton>

									<Link
										to={`/profile/${activeConv.userId}`}
										className="flex min-w-0 items-center gap-3.5 transition hover:opacity-80"
									>
										<img
											src={getImageUrl(
												activeConv.avatarPath,
												`${activeConv.firstname}+${activeConv.lastname}`
											)}
											alt={activeConv.username}
											className="h-12 w-12 shrink-0 rounded-full object-cover"
										/>
										<div className="min-w-0">
											<p className="truncate text-lg font-bold text-neutral-900">
												{activeConv.firstname} {activeConv.lastname}, {activeConv.age}
											</p>
											<p className="flex items-center gap-1.5 text-sm font-medium text-neutral-500">
												<span
													className={`h-2 w-2 rounded-full ${activeConv.isOnline
														? 'bg-emerald-500'
														: 'bg-neutral-300'
														}`}
												/>
												{activeConv.isOnline ? 'En ligne' : 'Hors ligne'}
												{activeConv.city ? ` • ${activeConv.city}` : ''}
											</p>
										</div>
									</Link>
								</div>
							</div>

							<div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
								<div className="mx-auto flex min-h-full w-full max-w-3xl flex-col gap-3">
									{messages.length === 0 ? (
										<div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
											<p className="text-lg font-semibold text-neutral-600">
												Dites bonjour à {activeConv.firstname} 👋
											</p>
										</div>
									) : (
										messages.map((msg) => {
											const isMine = msg.senderId !== activeConv.userId;
											const timeLabel = new Date(
												msg.createdAt
											).toLocaleTimeString('fr-FR', {
												hour: '2-digit',
												minute: '2-digit',
											});
											return (
												<div
													key={msg.id}
													className={`flex max-w-[80%] flex-col rounded-2xl px-5 py-3 text-base leading-relaxed shadow-xs ${isMine
														? 'self-end bg-primary text-white'
														: 'self-start border border-neutral-200 bg-white text-neutral-900'
														}`}
												>
													<p
														className={`break-words text-base font-normal ${isMine ? 'text-white' : 'text-neutral-900'
															}`}
													>
														{msg.content}
													</p>
													<span
														className={`mt-1 self-end text-xs ${isMine
															? 'text-white/80'
															: 'text-neutral-400'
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
							</div>

							{sendError && (
								<div className="mx-auto mb-2 w-full max-w-3xl px-4 sm:px-8">
									<div
										role="alert"
										className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-600"
									>
										{sendError}
									</div>
								</div>
							)}

							<form
								onSubmit={handleSend}
								className="border-t border-neutral-200 bg-white px-4 py-4 sm:px-8"
							>
								<div className="mx-auto flex w-full max-w-3xl items-center gap-3">
									<Input
										type="text"
										variant="solid"
										inputSize="lg"
										value={messageInput}
										onChange={(e) => setMessageInput(e.target.value)}
										placeholder={`Écrire à ${activeConv.firstname}...`}
										maxLength={1000}
										className="flex-1"
									/>
									<PrimaryButton
										type="submit"
										disabled={!messageInput.trim()}
										isLoading={sending}
										loadingText="..."
										rightIcon={<Send className="h-4 w-4" />}
										className="shrink-0"
									>
										Envoyer
									</PrimaryButton>
								</div>
							</form>
						</>
					) : (
						<div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
							{paramUserId ? (
								<>
									<p className="text-lg font-semibold text-neutral-700">
										Discussion indisponible
									</p>
									<PrimaryButton
										onClick={() => navigate(`/profile/${paramUserId}`)}
									>
										Voir le profil
									</PrimaryButton>
								</>
							) : (
								<>
									<MessageCircle className="h-12 w-12 text-neutral-300" />
									<p className="text-lg font-medium text-neutral-500">
										Sélectionnez une discussion
									</p>
								</>
							)}
						</div>
					)}
				</section>
			</div>
		</div>
	);
}
