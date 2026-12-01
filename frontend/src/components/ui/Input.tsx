import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement> {
	label?: string;
	error?: string;
	hint?: string;
	as?: 'input' | 'select' | 'textarea';
	options?: { label: string; value: string }[];
	variant?: 'glass' | 'solid';
	inputSize?: 'md' | 'lg';
	labelAction?: ReactNode;
	rightElement?: ReactNode;
}

export function Input({
	label,
	error,
	hint,
	as = 'input',
	options,
	variant = 'glass',
	inputSize = 'md',
	labelAction,
	rightElement,
	className = '',
	id,
	...props
}: InputProps) {
	const generatedId = useId();
	const fieldId = id || generatedId;
	const errorId = `${fieldId}-error`;
	const hintId = `${fieldId}-hint`;

	const sizeClasses = inputSize === 'lg'
		? 'h-14 rounded-2xl px-5 text-base'
		: 'rounded-xl px-4 py-3 text-base';

	const variantClasses = variant === 'solid'
		? error
			? 'border-red-400 bg-red-50/30 text-neutral-900 placeholder-neutral-400 focus:border-red-500 focus:bg-white focus:ring-4 focus:ring-red-500/10'
			: 'border-neutral-200 bg-neutral-50/40 text-neutral-900 placeholder-neutral-400 hover:border-neutral-300 focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10'
		: 'border-white/40 bg-white/50 text-neutral-800 placeholder-neutral-400 backdrop-blur-sm focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20';

	const paddingRight = rightElement ? 'pr-12' : '';
	const baseClasses = `block w-full appearance-none border font-medium transition-all duration-200 focus:outline-hidden ${sizeClasses} ${variantClasses} ${paddingRight}`;

	return (
		<div className={`w-full ${className}`}>
			{(label || labelAction) && (
				<div className="mb-2 flex items-center justify-between gap-2">
					{label && (
						<label htmlFor={fieldId} className="block text-sm font-semibold text-neutral-700">
							{label}
						</label>
					)}
					{labelAction}
				</div>
			)}

			<div className="relative">
				{as === 'select' ? (
					<select
						id={fieldId}
						className={baseClasses}
						aria-invalid={Boolean(error)}
						aria-describedby={error ? errorId : hint ? hintId : undefined}
						{...props}
					>
						<option value="" disabled>Sélectionnez une option</option>
						{options?.map((opt) => (
							<option key={opt.value} value={opt.value}>{opt.label}</option>
						))}
					</select>
				) : as === 'textarea' ? (
					<textarea
						id={fieldId}
						className={`${baseClasses} min-h-[100px] resize-y`}
						aria-invalid={Boolean(error)}
						aria-describedby={error ? errorId : hint ? hintId : undefined}
						{...props}
					/>
				) : (
					<input
						id={fieldId}
						className={baseClasses}
						aria-invalid={Boolean(error)}
						aria-describedby={error ? errorId : hint ? hintId : undefined}
						{...props}
					/>
				)}

				{rightElement && (
					<div className="absolute inset-y-0 right-3 flex items-center">
						{rightElement}
					</div>
				)}
			</div>

			{error ? (
				<p id={errorId} role="alert" className="mt-1.5 text-sm font-medium text-red-500">
					{error}
				</p>
			) : hint ? (
				<p id={hintId} className="mt-1.5 text-xs font-normal text-neutral-400">
					{hint}
				</p>
			) : null}
		</div>
	);
}
