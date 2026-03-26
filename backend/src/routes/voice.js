const express = require('express');
const router = express.Router();
const { getSession, updateSession } = require('../services/sessionStore');
const { initiateCall, getCallStatus, handleWebhook } = require('../services/vapiService');

// POST /api/voice/initiate — start a voice call
router.post('/initiate', async (req, res) => {
  const { sessionId, phone } = req.body;

  if (!sessionId) {
    return res.status(400).json({ error: 'sessionId is required' });
  }

  const session = getSession(sessionId);
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  const phoneNumber = phone || session.intake.phone;
  if (!phoneNumber) {
    return res.status(400).json({ error: 'No phone number available. Please provide a phone number.' });
  }

  const result = await initiateCall(session, phoneNumber);

  if (result.success) {
    updateSession(sessionId, {
      vapiCallId: result.callId,
      vapiCallStatus: 'initiating',
    });
  }

  res.json(result);
});

// GET /api/voice/status/:callId — poll call status
router.get('/status/:callId', async (req, res) => {
  const { callId } = req.params;
  const result = await getCallStatus(callId);
  res.json(result);
});

// POST /api/voice/webhook — Vapi webhook handler (call events)
router.post('/webhook', async (req, res) => {
  // Verify Vapi signature in production
  if (process.env.VAPI_WEBHOOK_SECRET) {
    const signature = req.headers['x-vapi-signature'];
    if (!signature) {
      return res.status(401).json({ error: 'Missing signature' });
    }
    // TODO: Verify HMAC signature
  }

  await handleWebhook(req.body);
  res.json({ received: true });
});

module.exports = router;
