/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { UserProfile } from '@matcha/shared';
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
		avatarUrl: getImageUrl(
			profile.photos?.[0],
			`${profile.firstname}+${profile.lastname}`
		),
		gender: profile.gender ?? null,
		biography: profile.biography ?? null,
		locationConsent: profile.latitude !== null && profile.longitude !== null,
	};
}

export function UserProvider({ children }: { children: ReactNode }) {
	const { authUser, isLoading, setAuthUser, refreshSession } = useAuth();

	const user = useMemo(
		() => (authUser ? mapProfileToCurrentUser(authUser) : null),
		[authUser]
	);

	return (
		<UserContext.Provider
			value={{
				user,
				loading: isLoading,
				setUserProfile: setAuthUser,
				refreshUser: refreshSession,
			}}
		>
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
