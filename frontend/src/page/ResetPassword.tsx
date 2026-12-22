import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../components/auth/AuthLayout';
import { PasswordVisibilityToggle } from '../components/auth/PasswordVisibilityToggle';
import { Input } from '../components/ui/Input';
import { PrimaryButton } from '../components/ui/Button';
import { ApiClientError } from '../services/api';
import { resetPasswordApi } from '../services/auth';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!token) {
      setError("Aucun jeton de sécurité trouvé dans l'URL.");
      return;
    }

    if (password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);
    try {
      const data = await resetPasswordApi({ token, newPassword: password });
      setSuccess(data?.message || 'Mot de passe réinitialisé avec succès.');
      redirectTimerRef.current = window.setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Une erreur inattendue est survenue.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <AuthLayout
        title="Lien invalide"
        subtitle="Ce lien de réinitialisation est invalide ou a expiré."
      >
        <div className="space-y-6">
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm font-medium text-red-600"
          >
            Aucun jeton de sécurité trouvé dans l&apos;URL.
          </div>

          <Link to="/login" className="block w-full">
            <PrimaryButton type="button" fullWidth>
              Retour à la connexion
            </PrimaryButton>
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Nouveau mot de passe"
      subtitle="Choisissez un nouveau mot de passe sécurisé."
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

        {success && (
          <div
            role="status"
            className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm font-medium text-emerald-700"
          >
            {success}
          </div>
        )}

        <div className="space-y-5">
          <Input
            id="password"
            label="Nouveau mot de passe"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Votre nouveau mot de passe"
            variant="solid"
            inputSize="lg"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError('');
            }}
            rightElement={
              <PasswordVisibilityToggle
                visible={showPassword}
                onToggle={() => setShowPassword((prev) => !prev)}
              />
            }
            minLength={8}
            autoFocus
            required
          />

          <Input
            id="confirmPassword"
            label="Confirmer le mot de passe"
            type={showConfirmPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Confirmez le mot de passe"
            variant="solid"
            inputSize="lg"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (error) setError('');
            }}
            rightElement={
              <PasswordVisibilityToggle
                visible={showConfirmPassword}
                onToggle={() => setShowConfirmPassword((prev) => !prev)}
              />
            }
            minLength={8}
            required
          />

          <div className="pt-2">
            <PrimaryButton
              type="submit"
              fullWidth
              isLoading={loading}
              loadingText="Modification..."
            >
              Enregistrer
            </PrimaryButton>
          </div>
        </div>

        <p className="mt-8 text-center text-sm font-normal text-neutral-500">
          <Link
            to="/login"
            className="font-semibold text-primary transition-colors hover:text-primary-hover hover:underline"
          >
            Retour à la connexion
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
