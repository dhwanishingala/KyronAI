// In-memory session store with TTL
// Interface designed for easy Redis migration

const sessions = new Map();
const SESSION_TTL_MS = 60 * 60 * 1000; // 1 hour

// Sessions indexed by phone number for call-back recall
const phoneToSessionId = new Map();

function createSession() {
  const { v4: uuidv4 } = require('uuid');
  const id = uuidv4();
  const session = {
    id,
    createdAt: new Date().toISOString(),
    lastActivityAt: new Date().toISOString(),
    phase: 'GREETING',
    intake: {
      firstName: null,
      lastName: null,
      dob: null,
      phone: null,
      email: null,
      reason: null,
      smsOptIn: false,
    },
    matchedDoctor: null,
    doctorCandidates: [],
    selectedSlot: null,
    bookingId: null,
    bookingDetails: null,
    messages: [], // Anthropic message history
    vapiCallId: null,
    vapiCallStatus: null,
    workflow: 'APPOINTMENT', // APPOINTMENT | PRESCRIPTION | OFFICE_INFO
  };
  sessions.set(id, session);
  return session;
}

function getSession(id) {
  const session = sessions.get(id);
  if (!session) return null;

  // Check TTL
  const lastActivity = new Date(session.lastActivityAt).getTime();
  if (Date.now() - lastActivity > SESSION_TTL_MS) {
    sessions.delete(id);
    if (session.intake.phone) phoneToSessionId.delete(session.intake.phone);
    return null;
  }

  session.lastActivityAt = new Date().toISOString();
  return session;
}

function updateSession(id, updates) {
  const session = sessions.get(id);
  if (!session) return null;

  Object.assign(session, updates);
  session.lastActivityAt = new Date().toISOString();

  // Index by phone for call-back feature
  if (updates.intake?.phone && !phoneToSessionId.has(updates.intake.phone)) {
    phoneToSessionId.set(updates.intake.phone, id);
  }

  return session;
}

function findSessionByPhone(phone) {
  const sessionId = phoneToSessionId.get(phone);
  if (!sessionId) return null;
  return getSession(sessionId);
}

// Add a message to session history (OpenAI format)
// role can be: 'user' (string), 'assistant' (string), 'assistant_with_tools' (full message obj), 'tool' (tool result obj)
function addMessage(sessionId, role, content) {
  const session = sessions.get(sessionId);
  if (!session) return;

  if (role === 'assistant_with_tools') {
    // content is already a full OpenAI assistant message object with tool_calls
    session.messages.push(content);
  } else if (role === 'tool') {
    // content is already a full OpenAI tool result message object
    session.messages.push(content);
  } else {
    session.messages.push({ role, content });
  }

  session.lastActivityAt = new Date().toISOString();

  // Keep last 40 messages to stay within context limits
  if (session.messages.length > 40) {
    session.messages = session.messages.slice(-40);
  }
}

// Cleanup expired sessions
function cleanup() {
  const now = Date.now();
  for (const [id, session] of sessions.entries()) {
    const lastActivity = new Date(session.lastActivityAt).getTime();
    if (now - lastActivity > SESSION_TTL_MS) {
      if (session.intake.phone) phoneToSessionId.delete(session.intake.phone);
      sessions.delete(id);
    }
  }
}

// Run cleanup every 5 minutes
setInterval(cleanup, 5 * 60 * 1000);

module.exports = {
  createSession,
  getSession,
  updateSession,
  findSessionByPhone,
  addMessage,
};
