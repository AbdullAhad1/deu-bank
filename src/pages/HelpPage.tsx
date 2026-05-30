import { useState } from 'react'
import { Headphones, MessageSquare, Phone, Mail, ChevronDown, ChevronUp, Search } from 'lucide-react'
import { getChatbotResponse } from '../utils/chatbot'

export default function HelpPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [showChat, setShowChat] = useState(false)
  const [chatMessages, setChatMessages] = useState<{ from: 'user' | 'bot'; text: string }[]>([
    { from: 'bot', text: 'Hello! Welcome to DEU Bank support. How can I help you today?' }
  ])
  const [chatInput, setChatInput] = useState('')

  const faqs = [
    { q: 'How do I deposit money?', a: 'Go to your Dashboard and click "Deposit Money" on the balance card. Select the account, enter the amount, and confirm.' },
    { q: 'How do I transfer money between accounts?', a: 'Click "Transfers" in the sidebar, select "Between My Accounts", choose the from/to accounts, enter the amount, and click Transfer.' },
    { q: 'How do I pay bills?', a: 'Go to "Payments" in the sidebar, select a bill category (Electricity, Water, etc.), enter the amount, and click Pay Now.' },
    { q: 'How do I change my password?', a: 'Go to Settings > Security tab > Change Password. Enter your current password and new password.' },
    { q: 'How do I freeze my card?', a: 'Go to "Cards" in the sidebar, find your card, and click the "Freeze" button. You can unfreeze it anytime.' },
    { q: 'How do I apply for a loan?', a: 'Go to "Loans" in the sidebar and click "Apply for Loan". Select the loan type, amount, and term.' },
    { q: 'How do I set up biometric login?', a: 'On the login page, enter your username and click the Fingerprint button. Follow the Touch ID prompt to enroll.' },
    { q: 'How do I download my account statement?', a: 'Go to "Services" in the sidebar and click "Download PDF" next to Account Statement.' },
    { q: 'Is my money safe?', a: 'Yes! DEU Bank uses 256-bit encryption, and all accounts are FDIC insured up to $250,000.' },
    { q: 'How do I contact support?', a: 'You can use the live chat below, call us at 1-800-DEU-BANK, or email support@deubank.com.' },
  ]

  const filteredFaqs = searchQuery
    ? faqs.filter(f => f.q.toLowerCase().includes(searchQuery.toLowerCase()) || f.a.toLowerCase().includes(searchQuery.toLowerCase()))
    : faqs

  const handleSendChat = () => {
    if (!chatInput.trim()) return
    const userMsg = chatInput.trim()
    setChatMessages(prev => [...prev, { from: 'user', text: userMsg }])
    setChatInput('')

    // AI Chatbot response
    setTimeout(() => {
      const botResponse = getChatbotResponse(userMsg)
      setChatMessages(prev => [...prev, { from: 'bot', text: botResponse.text }])
      // Show suggestions as a follow-up
      if (botResponse.suggestions && botResponse.suggestions.length > 0) {
        setTimeout(() => {
          setChatMessages(prev => [...prev, { from: 'bot', text: `💡 Quick options: ${botResponse.suggestions!.join(' • ')}` }])
        }, 500)
      }
    }, 600)
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Help & Support</h1>
        <p>Find answers or get in touch with our support team</p>
      </div>

      {/* Contact Options */}
      <div className="help-contact-grid">
        <div className="help-contact-card" onClick={() => setShowChat(true)}>
          <MessageSquare size={24} />
          <h4>Live Chat</h4>
          <p>Chat with our support team</p>
        </div>
        <div className="help-contact-card">
          <Phone size={24} />
          <h4>Call Us</h4>
          <p>1-800-DEU-BANK</p>
        </div>
        <div className="help-contact-card">
          <Mail size={24} />
          <h4>Email</h4>
          <p>support@deubank.com</p>
        </div>
      </div>

      {/* FAQ Search */}
      <div className="faq-section">
        <h3>Frequently Asked Questions</h3>
        <div className="faq-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search for help..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="faq-list">
          {filteredFaqs.map((faq, i) => (
            <div key={i} className={`faq-item ${openFaq === i ? 'open' : ''}`}>
              <button className="faq-question" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                <span>{faq.q}</span>
                {openFaq === i ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
              {openFaq === i && <p className="faq-answer">{faq.a}</p>}
            </div>
          ))}
        </div>
      </div>

      {/* Chat Widget */}
      {showChat && (
        <div className="chat-widget">
          <div className="chat-header">
            <Headphones size={18} />
            <span>DEU Bank Support</span>
            <button className="chat-close" onClick={() => setShowChat(false)}>×</button>
          </div>
          <div className="chat-messages">
            {chatMessages.map((msg, i) => (
              <div key={i} className={`chat-msg ${msg.from}`}>
                {msg.text}
              </div>
            ))}
          </div>
          <div className="chat-input">
            <input
              type="text"
              placeholder="Type a message..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSendChat() }}
            />
            <button onClick={handleSendChat}>Send</button>
          </div>
        </div>
      )}
    </div>
  )
}
