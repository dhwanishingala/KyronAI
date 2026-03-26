const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_DIR = path.join(__dirname, '../../data');
const DB_PATH = path.join(DB_DIR, 'kyron_medical.db');

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  -- ─────────────────────────────────────────────
  -- DOCTORS
  -- ─────────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS doctors (
    id            TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    specialty     TEXT NOT NULL,
    title         TEXT,
    bio           TEXT,
    avatar        TEXT,
    avatar_color  TEXT,
    available_days TEXT NOT NULL, -- JSON array e.g. [1,3,5]
    start_hour    INTEGER NOT NULL,
    end_hour      INTEGER NOT NULL,
    created_at    TEXT NOT NULL
  );

  -- Keywords used for semantic matching to doctors
  CREATE TABLE IF NOT EXISTS doctor_keywords (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    doctor_id  TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    keyword    TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_keywords_doctor ON doctor_keywords(doctor_id);

  -- ─────────────────────────────────────────────
  -- AVAILABILITY SLOTS
  -- ─────────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS slots (
    id           TEXT PRIMARY KEY,
    doctor_id    TEXT NOT NULL REFERENCES doctors(id),
    slot_date    TEXT NOT NULL,  -- YYYY-MM-DD
    slot_time    TEXT NOT NULL,  -- HH:MM
    display_date TEXT NOT NULL,
    display_time TEXT NOT NULL,
    datetime     TEXT NOT NULL,  -- ISO string
    is_booked    INTEGER DEFAULT 0,
    created_at   TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_slots_doctor   ON slots(doctor_id);
  CREATE INDEX IF NOT EXISTS idx_slots_avail    ON slots(doctor_id, is_booked, datetime);

  -- ─────────────────────────────────────────────
  -- PATIENTS
  -- ─────────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS patients (
    id          TEXT PRIMARY KEY,
    first_name  TEXT,
    last_name   TEXT,
    dob         TEXT,
    phone       TEXT,
    email       TEXT,
    sms_opt_in  INTEGER DEFAULT 0,
    created_at  TEXT NOT NULL,
    updated_at  TEXT NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_phone
    ON patients(phone) WHERE phone IS NOT NULL;

  -- ─────────────────────────────────────────────
  -- SESSIONS  (one per chat session)
  -- ─────────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS sessions (
    id                TEXT PRIMARY KEY,
    patient_id        TEXT REFERENCES patients(id),
    phase             TEXT DEFAULT 'GREETING',
    workflow          TEXT DEFAULT 'APPOINTMENT',
    matched_doctor_id TEXT REFERENCES doctors(id),
    booking_id        TEXT,
    vapi_call_id      TEXT,
    created_at        TEXT NOT NULL,
    last_activity_at  TEXT NOT NULL
  );

  -- ─────────────────────────────────────────────
  -- MESSAGES  (full OpenAI conversation history)
  -- ─────────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS messages (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id  TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    role        TEXT NOT NULL,
    content     TEXT NOT NULL,  -- JSON.stringify for objects, plain string otherwise
    created_at  TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id);

  -- ─────────────────────────────────────────────
  -- APPOINTMENTS  (confirmed bookings)
  -- ─────────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS appointments (
    id                TEXT PRIMARY KEY,
    booking_id        TEXT NOT NULL UNIQUE,
    session_id        TEXT REFERENCES sessions(id),
    patient_id        TEXT REFERENCES patients(id),
    first_name        TEXT,
    last_name         TEXT,
    dob               TEXT,
    phone             TEXT,
    email             TEXT,
    sms_opt_in        INTEGER DEFAULT 0,
    doctor_id         TEXT NOT NULL REFERENCES doctors(id),
    doctor_name       TEXT NOT NULL,
    specialty         TEXT,
    slot_id           TEXT NOT NULL REFERENCES slots(id),
    appointment_date  TEXT NOT NULL,
    appointment_time  TEXT NOT NULL,
    reason            TEXT,
    status            TEXT DEFAULT 'confirmed',
    created_at        TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_appt_patient ON appointments(patient_id);
  CREATE INDEX IF NOT EXISTS idx_appt_doctor  ON appointments(doctor_id);
  CREATE INDEX IF NOT EXISTS idx_appt_date    ON appointments(appointment_date);

  -- ─────────────────────────────────────────────
  -- PRESCRIPTIONS  (seeded per patient, per medication)
  -- ─────────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS prescriptions (
    id                  TEXT PRIMARY KEY,
    patient_phone       TEXT,             -- lookup key (matches patients.phone)
    patient_name        TEXT,             -- loose match fallback
    medication_name     TEXT NOT NULL,
    medication_key      TEXT NOT NULL,    -- lowercase first word, for fast lookup
    last_filled         TEXT,
    refills_remaining   INTEGER DEFAULT 0,
    status              TEXT DEFAULT 'pending', -- ready | pending | needs_auth
    ready_date          TEXT,
    prescribing_doctor  TEXT,
    created_at          TEXT NOT NULL,
    updated_at          TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_rx_phone ON prescriptions(patient_phone);
  CREATE INDEX IF NOT EXISTS idx_rx_key   ON prescriptions(medication_key);
`);

console.log('[DB] SQLite initialized:', DB_PATH);

module.exports = db;
