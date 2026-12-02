/* eslint-disable react-refresh/only-export-components */
import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useState,
	type ReactNode,
} from 'react';
import type { UserProfile } from '@matcha/shared';
import { fetchCurrentUserApi } from '../services/auth';
import { useAuth } from '../hooks/useAuth';
import type { CurrentUser } from '../types/ui';
import { getImageUrl } from '../utils/getImage';

interface UserContextType {
	user: CurrentUser | null;
	loading: boolean;
	setUserProfile: (profile: UserProfile) => void;
	refreshUser: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

function mapProfileToCurrentUser(profile: UserProfile): CurrentUser {
	return {
		...profile,
		rating: profile.fameRating || 0,
		avatarUrl: getImageUrl(profile.photos?.[0], `${profile.firstname}+${profile.lastname}`),
		gender: profile.gender ?? null,
		biography: profile.biography ?? null,
		locationConsent: profile.latitude !== null && profile.longitude !== null,
	};
}

export function UserProvider({ children }: { children: ReactNode }) {
	const { isAuthenticated, logout } = useAuth();
	const [user, setUser] = useState<CurrentUser | null>(null);
	const [loading, setLoading] = useState<boolean>(isAuthenticated);

	const setUserProfile = useCallback((profile: UserProfile) => {
		setUser(mapProfileToCurrentUser(profile));
	}, []);

	const refreshUser = useCallback(async () => {
		if (!isAuthenticated) {
			setUser(null);
			setLoading(false);
			return;
		}

		setLoading(true);
		try {
			const profile = await fetchCurrentUserApi();
			setUser(mapProfileToCurrentUser(profile));
		} catch {
			setUser(null);
			await logout();
		} finally {
			setLoading(false);
		}
	}, [isAuthenticated, logout]);

	useEffect(() => {
		refreshUser();
	}, [refreshUser]);

	if (loading && isAuthenticated) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-slate-900">
				<p className="font-medium text-white">Chargement de votre session...</p>
			</div>
		);
	}

	return (
		<UserContext.Provider value={{ user, loading, setUserProfile, refreshUser }}>
			{children}
		</UserContext.Provider>
	);
}

export function useUser() {
	const context = useContext(UserContext);
	if (context === undefined) {
		throw new Error("useUser doit être utilisé à l'intérieur d'un UserProvider");
	}
	return context;
}
