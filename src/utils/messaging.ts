/**
 * In-app messaging system between DEU Bank users.
 * Messages are stored in localStorage.
 */

export interface Message {
  id: string
  fromUserId: string
  fromName: string
  toUserId: string
  toName: string
  text: string
  timestamp: string
  read: boolean
}

export interface Conversation {
  partnerId: string
  partnerName: string
  lastMessage: string
  lastTimestamp: string
  unreadCount: number
}

const MESSAGES_KEY = 'deu_messages'

function getAllMessages(): Message[] {
  const data = localStorage.getItem(MESSAGES_KEY)
  if (!data) return []
  try { return JSON.parse(data) } catch { return [] }
}

function saveAllMessages(messages: Message[]): void {
  localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages))
}

export function sendMessage(fromUserId: string, fromName: string, toUserId: string, toName: string, text: string): Message {
  const messages = getAllMessages()
  const newMsg: Message = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    fromUserId,
    fromName,
    toUserId,
    toName,
    text,
    timestamp: new Date().toISOString(),
    read: false,
  }
  messages.push(newMsg)
  saveAllMessages(messages)
  return newMsg
}

export function getConversation(userId: string, partnerId: string): Message[] {
  const messages = getAllMessages()
  return messages.filter(m =>
    (m.fromUserId === userId && m.toUserId === partnerId) ||
    (m.fromUserId === partnerId && m.toUserId === userId)
  ).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
}

export function getConversations(userId: string): Conversation[] {
  const messages = getAllMessages()
  const userMessages = messages.filter(m => m.fromUserId === userId || m.toUserId === userId)

  const partnerMap = new Map<string, { name: string; messages: Message[] }>()

  userMessages.forEach(m => {
    const partnerId = m.fromUserId === userId ? m.toUserId : m.fromUserId
    const partnerName = m.fromUserId === userId ? m.toName : m.fromName
    if (!partnerMap.has(partnerId)) {
      partnerMap.set(partnerId, { name: partnerName, messages: [] })
    }
    partnerMap.get(partnerId)!.messages.push(m)
  })

  const conversations: Conversation[] = []
  partnerMap.forEach((data, partnerId) => {
    const sorted = data.messages.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    const unread = data.messages.filter(m => m.toUserId === userId && !m.read).length
    conversations.push({
      partnerId,
      partnerName: data.name,
      lastMessage: sorted[0]?.text || '',
      lastTimestamp: sorted[0]?.timestamp || '',
      unreadCount: unread,
    })
  })

  return conversations.sort((a, b) => new Date(b.lastTimestamp).getTime() - new Date(a.lastTimestamp).getTime())
}

export function markConversationRead(userId: string, partnerId: string): void {
  const messages = getAllMessages()
  const updated = messages.map(m => {
    if (m.toUserId === userId && m.fromUserId === partnerId && !m.read) {
      return { ...m, read: true }
    }
    return m
  })
  saveAllMessages(updated)
}

export function getUnreadCount(userId: string): number {
  const messages = getAllMessages()
  return messages.filter(m => m.toUserId === userId && !m.read).length
}
