const { v4: uuidv4 } = require('uuid');
const db = require('../services/database');

// ─────────────────────────────────────────────
// Static doctor definitions (seeded into DB once)
// ─────────────────────────────────────────────
const DOCTOR_DEFINITIONS = [
  {
    id: 'dr-chen',
    name: 'Dr. Sarah Chen',
    specialty: 'Cardiology',
    title: 'MD, FACC',
    bio: 'Board-certified cardiologist with 15+ years of experience in preventive cardiology, heart failure management, and cardiovascular imaging.',
    avatar: 'SC',
    avatarColor: '#06b6d4',
    availableDays: [1, 3, 5], // Mon, Wed, Fri
    startHour: 9,
    endHour: 16,
    keywords: [
      'heart', 'chest', 'cardiac', 'cardiovascular', 'palpitation', 'palpitations',
      'blood pressure', 'hypertension', 'shortness of breath', 'arrhythmia',
      'cholesterol', 'coronary', 'angina', 'heart attack', 'irregular heartbeat',
      'racing heart', 'heart pain', 'chest tightness', 'chest pressure',
      'edema', 'swelling in legs',
    ],
  },
  {
    id: 'dr-patel',
    name: 'Dr. Raj Patel',
    specialty: 'Orthopedics',
    title: 'MD, FAAOS',
    bio: 'Orthopedic surgeon specializing in sports injuries, joint replacement, and minimally invasive spine procedures.',
    avatar: 'RP',
    avatarColor: '#8b5cf6',
    availableDays: [2, 4], // Tue, Thu
    startHour: 8,
    endHour: 17,
    keywords: [
      'knee', 'back', 'spine', 'hip', 'shoulder', 'elbow', 'wrist', 'ankle', 'foot',
      'bone', 'joint', 'fracture', 'arthritis', 'ligament', 'tendon', 'meniscus',
      'sports injury', 'rotator cuff', 'herniated disc', 'sciatica', 'neck pain',
      'back pain', 'lower back', 'upper back', 'broken bone', 'sprain', 'strain', 'ACL', 'carpal tunnel',
    ],
  },
  {
    id: 'dr-williams',
    name: 'Dr. Aisha Williams',
    specialty: 'Dermatology',
    title: 'MD, FAAD',
    bio: 'Dermatologist specializing in medical and cosmetic dermatology, with expertise in acne, eczema, psoriasis, and skin cancer screening.',
    avatar: 'AW',
    avatarColor: '#10b981',
    availableDays: [1, 2, 4], // Mon, Tue, Thu
    startHour: 10,
    endHour: 17,
    keywords: [
      'skin', 'rash', 'acne', 'mole', 'eczema', 'psoriasis', 'dermatitis',
      'itching', 'itchy', 'hives', 'hair loss', 'alopecia',
      'nail', 'wart', 'lesion', 'spot', 'bump on skin', 'skin cancer',
      'melanoma', 'dry skin', 'rosacea', 'fungal', 'ringworm', 'skin infection',
    ],
  },
  {
    id: 'dr-nakamura',
    name: 'Dr. Kenji Nakamura',
    specialty: 'Neurology',
    title: 'MD, PhD',
    bio: 'Neurologist with expertise in headache disorders, epilepsy, movement disorders, and cognitive neurology.',
    avatar: 'KN',
    avatarColor: '#f59e0b',
    availableDays: [3, 4, 5], // Wed, Thu, Fri
    startHour: 9,
    endHour: 16,
    keywords: [
      'headache', 'migraine', 'seizure', 'epilepsy', 'dizziness', 'vertigo',
      'numbness', 'tingling', 'tremor', 'memory', 'memory loss', 'brain fog',
      'stroke', 'nerve', 'neurological', 'balance', 'weakness', 'paralysis',
      'confusion', 'fainting', 'twitching', 'ms', 'multiple sclerosis', 'parkinson', 'dementia',
    ],
  },
  {
    id: 'dr-okonkwo',
    name: 'Dr. Chioma Okonkwo',
    specialty: 'Gastroenterology',
    title: 'MD, FACG',
    bio: 'Gastroenterologist specializing in digestive disorders, inflammatory bowel disease, liver disease, and preventive colonoscopy.',
    avatar: 'CO',
    avatarColor: '#ef4444',
    availableDays: [1, 3, 5], // Mon, Wed, Fri
    startHour: 8,
    endHour: 15,
    keywords: [
      'stomach', 'abdominal', 'abdomen', 'belly', 'digestive', 'gut',
      'nausea', 'vomiting', 'diarrhea', 'constipation', 'bloating',
      'heartburn', 'acid reflux', 'GERD', 'indigestion', 'gas',
      'colon', 'intestine', 'bowel', 'IBS', 'crohn', 'colitis',
      'liver', 'gallbladder', 'gallstone', 'colonoscopy', 'rectal bleeding', 'ulcer',
    ],
  },
];

// ─────────────────────────────────────────────
// Slot generation helpers
// ─────────────────────────────────────────────
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

function formatDisplayDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return `${DAY_NAMES[date.getDay()]}, ${MONTH_NAMES[m - 1]} ${d}, ${y}`;
}

function formatDisplayTime(hour, minute) {
  const period = hour >= 12 ? 'PM' : 'AM';
  const h = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
  return `${h}:${minute.toString().padStart(2, '0')} ${period}`;
}

function generateSlotsForDoctor(doctorId, availableDays, startHour, endHour) {
  const slots = [];
  const start = new Date('2026-03-27T00:00:00');
  const end = new Date('2026-05-25T00:00:00');
  let counter = 0;

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    if (!availableDays.includes(d.getDay())) continue;
    const dateStr = d.toISOString().split('T')[0];

    for (let hour = startHour; hour < endHour; hour++) {
      for (const minute of [0, 30]) {
        counter++;
        const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        const datetime = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour, minute).toISOString();
        // Deterministically pre-book ~35% of slots (simulates existing patients)
        const isBooked = (counter % 3 === 0) || (counter % 11 === 0) ? 1 : 0;

        slots.push({
          id: `${doctorId}-${dateStr}-${hour}${minute.toString().padStart(2, '0')}`,
          doctorId,
          slot_date: dateStr,
          slot_time: timeStr,
          display_date: formatDisplayDate(dateStr),
          display_time: formatDisplayTime(hour, minute),
          datetime,
          is_booked: isBooked,
          created_at: new Date().toISOString(),
        });
      }
    }
  }
  return slots;
}

// ─────────────────────────────────────────────
// Seed DB on first run (idempotent)
// ─────────────────────────────────────────────
function seedDatabase() {
  const now = new Date().toISOString();

  const insertDoctor = db.prepare(`
    INSERT OR IGNORE INTO doctors
      (id, name, specialty, title, bio, avatar, avatar_color, available_days, start_hour, end_hour, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertKeyword = db.prepare(`
    INSERT INTO doctor_keywords (doctor_id, keyword) VALUES (?, ?)
  `);
  const insertSlot = db.prepare(`
    INSERT OR IGNORE INTO slots
      (id, doctor_id, slot_date, slot_time, display_date, display_time, datetime, is_booked, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const seedAll = db.transaction(() => {
    for (const def of DOCTOR_DEFINITIONS) {
      const exists = db.prepare('SELECT id FROM doctors WHERE id = ?').get(def.id);
      if (exists) continue; // already seeded

      insertDoctor.run(
        def.id, def.name, def.specialty, def.title, def.bio,
        def.avatar, def.avatarColor,
        JSON.stringify(def.availableDays),
        def.startHour, def.endHour, now,
      );

      for (const kw of def.keywords) {
        insertKeyword.run(def.id, kw);
      }

      const slots = generateSlotsForDoctor(def.id, def.availableDays, def.startHour, def.endHour);
      for (const s of slots) {
        insertSlot.run(s.id, s.doctorId, s.slot_date, s.slot_time,
          s.display_date, s.display_time, s.datetime, s.is_booked, s.created_at);
      }

      console.log(`[DB] Seeded ${def.name} with ${slots.length} slots`);
    }
  });

  seedAll();
}

seedDatabase();

// ─────────────────────────────────────────────
// Public API (replaces old in-memory functions)
// ─────────────────────────────────────────────

function getDoctors() {
  const rows = db.prepare('SELECT * FROM doctors').all();
  return rows.map(r => ({
    id: r.id,
    name: r.name,
    specialty: r.specialty,
    title: r.title,
    bio: r.bio,
    avatar: r.avatar,
    avatarColor: r.avatar_color,
    availableDays: JSON.parse(r.available_days),
    startHour: r.start_hour,
    endHour: r.end_hour,
  }));
}

function getDoctor(id) {
  const r = db.prepare('SELECT * FROM doctors WHERE id = ?').get(id);
  if (!r) return null;
  return {
    id: r.id, name: r.name, specialty: r.specialty, title: r.title,
    bio: r.bio, avatar: r.avatar, avatarColor: r.avatar_color,
  };
}

function matchDoctors(reason) {
  const reasonLower = reason.toLowerCase();
  const keywords = db.prepare('SELECT doctor_id, keyword FROM doctor_keywords').all();

  const scores = {};
  for (const { doctor_id, keyword } of keywords) {
    if (reasonLower.includes(keyword.toLowerCase())) {
      scores[doctor_id] = (scores[doctor_id] || 0) + keyword.split(' ').length;
    }
  }

  const ranked = Object.entries(scores)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => getDoctor(id))
    .filter(Boolean);

  return ranked;
}

function getAvailableSlots(doctorId, limit = 16) {
  const now = new Date().toISOString();
  return db.prepare(`
    SELECT * FROM slots
    WHERE doctor_id = ? AND is_booked = 0 AND datetime > ?
    ORDER BY datetime ASC
    LIMIT ?
  `).all(doctorId, now, limit).map(r => ({
    id: r.id,
    doctorId: r.doctor_id,
    date: r.slot_date,
    displayDate: r.display_date,
    time: r.slot_time,
    displayTime: r.display_time,
    datetime: r.datetime,
    isBooked: r.is_booked === 1,
  }));
}

// Atomic booking — returns false if slot is already taken
function bookSlot(doctorId, slotId) {
  const result = db.prepare(`
    UPDATE slots SET is_booked = 1
    WHERE id = ? AND doctor_id = ? AND is_booked = 0
  `).run(slotId, doctorId);
  return result.changes > 0;
}

function getSlotById(doctorId, slotId) {
  const r = db.prepare('SELECT * FROM slots WHERE id = ? AND doctor_id = ?').get(slotId, doctorId);
  if (!r) return null;
  return {
    id: r.id, doctorId: r.doctor_id, date: r.slot_date,
    displayDate: r.display_date, time: r.slot_time,
    displayTime: r.display_time, datetime: r.datetime, isBooked: r.is_booked === 1,
  };
}

// Save a confirmed appointment
function saveAppointment(details) {
  const { bookingId, sessionId, doctor, slot, patient } = details;
  db.prepare(`
    INSERT OR IGNORE INTO appointments
      (id, booking_id, session_id, first_name, last_name, dob, phone, email, sms_opt_in,
       doctor_id, doctor_name, specialty, slot_id, appointment_date, appointment_time,
       reason, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?)
  `).run(
    uuidv4(), bookingId, sessionId,
    patient.firstName, patient.lastName, patient.dob, patient.phone, patient.email,
    patient.smsOptIn ? 1 : 0,
    doctor.id, doctor.name, doctor.specialty,
    slot.id, slot.date, slot.time,
    patient.reason, new Date().toISOString(),
  );
}

// ─────────────────────────────────────────────
// Office & Prescription (unchanged)
// ─────────────────────────────────────────────
const OFFICE_INFO = {
  name: 'Kyron Medical Group',
  address: '1200 Westlake Ave N, Suite 400, Seattle, WA 98109',
  phone: '(206) 555-0100',
  hours: {
    'Monday - Friday': '8:00 AM – 6:00 PM',
    'Saturday': '9:00 AM – 1:00 PM',
    'Sunday': 'Closed',
  },
  parking: 'Free covered parking in the building garage. Entrance on Westlake Ave N.',
  accessibility: 'Fully ADA accessible. Elevator access to all floors.',
  telehealth: 'Available for established patients. Request via patient portal.',
  urgentCare: 'After-hours: (206) 555-0199. Emergencies: call 911.',
};

const PRESCRIPTION_DATA = {
  'metformin':    { medication: 'Metformin 500mg',    lastFilled: '2026-02-15', refillsRemaining: 3, status: 'ready',      readyDate: '2026-03-20' },
  'lisinopril':   { medication: 'Lisinopril 10mg',    lastFilled: '2026-03-01', refillsRemaining: 2, status: 'ready',      readyDate: '2026-03-28' },
  'atorvastatin': { medication: 'Atorvastatin 20mg',  lastFilled: '2026-01-20', refillsRemaining: 0, status: 'needs_auth', readyDate: null },
  'default':      { medication: 'Your prescription',  lastFilled: '2026-02-20', refillsRemaining: 1, status: 'pending',    readyDate: '2026-03-30' },
};

function getPrescriptionStatus(_patientName, medication) {
  const key = medication ? medication.toLowerCase().split(' ')[0] : 'default';
  return PRESCRIPTION_DATA[key] || PRESCRIPTION_DATA['default'];
}

// Expose raw doctor definitions for system prompt
const doctors = getDoctors();

module.exports = {
  doctors,
  getDoctor,
  matchDoctors,
  getAvailableSlots,
  bookSlot,
  getSlotById,
  saveAppointment,
  OFFICE_INFO,
  getPrescriptionStatus,
};
