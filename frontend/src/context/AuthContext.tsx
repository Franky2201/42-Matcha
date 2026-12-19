/* eslint-disable react-refresh/only-export-components */
import { createContext, useEffect, useState, type ReactNode } from 'react';
import { apiRequest } from '../services/api';
import { logoutUserApi } from '../services/auth';

export interface AuthContextType {
	isAuthenticated: boolean;
	isLoading: boolean;
	login: () => void;
	logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
	const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
		localStorage.getItem('isAuthenticated') === 'true'
	);
	const [isLoading, setIsLoading] = useState<boolean>(true);

	useEffect(() => {
		let active = true;

		apiRequest<unknown>('/auth/me', { method: 'GET' })
			.then(() => {
				if (!active) return;
				localStorage.setItem('isAuthenticated', 'true');
				setIsAuthenticated(true);
			})
			.catch(() => {
				if (!active) return;
				localStorage.removeItem('isAuthenticated');
				setIsAuthenticated(false);
			})
			.finally(() => {
				if (active) setIsLoading(false);
			});

		return () => {
			active = false;
		};
	}, []);

	const login = () => {
		localStorage.setItem('isAuthenticated', 'true');
		setIsAuthenticated(true);
	};

	const logout = async () => {
		try {
			await logoutUserApi();
		} catch (error) {
			console.error('Erreur serveur lors de la déconnexion', error);
		} finally {
			localStorage.removeItem('isAuthenticated');
			setIsAuthenticated(false);
		}
	};

	return (
		<AuthContext.Provider value={{ isAuthenticated, isLoading, login, logout }}>
			{children}
		</AuthContext.Provider>
	);
}
