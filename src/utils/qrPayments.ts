/**
 * QR Code payment system.
 * Generate QR codes for receiving payments and parse QR data.
 */

export interface QRPaymentData {
  type: 'deu_payment'
  userId: string
  accountId: string
  name: string
  amount?: number
  note?: string
}

/**
 * Generate a QR code image URL for a payment request.
 */
export function generatePaymentQR(data: QRPaymentData): string {
  const payload = JSON.stringify(data)
  const encoded = encodeURIComponent(payload)
  return `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encoded}`
}

/**
 * Parse QR payment data from a scanned string.
 */
export function parsePaymentQR(raw: string): QRPaymentData | null {
  try {
    const data = JSON.parse(decodeURIComponent(raw))
    if (data.type === 'deu_payment') return data
    return null
  } catch {
    try {
      const data = JSON.parse(raw)
      if (data.type === 'deu_payment') return data
      return null
    } catch {
      return null
    }
  }
}

/**
 * Generate a simple receive QR for a user.
 */
export function generateReceiveQR(userId: string, accountId: string, name: string, amount?: number): string {
  const data: QRPaymentData = {
    type: 'deu_payment',
    userId,
    accountId,
    name,
    amount,
  }
  return generatePaymentQR(data)
}
