import type { ReactNode } from 'react';

interface AuthLayoutProps {
	title: string;
	subtitle?: string;
	topSlot?: ReactNode;
	children: ReactNode;
}

export function AuthLayout({ title, subtitle, topSlot, children }: AuthLayoutProps) {
	return (
		<section className="flex min-h-screen w-full flex-col items-center justify-center bg-white px-4 py-10 text-neutral-900 sm:px-6">
			<div className="mx-auto w-full max-w-md">
				<div className="mb-8 text-center">
					<span className="text-2xl font-extrabold tracking-tighter text-neutral-900">
						Matcha<span className="text-primary">.</span>
					</span>
				</div>

				{topSlot && <div className="mb-8">{topSlot}</div>}

				<div className="mb-8 text-center">
					<h1 className="text-3xl font-extrabold tracking-tight text-neutral-900">
						{title}
					</h1>
					{subtitle && (
						<p className="mt-2.5 text-base font-normal text-neutral-500">
							{subtitle}
						</p>
					)}
				</div>

				{children}
			</div>
		</section>
	);
}
