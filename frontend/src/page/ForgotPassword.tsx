import { useState, type SubmitEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../components/auth/AuthLayout';
import { Input } from '../components/ui/Input';
import { PrimaryButton } from '../components/ui/Button';
import { ApiClientError } from '../services/api';
import { forgotPasswordApi } from '../services/auth';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage('');
    setError('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Veuillez renseigner votre adresse email.');
      return;
    }

    setLoading(true);
    try {
      const data = await forgotPasswordApi({ email: cleanEmail });
      setMessage(
        data?.message ||
        'Si un compte correspond à cet email, un lien de réinitialisation a été envoyé.'
      );
      setEmail('');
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

  return (
    <AuthLayout
      title="Mot de passe oublié"
      subtitle="Entrez votre adresse email pour recevoir un lien de réinitialisation."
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

        {message && (
          <div
            role="status"
            className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm font-medium text-emerald-700"
          >
            {message}
          </div>
        )}

        <div className="space-y-5">
          <Input
            id="email"
            label="Adresse email"
            type="email"
            autoComplete="email"
            placeholder="m@example.com"
            variant="solid"
            inputSize="lg"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError('');
            }}
            autoFocus
            required
          />

          <div className="pt-2">
            <PrimaryButton
              type="submit"
              fullWidth
              isLoading={loading}
              loadingText="Envoi en cours..."
            >
              Envoyer le lien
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
