import { useEffect, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ApiClientError } from '../services/api';
import { verifyEmailApi } from '../services/auth';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(Boolean(token));
  const hasRun = useRef(false);

  useEffect(() => {
    if (!token || hasRun.current) return;
    hasRun.current = true;

    const verify = async () => {
      try {
        const data = await verifyEmailApi({ token });
        setMessage(data?.message || 'Votre compte a été vérifié avec succès.');
      } catch (err) {
        if (err instanceof ApiClientError) {
          setMessage(err.message);
        } else {
          setMessage('Une erreur inattendue est survenue.');
        }
      } finally {
        setLoading(false);
      }
    };

    verify();
  }, [token]);

  return (
    <section className="relative flex min-h-screen w-full items-center justify-center bg-[url('https://images.pexels.com/photos/14208568/pexels-photo-14208568.jpeg')] bg-cover bg-center p-4">
      <div className="relative z-10 flex w-full max-w-md flex-col rounded-3xl border border-white/50 bg-white/60 px-6 py-12 backdrop-blur-2xl sm:px-10">
        <div className="mx-auto w-full text-center">
          <h1 className="mb-8">
            Vérification du compte
          </h1>

          {!token ? (
            <p className="mb-8 font-medium text-base text-red-600">
              Aucun jeton de vérification fourni dans l'URL.
            </p>
          ) : loading ? (
            <p className="mb-8 text-base">
              Vérification en cours, veuillez patienter...
            </p>
          ) : (
            <p className="mb-8 text-base">
              {message}
            </p>
          )}

          <Link
            to="/login"
            className="inline-flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-primary px-5 py-3 font-medium text-white duration-200 hover:bg-primary-hover focus:ring-2 focus:ring-black focus:ring-offset-2"
          >
            Aller à la connexion
          </Link>
        </div>
      </div>
    </section>
  );
}
