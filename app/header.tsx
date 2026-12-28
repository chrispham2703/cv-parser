import { Steps, type StepNumber } from "./steps";

export function Header({ currentStep }: { currentStep: StepNumber }) {
  return (
    <header className="border-b border-line bg-card">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="font-heading text-xl font-bold text-heading">CV Editor</p>
        <Steps current={currentStep} />
      </div>
    </header>
  );
}
