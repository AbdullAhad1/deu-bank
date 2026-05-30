/**
 * AI Chatbot with pattern matching for smart help responses.
 */

interface BotResponse {
  text: string
  suggestions?: string[]
}

const patterns: { keywords: string[]; response: BotResponse }[] = [
  {
    keywords: ['hello', 'hi', 'hey', 'good morning', 'good afternoon'],
    response: { text: 'Hello! 👋 Welcome to DEU Bank support. How can I help you today?', suggestions: ['Check balance', 'Make transfer', 'Report issue'] }
  },
  {
    keywords: ['balance', 'how much', 'money'],
    response: { text: 'You can check your balance on the Dashboard. The total balance card shows all your accounts combined. Click the eye icon to show/hide amounts.', suggestions: ['Go to Dashboard', 'View accounts'] }
  },
  {
    keywords: ['deposit', 'add money', 'fund'],
    response: { text: 'To deposit money:\n1. Go to Dashboard\n2. Click "Deposit Money"\n3. Select account and enter amount\n4. Confirm the deposit\n\nYour balance updates instantly!', suggestions: ['Make deposit', 'View transactions'] }
  },
  {
    keywords: ['transfer', 'send money', 'send'],
    response: { text: 'To transfer money:\n1. Go to Transfers in the sidebar\n2. Choose "Between My Accounts" or "Send to Others"\n3. Enter recipient details and amount\n4. Click "Review Transfer"\n\nTransfers are processed instantly.', suggestions: ['Go to Transfers', 'Add beneficiary'] }
  },
  {
    keywords: ['bill', 'pay bill', 'electricity', 'water', 'internet'],
    response: { text: 'To pay bills:\n1. Go to Payments in the sidebar\n2. Select the bill category (Electricity, Water, Internet, etc.)\n3. Enter the amount\n4. Click "Pay Now"\n\nYou earn cashback on bill payments! 🎉', suggestions: ['Pay a bill', 'View payment history'] }
  },
  {
    keywords: ['card', 'virtual card', 'freeze', 'block'],
    response: { text: 'Manage your cards from the Cards section:\n• Generate virtual cards for online shopping\n• Freeze/unfreeze cards instantly\n• Change PIN\n• Set spending limits\n• Toggle contactless payments', suggestions: ['Go to Cards', 'Generate virtual card'] }
  },
  {
    keywords: ['invest', 'stock', 'crypto', 'bitcoin'],
    response: { text: 'Our Investments page shows real-time crypto prices from CoinGecko and stock data. You can:\n• Buy/sell assets\n• Track portfolio performance\n• View live market prices\n• Auto-refresh every 30 seconds', suggestions: ['Go to Investments', 'View market'] }
  },
  {
    keywords: ['loan', 'borrow', 'emi'],
    response: { text: 'We offer Personal, Home, Car, Education, and Business loans:\n• Apply directly from the Loans page\n• Use the EMI calculator\n• Track repayments\n• Make EMI payments\n\nLoans are disbursed instantly to your checking account.', suggestions: ['Apply for loan', 'EMI calculator'] }
  },
  {
    keywords: ['password', 'change password', 'forgot'],
    response: { text: 'To change your password:\n1. Go to Settings → Security\n2. Click "Change Password"\n3. Enter current password\n4. Set new password (min 6 characters)\n\nFor forgotten passwords, use the "Forgot Password?" link on the login page.', suggestions: ['Go to Settings', 'Security settings'] }
  },
  {
    keywords: ['2fa', 'two factor', 'authenticator', 'security'],
    response: { text: 'To enable Two-Factor Authentication:\n1. Go to Settings → Security\n2. Click "Two-Factor Authentication"\n3. Scan the QR code with Google Authenticator or Authy\n4. Enter the 6-digit code to verify\n\nThis adds an extra layer of security to your account.', suggestions: ['Enable 2FA', 'Security settings'] }
  },
  {
    keywords: ['theme', 'dark mode', 'light mode'],
    response: { text: 'You can switch between Light and Dark themes:\n• Settings → Profile → Account Preferences → Theme\n• Or use the Preferences tab in Settings\n\nYour preference is saved automatically.', suggestions: ['Change theme', 'Go to Settings'] }
  },
  {
    keywords: ['currency', 'convert', 'exchange'],
    response: { text: 'DEU Bank supports multiple currencies with live exchange rates:\n• USD, EUR, KRW, AUD, BDT\n• Change currency from the dropdown in the header\n• Rates are fetched from a real API and update hourly\n• All amounts convert instantly across the app', suggestions: ['Change currency'] }
  },
  {
    keywords: ['referral', 'refer', 'invite', 'friend'],
    response: { text: 'Earn 500 loyalty points for each friend you refer! 🎁\n1. Go to Rewards in the sidebar\n2. Copy your unique referral code\n3. Share it with friends\n4. When they sign up, you both earn points!\n\n100 points = $1.00 value.', suggestions: ['Go to Rewards', 'Copy referral code'] }
  },
  {
    keywords: ['points', 'reward', 'cashback', 'achievement'],
    response: { text: 'Our rewards system:\n• Earn points on every transaction\n• 2-3% cashback on bill payments\n• Unlock achievement badges\n• Refer friends for 500 points each\n• 100 points = $1.00 value\n\nCheck your progress in the Rewards section!', suggestions: ['Go to Rewards', 'View achievements'] }
  },
  {
    keywords: ['dispute', 'wrong', 'unauthorized', 'fraud', 'report'],
    response: { text: 'To dispute a transaction:\n1. Go to Accounts → Transactions\n2. Find the transaction\n3. Click to open details\n4. Select "Dispute Transaction"\n5. Provide reason and details\n\nOur team reviews disputes within 24-48 hours. For urgent fraud, call 1-800-DEU-BANK immediately.', suggestions: ['Report fraud', 'View transactions'] }
  },
  {
    keywords: ['close', 'delete', 'account closure'],
    response: { text: 'To request account closure:\n1. Go to Settings\n2. Scroll to the bottom\n3. Click "Close Account"\n4. Confirm your decision\n\n⚠️ This action is irreversible. All funds must be withdrawn first.', suggestions: ['Go to Settings'] }
  },
  {
    keywords: ['qr', 'scan', 'qr code'],
    response: { text: 'QR Payments:\n• Go to Services → QR Payments\n• Generate a QR code to receive money\n• Share the QR with the sender\n• They scan it to pay you instantly\n\nYou can also set a specific amount in the QR.', suggestions: ['Generate QR', 'Go to Services'] }
  },
  {
    keywords: ['interest', 'savings', 'earn'],
    response: { text: 'Your savings account earns 4.5% annual interest! 💰\n• Interest is calculated daily\n• Credited automatically when you log in\n• No minimum balance required\n• Compound interest grows your money faster', suggestions: ['View savings', 'Go to Accounts'] }
  },
  {
    keywords: ['thank', 'thanks', 'helpful'],
    response: { text: "You're welcome! 😊 Is there anything else I can help you with?", suggestions: ['No, that\'s all', 'Another question'] }
  },
  {
    keywords: ['bye', 'goodbye', 'no'],
    response: { text: 'Thank you for banking with DEU Bank! Have a great day. 🌟 If you need help again, I\'m always here.' }
  },
]

export function getChatbotResponse(message: string): BotResponse {
  const lower = message.toLowerCase().trim()

  // Check each pattern
  for (const pattern of patterns) {
    if (pattern.keywords.some(kw => lower.includes(kw))) {
      return pattern.response
    }
  }

  // Default response
  return {
    text: "I'm not sure I understand. Could you rephrase that? Here are some things I can help with:",
    suggestions: ['Check balance', 'Make transfer', 'Pay bills', 'Card help', 'Security', 'Report issue']
  }
}
