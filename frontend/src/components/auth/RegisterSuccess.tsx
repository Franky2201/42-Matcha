import { MailCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PrimaryButton } from '../ui/Button';

interface RegisterSuccessProps {
	email: string;
}

export function RegisterSuccess({ email }: RegisterSuccessProps) {
	const navigate = useNavigate();

	return (
		<div className="space-y-6 text-center">
			<div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
				<MailCheck className="h-8 w-8" />
			</div>

			<div className="space-y-2">
				<p className="text-base font-medium text-neutral-700">
					Un email de confirmation vient d&apos;être envoyé à{' '}
					<span className="font-semibold text-neutral-900">{email}</span>.
				</p>
				<p className="text-sm font-normal text-neutral-500">
					Cliquez sur le lien reçu dans votre boîte mail pour valider votre compte avant de vous connecter.
				</p>
			</div>

			<PrimaryButton fullWidth onClick={() => navigate('/login')}>
				Aller à la connexion
			</PrimaryButton>
		</div>
	);
}
