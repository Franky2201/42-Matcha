import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../components/auth/AuthLayout';
import { PrimaryButton } from '../components/ui/Button';
import { ApiClientError } from '../services/api';
import { verifyEmailApi } from '../services/auth';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [message, setMessage] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [loading, setLoading] = useState(Boolean(token));
  const hasRun = useRef(false);

  useEffect(() => {
    if (!token || hasRun.current) return;
    hasRun.current = true;

    const verify = async () => {
      try {
        const data = await verifyEmailApi({ token });
        setMessage(data?.message || 'Votre compte a été vérifié avec succès.');
        setIsSuccess(true);
      } catch (err) {
        if (err instanceof ApiClientError) {
          setMessage(err.message);
        } else {
          setMessage('Une erreur inattendue est survenue.');
        }
        setIsSuccess(false);
      } finally {
        setLoading(false);
      }
    };

    void verify();
  }, [token]);

  return (
    <AuthLayout
      title="Vérification du compte"
      subtitle="Validation de votre adresse email."
    >
      <div className="space-y-6">
        {!token ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm font-medium text-red-600"
          >
            Aucun jeton de vérification fourni dans l&apos;URL.
          </div>
        ) : loading ? (
          <div
            role="status"
            className="rounded-2xl border border-neutral-200 bg-white/80 px-4 py-4 text-center text-sm font-medium text-neutral-600"
          >
            Vérification en cours, veuillez patienter...
          </div>
        ) : (
          <div
            role={isSuccess ? 'status' : 'alert'}
            className={
              isSuccess
                ? 'rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm font-medium text-emerald-700'
                : 'rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm font-medium text-red-600'
            }
          >
            {message}
          </div>
        )}

        <Link to="/login" className="block w-full">
          <PrimaryButton type="button" fullWidth>
            Aller à la connexion
          </PrimaryButton>
        </Link>
      </div>
    </AuthLayout>
  );
}
