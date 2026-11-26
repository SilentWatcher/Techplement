import { useEffect, useState } from 'react'
import {
  getContactMessages,
  setContactMessageRead,
  deleteContactMessage,
} from '../../api/client.js'
import { PageHeader } from './AdminUI.jsx'

function formatWhen(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function Messages() {
  const [messages, setMessages] = useState([])
  const [unread, setUnread] = useState(0)
  const [filter, setFilter] = useState('all') // all | unread
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  const load = () => {
    setLoading(true)
    setError('')
    getContactMessages()
      .then((data) => {
        const list = data?.messages || []
        const count = data?.unread ?? list.filter((message) => !message.read).length
        setMessages(list)
        setUnread(count)
        window.dispatchEvent(new CustomEvent('contact:unread', { detail: count }))
      })
      .catch(() => setError('Could not load messages. Is the API running?'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const updateUnread = (next) => {
    setUnread(next)
    window.dispatchEvent(new CustomEvent('contact:unread', { detail: next }))
  }

  const toggleRead = async (message) => {
    setBusyId(message._id)
    try {
      const nextRead = !message.read
      await setContactMessageRead(message._id, nextRead)
      setMessages((list) =>
        list.map((item) => (item._id === message._id ? { ...item, read: nextRead } : item))
      )
      updateUnread(Math.max(0, unread + (nextRead ? -1 : 1)))
    } catch {
      setError('Could not update that message.')
    } finally {
      setBusyId('')
    }
  }

  const remove = async (message) => {
    if (!window.confirm(`Delete the message from ${message.name}?`)) return
    setBusyId(message._id)
    try {
      await deleteContactMessage(message._id)
      setMessages((list) => list.filter((item) => item._id !== message._id))
      if (!message.read) updateUnread(Math.max(0, unread - 1))
    } catch {
      setError('Could not delete that message.')
    } finally {
      setBusyId('')
    }
  }

  const visible = filter === 'unread' ? messages.filter((message) => !message.read) : messages

  return (
    <div>
      <PageHeader
        eyebrow="Inbox"
        title="Messages"
        description="Every transmission sent from the contact form lands here."
        actions={
          <div className="admin-range">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`admin-range-btn ${filter === 'all' ? 'active' : ''}`}
            >
              All ({messages.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`admin-range-btn ${filter === 'unread' ? 'active' : ''}`}
            >
              Unread ({unread})
            </button>
            <button type="button" onClick={load} className="admin-range-btn" disabled={loading}>
              Refresh
            </button>
          </div>
        }
      />

      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      <div className="admin-card">
        <div className="admin-card-head">
          <div>
            <h2 className="admin-card-title">Transmission Inbox</h2>
            <p className="admin-card-sub">
              {loading ? 'Loading messages…' : `${unread} unread of ${messages.length} total`}
            </p>
          </div>
          {unread > 0 && <span className="admin-badge admin-badge--live">{unread} new</span>}
        </div>

        {!loading && visible.length === 0 ? (
          <p className="admin-empty">
            {messages.length === 0
              ? 'No messages yet. Send one from the contact form to see it here.'
              : 'No unread messages. You are all caught up.'}
          </p>
        ) : (
          <div className="admin-msg-list">
            {visible.map((message) => {
              const isBusy = busyId === message._id
              const replySubject = encodeURIComponent(
                `Re: ${message.missionType || 'Your message'} — vikas-vitekari`
              )
              return (
                <article
                  key={message._id}
                  className={`admin-msg ${message.read ? '' : 'admin-msg--unread'}`}
                >
                  <div className="admin-msg-top">
                    <div className="admin-msg-who">
                      <p className="admin-msg-name">
                        {message.name}
                        {!message.read && <span className="admin-msg-dot" aria-label="Unread" />}
                      </p>
                      <a className="admin-msg-email" href={`mailto:${message.email}`}>
                        {message.email}
                      </a>
                    </div>
                    <div className="admin-msg-meta">
                      <span className="admin-badge admin-badge--neutral">
                        {message.missionType || 'Other'}
                      </span>
                      <time dateTime={message.createdAt}>{formatWhen(message.createdAt)}</time>
                    </div>
                  </div>

                  <p className="admin-msg-body">{message.message}</p>

                  <div className="admin-msg-actions">
                    <a
                      className="admin-btn admin-btn--primary admin-btn--sm"
                      href={`mailto:${message.email}?subject=${replySubject}`}
                    >
                      Reply
                    </a>
                    <button
                      type="button"
                      className="admin-btn admin-btn--ghost admin-btn--sm"
                      onClick={() => toggleRead(message)}
                      disabled={isBusy}
                    >
                      {message.read ? 'Mark unread' : 'Mark read'}
                    </button>
                    <button
                      type="button"
                      className="admin-icon-btn admin-icon-btn--danger"
                      onClick={() => remove(message)}
                      disabled={isBusy}
                      title="Delete message"
                      aria-label={`Delete message from ${message.name}`}
                    >
                      ✕
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
