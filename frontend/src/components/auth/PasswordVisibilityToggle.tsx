import { Eye, EyeOff } from 'lucide-react';

interface PasswordVisibilityToggleProps {
	visible: boolean;
	onToggle: () => void;
}

export function PasswordVisibilityToggle({
	visible,
	onToggle,
}: PasswordVisibilityToggleProps) {
	return (
		<button
			type="button"
			onClick={onToggle}
			aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
			className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary/30"
		>
			{visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
		</button>
	);
}
