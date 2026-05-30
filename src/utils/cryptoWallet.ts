/**
 * Crypto wallet address generation (simulated).
 */

export interface WalletAddress {
  coin: string
  symbol: string
  address: string
  network: string
}

const WALLET_KEY = 'deu_wallets'

function generateAddress(prefix: string, length: number): string {
  const chars = '0123456789abcdef'
  let addr = prefix
  for (let i = 0; i < length; i++) {
    addr += chars[Math.floor(Math.random() * chars.length)]
  }
  return addr
}

export function getWallets(userId: string): WalletAddress[] {
  const data = localStorage.getItem(`${WALLET_KEY}_${userId}`)
  if (data) return JSON.parse(data)

  // Generate default wallets
  const wallets: WalletAddress[] = [
    { coin: 'Bitcoin', symbol: 'BTC', address: generateAddress('bc1q', 38), network: 'Bitcoin Network' },
    { coin: 'Ethereum', symbol: 'ETH', address: generateAddress('0x', 40), network: 'Ethereum (ERC-20)' },
    { coin: 'Solana', symbol: 'SOL', address: generateAddress('', 44), network: 'Solana Network' },
  ]
  localStorage.setItem(`${WALLET_KEY}_${userId}`, JSON.stringify(wallets))
  return wallets
}
