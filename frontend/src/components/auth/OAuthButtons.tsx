import type { SVGProps } from 'react';
import { SecondaryButton } from '../ui/Button';

const API_BASE_URL =
	(import.meta.env.VITE_API_URL as string | undefined) ||
	(import.meta.env.PROD ? '' : 'http://localhost:8000');

export function OAuthButtons() {
	return (
		<>
			<div className="my-6 flex items-center">
				<div className="flex-grow border-t border-neutral-200" />
				<span className="mx-4 text-xs font-semibold uppercase tracking-wider text-neutral-400">
					Ou
				</span>
				<div className="flex-grow border-t border-neutral-200" />
			</div>

			<div className="flex flex-col gap-3">
				<SecondaryButton
					fullWidth
					onClick={() => {
						window.location.href = `${API_BASE_URL}/api/auth/login/google`;
					}}
					aria-label="Se connecter avec Google"
					leftIcon={<GoogleIcon className="h-5 w-5" />}
				>
					Se connecter avec Google
				</SecondaryButton>

				<button
					type="button"
					onClick={() => {
						window.location.href = `${API_BASE_URL}/api/auth/login/42`;
					}}
					className="inline-flex h-14 w-full cursor-pointer items-center justify-center gap-3 rounded-2xl bg-neutral-900 px-6 text-base font-semibold text-white transition-all duration-200 hover:bg-neutral-800 active:scale-[0.99] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2"
				>
					Se connecter avec 42
				</button>
			</div>
		</>
	);
}

function GoogleIcon(props: Readonly<SVGProps<SVGSVGElement>>) {
	return (
		<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" {...props}>
			<path
				d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"
				fill="#FFC107"
			/>
			<path
				d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"
				fill="#FF3D00"
			/>
			<path
				d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"
				fill="#4CAF50"
			/>
			<path
				d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571l6.193,5.236C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"
				fill="#1976D2"
			/>
		</svg>
	);
}
