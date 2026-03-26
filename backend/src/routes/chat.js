const express = require('express');
const router = express.Router();
const { createSession, getSession } = require('../services/sessionStore');
const { chat, getInitialGreeting } = require('../services/claude');
const { checkInput, checkOutput } = require('../services/safetyGuard');

// POST /api/chat/start — initialize a session and get the greeting
router.post('/start', async (req, res) => {
  try {
    const session = createSession();
    const greeting = await getInitialGreeting(session);
    res.json({
      sessionId: session.id,
      reply: greeting,
      action: null,
    });
  } catch (err) {
    console.error('[Chat] Start error:', err);
    res.status(500).json({ error: 'Failed to start session', details: err.message });
  }
});

// POST /api/chat/message — send a message and get a reply
router.post('/message', async (req, res) => {
  const { sessionId, message } = req.body;

  if (!sessionId || !message) {
    return res.status(400).json({ error: 'sessionId and message are required' });
  }

  let session = getSession(sessionId);
  if (!session) {
    // Session expired — create a new one
    session = createSession();
    return res.json({
      sessionId: session.id,
      reply: "It looks like your session has expired. Let me start fresh — welcome to Kyron Medical! How can I help you today?",
      action: null,
      sessionExpired: true,
    });
  }

  const inputCheck = checkInput(message);
  if (!inputCheck.safe) {
    return res.json({ sessionId: session.id, reply: inputCheck.reply, action: null });
  }

  try {
    const { reply, action } = await chat(session, message);

    const outputCheck = checkOutput(reply);
    if (!outputCheck.safe) {
      return res.json({ sessionId: session.id, reply: outputCheck.reply, action: null });
    }

    res.json({
      sessionId: session.id,
      reply,
      action,
    });
  } catch (err) {
    console.error('[Chat] Message error:', err);
    res.status(500).json({
      error: 'Failed to process message',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }
});

// GET /api/chat/session/:id — get session state + message history for page-refresh restore
router.get('/session/:id', (req, res) => {
  const session = getSession(req.params.id);
  if (!session) return res.status(404).json({ error: 'Session not found or expired' });

  // Convert OpenAI-format message history to plain frontend format (text only)
  const history = session.messages
    .filter(m =>
      (m.role === 'user' || m.role === 'assistant') &&
      typeof m.content === 'string' &&
      m.content.trim().length > 0
    )
    .map(m => ({ role: m.role, content: m.content }));

  res.json({
    id: session.id,
    phase: session.phase,
    intake: session.intake,
    matchedDoctor: session.matchedDoctor,
    selectedSlot: session.selectedSlot,
    bookingId: session.bookingId,
    workflow: session.workflow,
    history,
  });
});

module.exports = router;
