import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@apollo/client/react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { OAuthButtons } from '../components/auth/OAuthButtons';
import { PasswordVisibilityToggle } from '../components/auth/PasswordVisibilityToggle';
import { PrimaryButton } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../hooks/useAuth';
import { LOGIN_MUTATION } from '../services/auth';

export default function LoginPage() {
	const [username, setUsername] = useState('');
	const [password, setPassword] = useState('');
	const [showPassword, setShowPassword] = useState(false);
	const [error, setError] = useState('');

	const { login } = useAuth();
	const navigate = useNavigate();
	const [loginMutation, { loading }] = useMutation(LOGIN_MUTATION);

	const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		setError('');

		const cleanUsername = username.trim();
		if (!cleanUsername || !password) {
			setError("Veuillez renseigner votre nom d'utilisateur et votre mot de passe.");
			return;
		}

		try {
			const { data } = await loginMutation({
				variables: { username: cleanUsername, password },
			});

			const successMessage = data?.login?.message;
			if (successMessage === 'Connexion réussie') {
				login();
				navigate('/');
			} else {
				setError(successMessage || 'Erreur de connexion');
			}
		} catch {
			setError('Une erreur inattendue est survenue.');
		}
	};

	return (
		<AuthLayout
			title="Connexion"
			subtitle="Connectez-vous pour accéder à votre compte."
		>
			<form onSubmit={handleSubmit} noValidate>
				{error && (
					<div
						role="alert"
						className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm font-medium text-red-600"
					>
						{error}
					</div>
				)}

				<div className="space-y-5">
					<Input
						id="username"
						label="Nom d'utilisateur"
						type="text"
						autoComplete="username"
						placeholder="johndoe"
						variant="solid"
						inputSize="lg"
						value={username}
						onChange={(e) => setUsername(e.target.value)}
						autoFocus
						required
					/>

					<Input
						id="password"
						label="Mot de passe"
						type={showPassword ? 'text' : 'password'}
						autoComplete="current-password"
						placeholder="Votre mot de passe"
						variant="solid"
						inputSize="lg"
						value={password}
						onChange={(e) => setPassword(e.target.value)}
						labelAction={
							<Link
								to="/forgot-password"
								className="text-sm font-medium text-neutral-500 transition-colors hover:text-neutral-800"
							>
								Oublié ?
							</Link>
						}
						rightElement={
							<PasswordVisibilityToggle
								visible={showPassword}
								onToggle={() => setShowPassword((prev) => !prev)}
							/>
						}
						required
					/>

					<div className="pt-2">
						<PrimaryButton
							type="submit"
							fullWidth
							isLoading={loading}
							loadingText="Connexion..."
						>
							Se connecter
						</PrimaryButton>
					</div>
				</div>

				<OAuthButtons />

				<p className="mt-8 text-center text-sm font-normal text-neutral-500">
					Pas encore de compte ?{' '}
					<Link
						to="/register"
						className="font-semibold text-primary transition-colors hover:text-primary-hover hover:underline"
					>
						Créer un compte
					</Link>
				</p>
			</form>
		</AuthLayout>
	);
}
