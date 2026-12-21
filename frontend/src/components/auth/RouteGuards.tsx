import { Loader2 } from 'lucide-react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

function FullScreenAuthLoader() {
	return (
		<div className="flex min-h-screen w-full items-center justify-center bg-white text-neutral-500">
			<div className="flex items-center gap-3">
				<Loader2 className="h-5 w-5 animate-spin text-primary" />
				<span className="text-sm font-medium">Chargement de votre session...</span>
			</div>
		</div>
	);
}

export function ProtectedRoute() {
	const { isAuthenticated, isLoading } = useAuth();

	if (isLoading) {
		return <FullScreenAuthLoader />;
	}

	if (!isAuthenticated) {
		return <Navigate to="/login" replace />;
	}

	return <Outlet />;
}

export function PublicOnlyRoute() {
	const { isAuthenticated, isLoading } = useAuth();

	if (isLoading) {
		return <FullScreenAuthLoader />;
	}

	if (isAuthenticated) {
		return <Navigate to="/" replace />;
	}

	return <Outlet />;
}
