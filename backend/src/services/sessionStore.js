const { v4: uuidv4 } = require('uuid');
const db = require('./database');

// ─────────────────────────────────────────────
// In-memory cache (fast reads during active session)
// DB is the source of truth; cache is rebuilt on restart
// ─────────────────────────────────────────────
const sessionCache = new Map();
const phoneToSessionId = new Map(); // phone → sessionId for call-back recall
const SESSION_TTL_MS = 60 * 60 * 1000; // 1 hour

function _rowToSession(row, messages = []) {
  return {
    id: row.id,
    createdAt: row.created_at,
    lastActivityAt: row.last_activity_at,
    phase: row.phase || 'GREETING',
    workflow: row.workflow || 'APPOINTMENT',
    intake: {
      firstName: row.first_name || null,
      lastName: row.last_name || null,
      dob: row.dob || null,
      phone: row.phone || null,
      email: row.email || null,
      reason: null, // restored from session context, not patients table
      smsOptIn: row.sms_opt_in === 1,
    },
    matchedDoctor: row.matched_doctor_id
      ? { id: row.matched_doctor_id } // hydrated lazily if needed
      : null,
    doctorCandidates: [],
    selectedSlot: null,
    bookingId: row.booking_id || null,
    bookingDetails: null,
    vapiCallId: row.vapi_call_id || null,
    vapiCallStatus: null,
    messages,
  };
}

// Load active sessions from DB on startup (within TTL window)
function _loadFromDB() {
  const cutoff = new Date(Date.now() - SESSION_TTL_MS).toISOString();
  const rows = db.prepare(`
    SELECT s.*,
      p.first_name, p.last_name, p.dob, p.phone, p.email, p.sms_opt_in
    FROM sessions s
    LEFT JOIN patients p ON s.patient_id = p.id
    WHERE s.last_activity_at > ?
  `).all(cutoff);

  for (const row of rows) {
    const msgRows = db.prepare(
      'SELECT role, content FROM messages WHERE session_id = ? ORDER BY id ASC'
    ).all(row.id);

    const messages = msgRows.map(m => {
      try { return JSON.parse(m.content); } catch { return { role: m.role, content: m.content }; }
    });

    const session = _rowToSession(row, messages);
    sessionCache.set(session.id, session);
    if (session.intake.phone) phoneToSessionId.set(session.intake.phone, session.id);
  }
  console.log(`[SessionStore] Restored ${rows.length} active session(s) from DB`);
}

_loadFromDB();

// ─────────────────────────────────────────────
// Upsert patient record when intake data arrives
// ─────────────────────────────────────────────
function _upsertPatient(intake, sessionId) {
  if (!intake.phone && !intake.email) return null;

  const now = new Date().toISOString();

  // Find existing patient by phone
  let patient = intake.phone
    ? db.prepare('SELECT id FROM patients WHERE phone = ?').get(intake.phone)
    : null;

  if (patient) {
    db.prepare(`
      UPDATE patients SET
        first_name = COALESCE(?, first_name),
        last_name  = COALESCE(?, last_name),
        dob        = COALESCE(?, dob),
        email      = COALESCE(?, email),
        sms_opt_in = ?,
        updated_at = ?
      WHERE id = ?
    `).run(
      intake.firstName, intake.lastName, intake.dob, intake.email,
      intake.smsOptIn ? 1 : 0, now, patient.id,
    );
  } else {
    patient = { id: uuidv4() };
    db.prepare(`
      INSERT INTO patients (id, first_name, last_name, dob, phone, email, sms_opt_in, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      patient.id, intake.firstName, intake.lastName, intake.dob,
      intake.phone, intake.email, intake.smsOptIn ? 1 : 0, now, now,
    );
  }

  // Link session → patient
  db.prepare('UPDATE sessions SET patient_id = ? WHERE id = ?').run(patient.id, sessionId);

  return patient.id;
}

// ─────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────

function createSession() {
  const now = new Date().toISOString();
  const id = uuidv4();

  const session = {
    id,
    createdAt: now,
    lastActivityAt: now,
    phase: 'GREETING',
    workflow: 'APPOINTMENT',
    intake: {
      firstName: null, lastName: null, dob: null,
      phone: null, email: null, reason: null, smsOptIn: false,
    },
    matchedDoctor: null,
    doctorCandidates: [],
    selectedSlot: null,
    bookingId: null,
    bookingDetails: null,
    messages: [],
    vapiCallId: null,
    vapiCallStatus: null,
  };

  db.prepare(`
    INSERT INTO sessions (id, phase, workflow, created_at, last_activity_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, session.phase, session.workflow, now, now);

  sessionCache.set(id, session);
  return session;
}

function getSession(id) {
  const session = sessionCache.get(id);
  if (!session) return null;

  const age = Date.now() - new Date(session.lastActivityAt).getTime();
  if (age > SESSION_TTL_MS) {
    sessionCache.delete(id);
    if (session.intake.phone) phoneToSessionId.delete(session.intake.phone);
    return null;
  }

  session.lastActivityAt = new Date().toISOString();
  return session;
}

function updateSession(id, updates) {
  const session = sessionCache.get(id);
  if (!session) return null;

  Object.assign(session, updates);
  session.lastActivityAt = new Date().toISOString();

  // Merge intake updates
  if (updates.intake) {
    Object.assign(session.intake, updates.intake);

    // Update phone index for call-back recall
    if (session.intake.phone) {
      phoneToSessionId.set(session.intake.phone, id);
    }

    // Persist patient record whenever intake changes
    _upsertPatient(session.intake, id);
  }

  // Persist session metadata
  const now = session.lastActivityAt;
  db.prepare(`
    UPDATE sessions SET
      phase             = ?,
      workflow          = ?,
      matched_doctor_id = ?,
      booking_id        = ?,
      vapi_call_id      = ?,
      last_activity_at  = ?
    WHERE id = ?
  `).run(
    session.phase,
    session.workflow,
    session.matchedDoctor?.id || updates.matchedDoctor?.id || null,
    session.bookingId,
    session.vapiCallId,
    now,
    id,
  );

  return session;
}

function findSessionByPhone(phone) {
  const sessionId = phoneToSessionId.get(phone);
  if (!sessionId) return null;
  return getSession(sessionId);
}

// Add a message — persists to DB and updates in-memory cache
function addMessage(sessionId, role, content) {
  const session = sessionCache.get(sessionId);
  if (!session) return;

  let messageObj;
  if (role === 'assistant_with_tools' || role === 'tool') {
    // content is already a full OpenAI message object
    messageObj = content;
  } else {
    messageObj = { role, content };
  }

  session.messages.push(messageObj);
  session.lastActivityAt = new Date().toISOString();

  // Keep last 40 messages in memory
  if (session.messages.length > 40) {
    session.messages = session.messages.slice(-40);
  }

  // Persist to DB
  db.prepare(`
    INSERT INTO messages (session_id, role, content, created_at)
    VALUES (?, ?, ?, ?)
  `).run(
    sessionId,
    messageObj.role,
    typeof messageObj.content === 'string' ? messageObj.content : JSON.stringify(messageObj),
    new Date().toISOString(),
  );
}

// Cleanup expired sessions from cache every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [id, session] of sessionCache.entries()) {
    if (now - new Date(session.lastActivityAt).getTime() > SESSION_TTL_MS) {
      if (session.intake.phone) phoneToSessionId.delete(session.intake.phone);
      sessionCache.delete(id);
    }
  }
}, 5 * 60 * 1000);

module.exports = {
  createSession,
  getSession,
  updateSession,
  findSessionByPhone,
  addMessage,
};
