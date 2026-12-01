import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../components/auth/AuthLayout';
import { RegisterProgressBar } from '../components/auth/RegisterProgressBar';
import { RegisterStepCredentials } from '../components/auth/RegisterStepCredentials';
import { RegisterStepIdentity } from '../components/auth/RegisterStepIdentity';
import { RegisterStepPreferences } from '../components/auth/RegisterStepPreferences';
import { RegisterSuccess } from '../components/auth/RegisterSuccess';
import { PrimaryButton, SecondaryButton } from '../components/ui/Button';
import { useRegisterWizard } from '../hooks/useRegisterWizard';

export default function Register() {
	const {
		step,
		stepMeta,
		formData,
		errors,
		globalError,
		isSuccess,
		isLoading,
		updateField,
		prevStep,
		handleSubmit,
	} = useRegisterWizard();

	if (isSuccess) {
		return (
			<AuthLayout
				title="Vérifiez votre boîte mail"
				subtitle="Votre compte est presque prêt."
			>
				<RegisterSuccess email={formData.email.trim()} />
			</AuthLayout>
		);
	}

	return (
		<AuthLayout
			title={stepMeta.title}
			subtitle={stepMeta.subtitle}
			topSlot={<RegisterProgressBar currentStep={step} stepLabel={stepMeta.label} />}
		>
			<form onSubmit={handleSubmit} noValidate className="space-y-6">
				{globalError && (
					<div
						role="alert"
						className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm font-medium text-red-600"
					>
						{globalError}
					</div>
				)}

				{step === 1 && (
					<RegisterStepCredentials
						formData={formData}
						errors={errors}
						onFieldChange={updateField}
					/>
				)}

				{step === 2 && (
					<RegisterStepIdentity
						formData={formData}
						errors={errors}
						onFieldChange={updateField}
					/>
				)}

				{step === 3 && (
					<RegisterStepPreferences
						formData={formData}
						errors={errors}
						onFieldChange={updateField}
					/>
				)}

				<div className="flex items-center gap-3 pt-2">
					{step > 1 && (
						<SecondaryButton
							onClick={prevStep}
							disabled={isLoading}
							leftIcon={<ArrowLeft className="h-4 w-4" />}
							className="shrink-0"
						>
							Retour
						</SecondaryButton>
					)}

					<PrimaryButton
						type="submit"
						fullWidth
						isLoading={isLoading}
						loadingText={step === 3 ? 'Création...' : 'Vérification...'}
						rightIcon={step < 3 ? <ArrowRight className="h-4 w-4" /> : undefined}
					>
						{step < 3 ? 'Suivant' : 'Créer mon compte'}
					</PrimaryButton>
				</div>

				<p className="pt-2 text-center text-sm font-normal text-neutral-500">
					Déjà un compte ?{' '}
					<Link
						to="/login"
						className="font-semibold text-primary transition-colors hover:text-primary-hover hover:underline"
					>
						Se connecter
					</Link>
				</p>
			</form>
		</AuthLayout>
	);
}
