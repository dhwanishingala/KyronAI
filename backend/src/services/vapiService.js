const { buildVapiContextPrompt } = require('../prompts/systemPrompt');
const { normalizePhone } = require('./smsService');

const VAPI_API_URL = 'https://api.vapi.ai';

async function vapiRequest(method, path, body = null) {
  if (!process.env.VAPI_API_KEY) {
    throw new Error('VAPI_API_KEY not configured');
  }

  const opts = {
    method,
    headers: {
      'Authorization': `Bearer ${process.env.VAPI_API_KEY}`,
      'Content-Type': 'application/json',
    },
  };

  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(`${VAPI_API_URL}${path}`, opts);
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Vapi API error ${res.status}: ${errText}`);
  }
  return res.json();
}

async function initiateCall(session, phoneOverride) {
  const phone = normalizePhone(phoneOverride || session.intake.phone);
  if (!phone) {
    return { success: false, message: 'No phone number available.' };
  }

  if (!process.env.VAPI_API_KEY) {
    console.log('[Vapi] No VAPI_API_KEY — simulating call initiation');
    return {
      success: true,
      simulated: true,
      callId: 'sim-' + Date.now(),
      message: `Voice call initiated to ${phone}. (Simulated — configure VAPI_API_KEY for real calls)`,
    };
  }

  const contextPrompt = buildVapiContextPrompt(session);

  const callPayload = {
    phoneNumberId: process.env.VAPI_PHONE_NUMBER_ID,
    customer: { number: phone },
  };

  // Use existing assistant with overrides, or create inline assistant
  if (process.env.VAPI_ASSISTANT_ID) {
    callPayload.assistantId = process.env.VAPI_ASSISTANT_ID;
    callPayload.assistantOverrides = {
      model: {
        provider: 'openai',
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: contextPrompt },
        ],
      },
    };
  } else {
    // Inline assistant definition
    callPayload.assistant = {
      model: {
        provider: 'openai',
        model: 'gpt-4o',
        temperature: 0.4,
        maxTokens: 300,
        messages: [
          { role: 'system', content: contextPrompt },
        ],
      },
      voice: {
        provider: '11labs',
        voiceId: 'rachel',
      },
      firstMessage: `Hi, this is Kyra from Kyron Medical. ${session.intake.firstName ? `Is this ${session.intake.firstName}?` : 'How can I help you today?'}`,
      endCallMessage: 'Thank you for calling Kyron Medical. Have a great day!',
      endCallPhrases: ['goodbye', 'bye', 'hang up', 'end call', 'that\'s all'],
      backchannelingEnabled: true,
      backgroundDenoisingEnabled: true,
    };
  }

  try {
    const result = await vapiRequest('POST', '/call', callPayload);
    console.log('[Vapi] Call initiated:', result.id);
    return {
      success: true,
      callId: result.id,
      status: result.status,
    };
  } catch (err) {
    console.error('[Vapi] Call initiation failed:', err.message);
    return { success: false, message: err.message };
  }
}

async function getCallStatus(callId) {
  if (!process.env.VAPI_API_KEY || callId.startsWith('sim-')) {
    return { id: callId, status: 'ringing', simulated: true };
  }

  try {
    const result = await vapiRequest('GET', `/call/${callId}`);
    return result;
  } catch (err) {
    return { error: err.message };
  }
}

// Handle inbound webhook from Vapi (for call-back recall feature)
async function handleWebhook(payload) {
  const { findSessionByPhone } = require('./sessionStore');
  const { buildVapiContextPrompt } = require('../prompts/systemPrompt');

  if (payload.message?.type === 'call-started' && payload.call?.direction === 'inbound') {
    const callerNumber = payload.call?.customer?.number;
    if (!callerNumber) return;

    const session = findSessionByPhone(callerNumber);
    if (!session) {
      console.log('[Vapi Webhook] Inbound call from unknown number:', callerNumber);
      return;
    }

    console.log('[Vapi Webhook] Recognized returning patient:', session.intake.firstName, callerNumber);

    // Inject context into the active call
    const contextPrompt = buildVapiContextPrompt(session);
    try {
      await vapiRequest('PATCH', `/call/${payload.call.id}`, {
        assistantOverrides: {
          model: {
            messages: [{ role: 'system', content: contextPrompt }],
          },
          firstMessage: `Hi ${session.intake.firstName || 'there'}, welcome back! This is Kyra from Kyron Medical. I remember we were chatting earlier about your appointment${session.bookingId ? ` — it\'s confirmed as booking ${session.bookingId}` : ''}. How can I help you?`,
        },
      });
      console.log('[Vapi Webhook] Context injected for returning patient');
    } catch (err) {
      console.error('[Vapi Webhook] Failed to inject context:', err.message);
    }
  }
}

module.exports = { initiateCall, getCallStatus, handleWebhook };
