/**
 * Account nickname customization.
 */

const NICKNAMES_KEY = 'deu_account_nicknames'

export function getAccountNickname(userId: string, accountId: string): string | null {
  const data = localStorage.getItem(`${NICKNAMES_KEY}_${userId}`)
  if (!data) return null
  const nicknames: Record<string, string> = JSON.parse(data)
  return nicknames[accountId] || null
}

export function setAccountNickname(userId: string, accountId: string, nickname: string): void {
  const data = localStorage.getItem(`${NICKNAMES_KEY}_${userId}`)
  const nicknames: Record<string, string> = data ? JSON.parse(data) : {}
  if (nickname.trim()) {
    nicknames[accountId] = nickname.trim()
  } else {
    delete nicknames[accountId]
  }
  localStorage.setItem(`${NICKNAMES_KEY}_${userId}`, JSON.stringify(nicknames))
}

export function getAllNicknames(userId: string): Record<string, string> {
  const data = localStorage.getItem(`${NICKNAMES_KEY}_${userId}`)
  return data ? JSON.parse(data) : {}
}
