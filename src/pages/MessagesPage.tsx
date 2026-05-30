import { useCurrency } from '../contexts/CurrencyContext'
import { useState, useEffect, useRef } from 'react'
import { Send, Search, MessageSquare, Bell, Mail, Settings as SettingsIcon, Check, ChevronRight, User, Shield } from 'lucide-react'
import { UserProfile, getAllUsers } from '../utils/database'
import { sendMessage, getConversation, getConversations, markConversationRead, Message, Conversation } from '../utils/messaging'
import { getAlertSettings, saveAlertSettings, getEmailAlerts, markEmailRead, requestNotificationPermission, AlertSetting, EmailAlert } from '../utils/notifications'

interface MessagesPageProps {
  user: UserProfile
  refreshUser: () => void
}

export default function MessagesPage({ user, refreshUser }: MessagesPageProps) {
  const _t = useCurrency().tick
  const [activeTab, setActiveTab] = useState<'messages' | 'emails' | 'settings'>('messages')
  const [conversations, setConversations] = useState<Conversation[]>(getConversations(user.id))
  const [selectedPartner, setSelectedPartner] = useState<string | null>(null)
  const [chatMessages, setChatMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [searchUser, setSearchUser] = useState('')
  const [showNewChat, setShowNewChat] = useState(false)

  // Email alerts
  const [emails, setEmails] = useState<EmailAlert[]>(getEmailAlerts(user.id))
  const [selectedEmail, setSelectedEmail] = useState<EmailAlert | null>(null)

  // Alert settings
  const [alertSettings, setAlertSettings] = useState<AlertSetting>(getAlertSettings(user.id))

  const chatEndRef = useRef<HTMLDivElement>(null)
  const allUsers = getAllUsers().filter(u => u.id !== user.id)

  useEffect(() => {
    if (selectedPartner) {
      const msgs = getConversation(user.id, selectedPartner)
      setChatMessages(msgs)
      markConversationRead(user.id, selectedPartner)
      setConversations(getConversations(user.id))
    }
  }, [selectedPartner])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  // Poll for new messages every 3 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setConversations(getConversations(user.id))
      if (selectedPartner) {
        setChatMessages(getConversation(user.id, selectedPartner))
      }
    }, 3000)
    return () => clearInterval(interval)
  }, [selectedPartner, user.id])

  const handleSend = () => {
    if (!newMessage.trim() || !selectedPartner) return
    const partner = allUsers.find(u => u.id === selectedPartner)
    if (!partner) return

    sendMessage(user.id, `${user.firstName} ${user.lastName}`, partner.id, `${partner.firstName} ${partner.lastName}`, newMessage.trim())
    setNewMessage('')
    setChatMessages(getConversation(user.id, selectedPartner))
    setConversations(getConversations(user.id))
  }

  const handleStartChat = (partnerId: string) => {
    setSelectedPartner(partnerId)
    setShowNewChat(false)
  }

  const handleSaveSettings = () => {
    saveAlertSettings(user.id, alertSettings)
    if (alertSettings.pushEnabled) {
      requestNotificationPermission()
    }
  }

  const filteredUsers = allUsers.filter(u =>
    `${u.firstName} ${u.lastName}`.toLowerCase().includes(searchUser.toLowerCase()) ||
    u.username.toLowerCase().includes(searchUser.toLowerCase())
  )

  const formatTime = (ts: string) => {
    const d = new Date(ts)
    const now = new Date()
    const diff = now.getTime() - d.getTime()
    if (diff < 60000) return 'Now'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m`
    if (diff < 86400000) return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const tabs = [
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'emails', label: 'Email Alerts', icon: Mail },
    { id: 'settings', label: 'Alert Settings', icon: SettingsIcon },
  ]

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Communication</h1>
        <p>Messages, email alerts, and notification preferences</p>
      </div>

      <div className="settings-tabs" style={{ marginBottom: 24 }}>
        {tabs.map(tab => (
          <button key={tab.id} className={`settings-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id as any)}>
            <tab.icon size={14} style={{ marginRight: 6 }} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Messages Tab */}
      {activeTab === 'messages' && (
        <div className="msg-layout">
          {/* Conversations List */}
          <div className="msg-sidebar">
            <div className="msg-sidebar-header">
              <h4>Chats</h4>
              <button className="msg-new-btn" onClick={() => setShowNewChat(true)}>+ New</button>
            </div>

            {showNewChat && (
              <div className="msg-new-chat">
                <input
                  type="text" placeholder="Search users..."
                  value={searchUser} onChange={(e) => setSearchUser(e.target.value)}
                  autoFocus
                />
                <div className="msg-user-list">
                  {filteredUsers.length === 0 ? (
                    <p className="msg-no-users">No other users found. Register another account to chat.</p>
                  ) : (
                    filteredUsers.map(u => (
                      <div key={u.id} className="msg-user-item" onClick={() => handleStartChat(u.id)}>
                        <div className="msg-avatar">{u.firstName[0]}{u.lastName[0]}</div>
                        <div>
                          <span className="msg-user-name">{u.firstName} {u.lastName}</span>
                          <span className="msg-user-handle">@{u.username}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            <div className="msg-conv-list">
              {conversations.length === 0 && !showNewChat ? (
                <div className="msg-empty">
                  <MessageSquare size={24} />
                  <p>No conversations yet</p>
                  <button className="msg-start-btn" onClick={() => setShowNewChat(true)}>Start a Chat</button>
                </div>
              ) : (
                conversations.map(conv => (
                  <div
                    key={conv.partnerId}
                    className={`msg-conv-item ${selectedPartner === conv.partnerId ? 'active' : ''}`}
                    onClick={() => setSelectedPartner(conv.partnerId)}
                  >
                    <div className="msg-avatar">{conv.partnerName.split(' ').map(n => n[0]).join('').slice(0, 2)}</div>
                    <div className="msg-conv-info">
                      <span className="msg-conv-name">{conv.partnerName}</span>
                      <span className="msg-conv-last">{conv.lastMessage.slice(0, 30)}{conv.lastMessage.length > 30 ? '...' : ''}</span>
                    </div>
                    <div className="msg-conv-meta">
                      <span className="msg-conv-time">{formatTime(conv.lastTimestamp)}</span>
                      {conv.unreadCount > 0 && <span className="msg-unread-badge">{conv.unreadCount}</span>}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Chat Area */}
          <div className="msg-chat">
            {!selectedPartner ? (
              <div className="msg-chat-empty">
                <MessageSquare size={40} />
                <h3>Select a conversation</h3>
                <p>Choose a chat from the left or start a new one</p>
              </div>
            ) : (
              <>
                <div className="msg-chat-header">
                  <div className="msg-avatar">{conversations.find(c => c.partnerId === selectedPartner)?.partnerName.split(' ').map(n => n[0]).join('').slice(0, 2) || '?'}</div>
                  <div>
                    <h4>{conversations.find(c => c.partnerId === selectedPartner)?.partnerName || 'User'}</h4>
                    <span className="msg-online">Online</span>
                  </div>
                </div>
                <div className="msg-chat-messages">
                  {chatMessages.map(msg => (
                    <div key={msg.id} className={`msg-bubble ${msg.fromUserId === user.id ? 'sent' : 'received'}`}>
                      <p>{msg.text}</p>
                      <span className="msg-bubble-time">{formatTime(msg.timestamp)}</span>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>
                <div className="msg-chat-input">
                  <input
                    type="text" placeholder="Type a message..."
                    value={newMessage} onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleSend() }}
                  />
                  <button className="msg-send-btn" onClick={handleSend} disabled={!newMessage.trim()}>
                    <Send size={18} />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Email Alerts Tab */}
      {activeTab === 'emails' && (
        <div className="email-layout">
          <div className="email-list-panel">
            <h4>Email Alerts ({emails.length})</h4>
            {emails.length === 0 ? (
              <div className="msg-empty">
                <Mail size={24} />
                <p>No email alerts yet. Alerts are triggered for large transactions.</p>
              </div>
            ) : (
              <div className="email-list">
                {emails.map(email => (
                  <div
                    key={email.id}
                    className={`email-item ${!email.read ? 'unread' : ''} ${selectedEmail?.id === email.id ? 'active' : ''}`}
                    onClick={() => { setSelectedEmail(email); markEmailRead(user.id, email.id); setEmails(getEmailAlerts(user.id)) }}
                  >
                    <div className="email-icon"><Mail size={16} /></div>
                    <div className="email-info">
                      <span className="email-subject">{email.subject}</span>
                      <span className="email-time">{formatTime(email.timestamp)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="email-detail-panel">
            {selectedEmail ? (
              <div className="email-detail">
                <div className="email-detail-header">
                  <h3>{selectedEmail.subject}</h3>
                  <span className="email-detail-meta">
                    To: {selectedEmail.to} • {new Date(selectedEmail.timestamp).toLocaleString()}
                  </span>
                </div>
                <pre className="email-detail-body">{selectedEmail.body}</pre>
              </div>
            ) : (
              <div className="msg-chat-empty">
                <Mail size={40} />
                <h3>Select an email</h3>
                <p>Click an email alert to view its contents</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Alert Settings Tab */}
      {activeTab === 'settings' && (
        <div className="alert-settings-card">
          <h3>Notification & Alert Settings</h3>
          <p style={{ fontSize: 13, color: 'var(--text-gray)', marginBottom: 20 }}>
            Configure how and when you receive notifications.
          </p>

          <div className="alert-setting-group">
            <h4><Bell size={16} /> Push Notifications</h4>
            <div className="alert-toggle-row">
              <div>
                <span className="alert-label">Enable Push Notifications</span>
                <span className="alert-desc">Receive browser notifications for account activity</span>
              </div>
              <label className="toggle-switch">
                <input type="checkbox" checked={alertSettings.pushEnabled} onChange={(e) => setAlertSettings({ ...alertSettings, pushEnabled: e.target.checked })} />
                <span className="toggle-slider"></span>
              </label>
            </div>
          </div>

          <div className="alert-setting-group">
            <h4><Mail size={16} /> Email Alerts</h4>
            <div className="alert-toggle-row">
              <div>
                <span className="alert-label">Enable Email Alerts</span>
                <span className="alert-desc">Receive email notifications for important events</span>
              </div>
              <label className="toggle-switch">
                <input type="checkbox" checked={alertSettings.emailEnabled} onChange={(e) => setAlertSettings({ ...alertSettings, emailEnabled: e.target.checked })} />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="alert-threshold-row">
              <span className="alert-label">Large Transaction Threshold</span>
              <span className="alert-desc">Get alerted for transactions above this amount</span>
              <div className="alert-threshold-input">
                <span>$</span>
                <input type="number" value={alertSettings.largeTransactionThreshold} onChange={(e) => setAlertSettings({ ...alertSettings, largeTransactionThreshold: parseFloat(e.target.value) || 0 })} />
              </div>
            </div>
          </div>

          <div className="alert-setting-group">
            <h4><Shield size={16} /> Alert Types</h4>
            <div className="alert-toggle-row">
              <div><span className="alert-label">Login Alerts</span><span className="alert-desc">When your account is accessed</span></div>
              <label className="toggle-switch">
                <input type="checkbox" checked={alertSettings.loginAlerts} onChange={(e) => setAlertSettings({ ...alertSettings, loginAlerts: e.target.checked })} />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="alert-toggle-row">
              <div><span className="alert-label">Transfer Alerts</span><span className="alert-desc">When money is sent or received</span></div>
              <label className="toggle-switch">
                <input type="checkbox" checked={alertSettings.transferAlerts} onChange={(e) => setAlertSettings({ ...alertSettings, transferAlerts: e.target.checked })} />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="alert-toggle-row">
              <div><span className="alert-label">Bill Payment Alerts</span><span className="alert-desc">When bills are paid</span></div>
              <label className="toggle-switch">
                <input type="checkbox" checked={alertSettings.billPayAlerts} onChange={(e) => setAlertSettings({ ...alertSettings, billPayAlerts: e.target.checked })} />
                <span className="toggle-slider"></span>
              </label>
            </div>
          </div>

          <button className="save-settings-btn" onClick={handleSaveSettings}>
            <Check size={16} /> Save Settings
          </button>
        </div>
      )}
    </div>
  )
}
