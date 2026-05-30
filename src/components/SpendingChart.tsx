import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
import { Transaction, formatCurrency } from '../utils/database'

interface SpendingChartProps {
  transactions: Transaction[]
}

const COLORS = ['#1a5c2e', '#2d8a4e', '#f97316', '#eab308', '#9ca3af', '#3b82f6', '#ef4444']

export default function SpendingChart({ transactions }: SpendingChartProps) {
  // Calculate spending by category from real transactions
  const spending = transactions
    .filter((t) => t.type === 'debit')
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount
      return acc
    }, {} as Record<string, number>)

  const data = Object.entries(spending).map(([name, value]) => ({ name, value }))
  const totalSpent = data.reduce((sum, d) => sum + d.value, 0)

  if (data.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '20px 0', color: '#9ca3af' }}>
        <p style={{ fontSize: 13 }}>No spending data yet</p>
      </div>
    )
  }

  return (
    <div>
      <div style={{ width: '100%', height: 180, position: 'relative' }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={80}
              paddingAngle={2}
              dataKey="value"
            >
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center',
        }}>
          <p style={{ fontSize: 18, fontWeight: 700, color: '#1a1a2e' }}>{formatCurrency(totalSpent)}</p>
          <p style={{ fontSize: 11, color: '#9ca3af' }}>Total Spent</p>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
        {data.map((item, i) => (
          <div key={item.name} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#6b7280' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: COLORS[i % COLORS.length] }}></span>
            {item.name} {totalSpent > 0 ? `${Math.round((item.value / totalSpent) * 100)}%` : ''}
          </div>
        ))}
      </div>
    </div>
  )
}
