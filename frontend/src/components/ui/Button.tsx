import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

interface BaseButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	isLoading?: boolean;
	loadingText?: string;
	fullWidth?: boolean;
	leftIcon?: ReactNode;
	rightIcon?: ReactNode;
}

function BaseButton({
	variantClass,
	isLoading = false,
	loadingText,
	fullWidth = false,
	leftIcon,
	rightIcon,
	children,
	className = '',
	disabled,
	type = 'button',
	...props
}: BaseButtonProps & { variantClass: string }) {
	return (
		<button
			type={type}
			disabled={disabled || isLoading}
			className={`inline-flex h-14 cursor-pointer items-center justify-center gap-2.5 rounded-2xl px-6 text-base font-semibold transition-all duration-200 active:scale-[0.99] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${fullWidth ? 'w-full' : ''} ${variantClass} ${className}`}
			{...props}
		>
			{isLoading ? (
				<>
					<Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
					<span>{loadingText || children}</span>
				</>
			) : (
				<>
					{leftIcon}
					<span>{children}</span>
					{rightIcon}
				</>
			)}
		</button>
	);
}

export function PrimaryButton(props: BaseButtonProps) {
	return (
		<BaseButton
			{...props}
			variantClass="bg-primary text-white shadow-sm shadow-primary/20 hover:bg-primary-hover focus-visible:ring-primary"
		/>
	);
}

export function SecondaryButton(props: BaseButtonProps) {
	return (
		<BaseButton
			{...props}
			variantClass="border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-900 focus-visible:ring-neutral-300"
		/>
	);
}
