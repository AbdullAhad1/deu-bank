/**
 * PDF Account Statement generator using jsPDF.
 */
import { jsPDF } from 'jspdf'
import { UserProfile, formatCurrency, getTotalBalance } from './database'

export function generatePDFStatement(user: UserProfile): void {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()

  // Header
  doc.setFillColor(26, 92, 46)
  doc.rect(0, 0, pageWidth, 35, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(20)
  doc.setFont('helvetica', 'bold')
  doc.text('DEU BANK', 14, 18)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text('Banking for a Better Tomorrow', 14, 26)
  doc.text(`Statement Date: ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`, pageWidth - 14, 18, { align: 'right' })

  // Customer Info
  doc.setTextColor(0, 0, 0)
  let y = 45
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.text('Account Statement', 14, y)
  y += 10

  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.text(`Customer: ${user.firstName} ${user.lastName}`, 14, y); y += 5
  doc.text(`Email: ${user.email}`, 14, y); y += 5
  doc.text(`Username: @${user.username}`, 14, y); y += 5
  doc.text(`Member Since: ${new Date(user.createdAt).toLocaleDateString()}`, 14, y); y += 10

  // Account Summary
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text('Account Summary', 14, y); y += 7

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  user.accounts.forEach(acc => {
    doc.text(`${acc.name} (${acc.number}) — ${acc.type} — Balance: $${acc.balance.toFixed(2)}`, 14, y)
    y += 5
  })
  y += 3
  doc.setFont('helvetica', 'bold')
  doc.text(`Total Balance: $${getTotalBalance(user).toFixed(2)}`, 14, y)
  y += 12

  // Transactions Table
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text('Transaction History', 14, y); y += 8

  // Table header
  doc.setFillColor(240, 240, 240)
  doc.rect(14, y - 4, pageWidth - 28, 7, 'F')
  doc.setFontSize(8)
  doc.setFont('helvetica', 'bold')
  doc.text('Date', 16, y)
  doc.text('Description', 46, y)
  doc.text('Category', 120, y)
  doc.text('Amount', 160, y)
  y += 8

  // Table rows
  doc.setFont('helvetica', 'normal')
  const transactions = user.transactions.slice(0, 30) // Last 30
  transactions.forEach(tx => {
    if (y > 270) {
      doc.addPage()
      y = 20
    }
    const date = new Date(tx.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    const amount = `${tx.type === 'credit' ? '+' : '-'}$${tx.amount.toFixed(2)}`
    const desc = tx.description.length > 35 ? tx.description.slice(0, 35) + '...' : tx.description

    doc.text(date, 16, y)
    doc.text(desc, 46, y)
    doc.text(tx.category, 120, y)

    if (tx.type === 'credit') doc.setTextColor(22, 163, 74)
    else doc.setTextColor(220, 38, 38)
    doc.text(amount, 160, y)
    doc.setTextColor(0, 0, 0)

    y += 5
  })

  // Footer
  y += 10
  doc.setDrawColor(200, 200, 200)
  doc.line(14, y, pageWidth - 14, y)
  y += 6
  doc.setFontSize(7)
  doc.setTextColor(128, 128, 128)
  doc.text('This is a computer-generated statement. No signature required.', 14, y)
  doc.text('DEU Bank • support@deubank.com • 1-800-DEU-BANK', 14, y + 4)
  doc.text(`Generated: ${new Date().toLocaleString()}`, pageWidth - 14, y, { align: 'right' })

  // Download
  doc.save(`DEU_Bank_Statement_${new Date().toISOString().slice(0, 10)}.pdf`)
}
