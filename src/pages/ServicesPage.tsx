import { useCurrency } from '../contexts/CurrencyContext'
import { FileText, Download, MessageSquare, Shield, Globe, Banknote, QrCode, Calculator } from 'lucide-react'
import { UserProfile, formatCurrency, getTotalBalance } from '../utils/database'
import { generatePDFStatement } from '../utils/pdfStatement'

interface ServicesPageProps {
  user: UserProfile
}

export default function ServicesPage({ user }: ServicesPageProps) {
  const _t = useCurrency().tick
  const services = [
    { icon: FileText, label: 'Account Statement', desc: 'Download your account statements', action: 'Download PDF' },
    { icon: Shield, label: 'Insurance', desc: 'Explore insurance products', action: 'View Plans' },
    { icon: Globe, label: 'International Transfer', desc: 'Send money abroad', action: 'Coming Soon' },
    { icon: Banknote, label: 'Fixed Deposit', desc: 'Earn higher interest on savings', action: 'Open FD' },
    { icon: QrCode, label: 'QR Payments', desc: 'Pay using QR codes', action: 'Generate QR' },
    { icon: Calculator, label: 'EMI Calculator', desc: 'Calculate loan EMIs', action: 'Calculate' },
    { icon: Download, label: 'Tax Documents', desc: 'Download tax-related documents', action: 'Download' },
    { icon: MessageSquare, label: 'Request Cheque Book', desc: 'Order a new cheque book', action: 'Request' },
  ]

  const handleDownloadStatement = () => {
    generatePDFStatement(user)
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Services</h1>
        <p>Explore banking services and tools</p>
      </div>

      <div className="services-grid">
        {services.map(service => (
          <div key={service.label} className="service-card">
            <div className="sc-icon">
              <service.icon size={24} />
            </div>
            <div className="sc-info">
              <h4>{service.label}</h4>
              <p>{service.desc}</p>
            </div>
            <button
              className="sc-action"
              onClick={service.label === 'Account Statement' || service.label === 'Tax Documents' ? handleDownloadStatement : undefined}
            >
              {service.action}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
