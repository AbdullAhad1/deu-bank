import { useState } from 'react'
import { CreditCard, Send, Receipt, TrendingUp, Shield, ChevronRight, X } from 'lucide-react'
import './Onboarding.css'

interface OnboardingProps {
  userName: string
  onComplete: () => void
}

const steps = [
  {
    icon: CreditCard,
    title: 'Welcome to DEU Bank! 🎉',
    description: 'Your account is ready with $0 balance. Let\'s take a quick tour of what you can do.',
    tip: 'Start by depositing money to your account.',
  },
  {
    icon: Send,
    title: 'Deposit & Transfer',
    description: 'Click "Deposit Money" on your dashboard to add funds. Transfer between accounts or send to others.',
    tip: 'Use the Transfer page for sending money to other banks.',
  },
  {
    icon: Receipt,
    title: 'Pay Bills & Manage Cards',
    description: 'Pay electricity, water, internet bills instantly. Manage your virtual and physical cards.',
    tip: 'Generate virtual cards for safe online shopping.',
  },
  {
    icon: TrendingUp,
    title: 'Invest & Grow',
    description: 'Buy stocks and crypto with real-time prices. Track your portfolio performance.',
    tip: 'Crypto prices are live from CoinGecko API.',
  },
  {
    icon: Shield,
    title: 'Stay Secure',
    description: 'Enable 2FA, set session timeouts, use Touch ID or Face Scan for quick login.',
    tip: 'Go to Settings → Security to configure all options.',
  },
]

export default function Onboarding({ userName, onComplete }: OnboardingProps) {
  const [currentStep, setCurrentStep] = useState(0)

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
    } else {
      onComplete()
    }
  }

  const handleSkip = () => {
    onComplete()
  }

  const step = steps[currentStep]
  const Icon = step.icon

  return (
    <div className="onboarding-overlay">
      <div className="onboarding-modal">
        <button className="onboarding-skip" onClick={handleSkip}>
          <X size={18} />
        </button>

        <div className="onboarding-progress">
          {steps.map((_, i) => (
            <div key={i} className={`onboarding-dot ${i === currentStep ? 'active' : i < currentStep ? 'done' : ''}`} />
          ))}
        </div>

        <div className="onboarding-icon">
          <Icon size={32} />
        </div>

        <h2>{currentStep === 0 ? `${step.title.replace('!', `, ${userName}!`)}` : step.title}</h2>
        <p className="onboarding-desc">{step.description}</p>
        <p className="onboarding-tip">💡 {step.tip}</p>

        <div className="onboarding-actions">
          {currentStep > 0 && (
            <button className="onboarding-back" onClick={() => setCurrentStep(currentStep - 1)}>
              Back
            </button>
          )}
          <button className="onboarding-next" onClick={handleNext}>
            {currentStep === steps.length - 1 ? 'Get Started' : 'Next'}
            <ChevronRight size={16} />
          </button>
        </div>

        <span className="onboarding-counter">{currentStep + 1} of {steps.length}</span>
      </div>
    </div>
  )
}
