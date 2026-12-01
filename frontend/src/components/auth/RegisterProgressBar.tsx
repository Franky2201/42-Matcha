interface RegisterProgressBarProps {
	currentStep: 1 | 2 | 3;
	stepLabel: string;
}

const TOTAL_STEPS = 3;

export function RegisterProgressBar({ currentStep, stepLabel }: RegisterProgressBarProps) {
	return (
		<div className="w-full space-y-2.5">
			<div className="flex items-center justify-between text-xs">
				<span className="font-semibold uppercase tracking-wider text-primary">
					Étape {currentStep} sur {TOTAL_STEPS}
				</span>
				<span className="font-medium text-neutral-500">{stepLabel}</span>
			</div>

			<div
				className="grid grid-cols-3 gap-2"
				role="progressbar"
				aria-valuenow={currentStep}
				aria-valuemin={1}
				aria-valuemax={TOTAL_STEPS}
				aria-label={`Étape ${currentStep} sur ${TOTAL_STEPS} : ${stepLabel}`}
			>
				{[1, 2, 3].map((stepIndex) => {
					const isActiveOrDone = stepIndex <= currentStep;
					return (
						<div
							key={stepIndex}
							className="h-2 w-full overflow-hidden rounded-full bg-neutral-100"
						>
							<div
								className={`h-full rounded-full bg-primary transition-all duration-500 ease-out ${
									isActiveOrDone ? 'w-full' : 'w-0'
								}`}
							/>
						</div>
					);
				})}
			</div>
		</div>
	);
}
