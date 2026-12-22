import { LayoutDashboard, LogOut, UserPen } from 'lucide-react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { ProfileForm } from '../components/profile/ProfileForm';
import { SocialDashboard } from '../components/profile/SocialDashboard';
import { PrimaryButton, SecondaryButton } from '../components/ui/Button';
import { ProfileProvider } from '../context/ProfileContext';
import { useUser } from '../context/UserContext';
import { useAuth } from '../hooks/useAuth';

export default function ProfilePage() {
	const { isAuthenticated, isLoading, logout } = useAuth();
	const { user } = useUser();
	const [searchParams, setSearchParams] = useSearchParams();

	if (isLoading) return null;
	if (!isAuthenticated) return <Navigate to="/login" replace />;
	if (!user) return null;

	const activeTab: 'view' | 'edit' =
		searchParams.get('tab') === 'edit' ? 'edit' : 'view';

	const setActiveTab = (tab: 'view' | 'edit') => {
		setSearchParams(tab === 'edit' ? { tab: 'edit' } : {});
	};

	const ViewTabButton = activeTab === 'view' ? PrimaryButton : SecondaryButton;
	const EditTabButton = activeTab === 'edit' ? PrimaryButton : SecondaryButton;

	return (
		<div className="relative z-10 flex min-h-screen flex-col bg-zinc-100 text-neutral-900">
			<Header />

			<main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 md:px-8">
				<div className="flex flex-col gap-8 md:flex-row md:items-start">
					<aside className="flex w-full flex-col gap-6 md:sticky md:top-24 md:w-1/3">
						<div className="flex flex-col items-center rounded-3xl border border-neutral-200/80 bg-white px-6 py-8 shadow-xs">
							<img
								src={user.avatarUrl}
								alt={user.username}
								className="mb-4 h-32 w-32 rounded-full border-4 border-neutral-100 object-cover shadow-sm"
							/>
							<h1 className="text-center text-2xl font-bold tracking-tight text-neutral-900">
								{user.firstname} {user.lastname}
							</h1>
							<p className="text-sm font-medium text-neutral-500">@{user.username}</p>

							<div className="mt-4 flex items-center justify-center gap-2 rounded-full bg-amber-50 px-4 py-1.5 text-amber-700 ring-1 ring-amber-200/70">
								<span className="font-bold">⭐ {user.rating.toFixed(1)}</span>
								<span className="text-xs font-medium">Score de popularité</span>
							</div>

							<nav className="mt-8 flex w-full flex-col gap-3">
								<ViewTabButton
									fullWidth
									onClick={() => setActiveTab('view')}
									leftIcon={<LayoutDashboard className="h-4 w-4" />}
									className="justify-start"
								>
									Tableau de bord
								</ViewTabButton>

								<EditTabButton
									fullWidth
									onClick={() => setActiveTab('edit')}
									leftIcon={<UserPen className="h-4 w-4" />}
									className="justify-start"
								>
									Modifier le profil
								</EditTabButton>

								<SecondaryButton
									fullWidth
									onClick={logout}
									leftIcon={<LogOut className="h-4 w-4" />}
									className="mt-3 justify-start border-red-200 text-red-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
								>
									Se déconnecter
								</SecondaryButton>
							</nav>
						</div>
					</aside>

					<section className="flex flex-1 flex-col gap-8 rounded-3xl border border-neutral-200/80 bg-white p-6 shadow-xs sm:p-10">
						<div>
							<h2 className="text-2xl font-bold text-neutral-900">
								{activeTab === 'view' ? 'Tableau de bord' : 'Édition du profil'}
							</h2>
							<p className="mt-1 text-sm font-normal text-neutral-500 sm:text-base">
								{activeTab === 'view'
									? 'Aperçu complet de vos visites, likes et connexions.'
									: 'Mettez à jour vos informations et votre localisation pour optimiser vos matchs.'}
							</p>
						</div>

						{activeTab === 'view' ? (
							<SocialDashboard />
						) : (
							<ProfileProvider>
								<ProfileForm />
							</ProfileProvider>
						)}
					</section>
				</div>
			</main>

			<Footer />
		</div>
	);
}
