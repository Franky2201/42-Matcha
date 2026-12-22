/* eslint-disable react-refresh/only-export-components */
import {
	createContext,
	useCallback,
	useEffect,
	useState,
	type ReactNode,
} from 'react';
import type { UserProfile } from '@matcha/shared';
import { ApiClientError } from '../services/api';
import { fetchCurrentUserApi, logoutUserApi } from '../services/auth';

export interface AuthContextType {
	authUser: UserProfile | null;
	isAuthenticated: boolean;
	isLoading: boolean;
	login: (user?: UserProfile) => Promise<void>;
	logout: () => Promise<void>;
	setAuthUser: (user: UserProfile) => void;
	refreshSession: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

function clearOAuthQueryParam(): void {
	const url = new URL(window.location.href);
	if (url.searchParams.has('oauth')) {
		url.searchParams.delete('oauth');
		const nextUrl = `${url.pathname}${url.search}${url.hash}`;
		window.history.replaceState({}, document.title, nextUrl || '/');
	}
}

export function AuthProvider({ children }: { children: ReactNode }) {
	const [authUser, setAuthUserState] = useState<UserProfile | null>(null);
	const [isLoading, setIsLoading] = useState<boolean>(true);

	const logout = useCallback(async () => {
		try {
			await logoutUserApi();
		} catch (error) {
			console.error('Erreur serveur lors de la déconnexion', error);
		} finally {
			localStorage.removeItem('isAuthenticated');
			setAuthUserState(null);
		}
	}, []);

	const refreshSession = useCallback(async () => {
		try {
			const profile = await fetchCurrentUserApi();
			setAuthUserState(profile);
			clearOAuthQueryParam();
		} catch (err) {
			if (err instanceof ApiClientError && err.statusCode === 401) {
				setAuthUserState(null);
			}
		}
	}, []);

	useEffect(() => {
		let active = true;

		fetchCurrentUserApi()
			.then((profile) => {
				if (!active) return;
				setAuthUserState(profile);
				clearOAuthQueryParam();
			})
			.catch(() => {
				if (!active) return;
				localStorage.removeItem('isAuthenticated');
				setAuthUserState(null);
			})
			.finally(() => {
				if (active) setIsLoading(false);
			});

		return () => {
			active = false;
		};
	}, []);

	const login = useCallback(async (user?: UserProfile) => {
		if (user) {
			setAuthUserState(user);
			setIsLoading(false);
			return;
		}
		setIsLoading(true);
		try {
			const profile = await fetchCurrentUserApi();
			setAuthUserState(profile);
		} finally {
			setIsLoading(false);
		}
	}, []);

	const setAuthUser = useCallback((user: UserProfile) => {
		setAuthUserState(user);
	}, []);

	return (
		<AuthContext.Provider
			value={{
				authUser,
				isAuthenticated: authUser !== null,
				isLoading,
				login,
				logout,
				setAuthUser,
				refreshSession,
			}}
		>
			{children}
		</AuthContext.Provider>
	);
}
