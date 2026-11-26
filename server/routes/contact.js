import { Router } from 'express'
import mongoose from 'mongoose'
import ContactMessage from '../models/ContactMessage.js'
import auth from '../middleware/auth.js'

const router = Router()

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Public: the portfolio contact form.
router.post('/', async (req, res) => {
  try {
    const { name, email, missionType, message } = req.body || {}

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ message: 'Name is required' })
    }
    if (!email || typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
      return res.status(400).json({ message: 'A valid email is required' })
    }
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ message: 'Message is required' })
    }

    const doc = await ContactMessage.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      missionType: (missionType || 'Other').trim(),
      message: message.trim(),
    })

    res.status(201).json({ success: true, id: doc._id })
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Failed to save message' })
  }
})

// Admin: inbox.
router.get('/', auth, async (req, res) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500)
    const [messages, unread] = await Promise.all([
      ContactMessage.find().sort({ createdAt: -1 }).limit(limit).lean(),
      ContactMessage.countDocuments({ read: { $ne: true } }),
    ])

    res.set('Cache-Control', 'no-store')
    res.json({ messages, unread })
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Failed to load messages' })
  }
})

// Admin: unread counter (used by the sidebar badge).
router.get('/unread', auth, async (_req, res) => {
  try {
    const unread = await ContactMessage.countDocuments({ read: { $ne: true } })
    res.set('Cache-Control', 'no-store')
    res.json({ unread })
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Failed to count messages' })
  }
})

// Admin: mark read / unread.
router.patch('/:id', auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid message id' })
    }
    const read = req.body?.read !== false
    const doc = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { $set: { read } },
      { new: true }
    )
    if (!doc) return res.status(404).json({ message: 'Message not found' })
    res.json({ success: true, read: doc.read })
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Failed to update message' })
  }
})

// Admin: delete.
router.delete('/:id', auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid message id' })
    }
    const doc = await ContactMessage.findByIdAndDelete(req.params.id)
    if (!doc) return res.status(404).json({ message: 'Message not found' })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ message: err?.message || 'Failed to delete message' })
  }
})

export default router
