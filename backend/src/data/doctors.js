// Hardcoded doctor data with generated availability slots
// Slots cover March 27 - May 25, 2026 (30-60 days from March 26, 2026)

function formatDisplayTime(hour, minute) {
  const period = hour >= 12 ? 'PM' : 'AM';
  const h = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
  return `${h}:${minute.toString().padStart(2, '0')} ${period}`;
}

function formatDisplayDate(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

// availableDays: 0=Sun,1=Mon,2=Tue,3=Wed,4=Thu,5=Fri,6=Sat
function generateSlots(doctorId, availableDays, startHour, endHour) {
  const slots = [];
  const startDate = new Date('2026-03-27T00:00:00');
  const endDate = new Date('2026-05-25T00:00:00');
  let counter = 0;

  for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
    const dayOfWeek = d.getDay();
    if (!availableDays.includes(dayOfWeek)) continue;

    const dateStr = d.toISOString().split('T')[0];

    for (let hour = startHour; hour < endHour; hour++) {
      for (const minute of [0, 30]) {
        counter++;
        // Deterministically mark ~35% as already booked
        const isBooked = (counter % 3 === 0) || (counter % 11 === 0);

        slots.push({
          id: `${doctorId}-${dateStr}-${hour}${minute.toString().padStart(2, '0')}`,
          doctorId,
          date: dateStr,
          displayDate: formatDisplayDate(dateStr),
          time: `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`,
          displayTime: formatDisplayTime(hour, minute),
          datetime: new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour, minute).toISOString(),
          isBooked,
        });
      }
    }
  }

  return slots;
}

// Track booked slots in memory (mutated on booking)
const allSlots = {};

const DOCTORS_DATA = [
  {
    id: 'dr-chen',
    name: 'Dr. Sarah Chen',
    specialty: 'Cardiology',
    title: 'MD, FACC',
    bio: 'Board-certified cardiologist with 15+ years of experience in preventive cardiology, heart failure management, and cardiovascular imaging.',
    keywords: [
      'heart', 'chest', 'cardiac', 'cardiovascular', 'palpitation', 'palpitations',
      'blood pressure', 'hypertension', 'shortness of breath', 'arrhythmia',
      'cholesterol', 'coronary', 'angina', 'heart attack', 'irregular heartbeat',
      'racing heart', 'heart pain', 'chest tightness', 'chest pressure',
      'edema', 'swelling in legs', 'fatigue cardiac'
    ],
    availableDays: [1, 3, 5], // Mon, Wed, Fri
    startHour: 9,
    endHour: 16, // 9 AM - 4 PM (last slot 3:30 PM)
    avatar: 'SC',
    avatarColor: '#06b6d4',
  },
  {
    id: 'dr-patel',
    name: 'Dr. Raj Patel',
    specialty: 'Orthopedics',
    title: 'MD, FAAOS',
    bio: 'Orthopedic surgeon specializing in sports injuries, joint replacement, and minimally invasive spine procedures.',
    keywords: [
      'knee', 'back', 'spine', 'hip', 'shoulder', 'elbow', 'wrist', 'ankle', 'foot',
      'bone', 'joint', 'fracture', 'arthritis', 'ligament', 'tendon', 'meniscus',
      'sports injury', 'rotator cuff', 'herniated disc', 'sciatica', 'neck pain',
      'back pain', 'lower back', 'upper back', 'muscle pain', 'joint pain',
      'broken bone', 'sprain', 'strain', 'ACL', 'carpal tunnel'
    ],
    availableDays: [2, 4], // Tue, Thu
    startHour: 8,
    endHour: 17, // 8 AM - 5 PM (last slot 4:30 PM)
    avatar: 'RP',
    avatarColor: '#8b5cf6',
  },
  {
    id: 'dr-williams',
    name: 'Dr. Aisha Williams',
    specialty: 'Dermatology',
    title: 'MD, FAAD',
    bio: 'Dermatologist specializing in medical and cosmetic dermatology, with expertise in acne, eczema, psoriasis, and skin cancer screening.',
    keywords: [
      'skin', 'rash', 'acne', 'mole', 'eczema', 'psoriasis', 'dermatitis',
      'itching', 'itchy', 'hives', 'urticaria', 'hair loss', 'alopecia',
      'nail', 'wart', 'lesion', 'spot', 'bump on skin', 'skin cancer',
      'melanoma', 'sunburn', 'dry skin', 'oily skin', 'seborrheic',
      'rosacea', 'fungal', 'ringworm', 'skin infection', 'sebaceous cyst'
    ],
    availableDays: [1, 2, 4], // Mon, Tue, Thu
    startHour: 10,
    endHour: 17, // 10 AM - 5 PM (last slot 4:30 PM)
    avatar: 'AW',
    avatarColor: '#10b981',
  },
  {
    id: 'dr-nakamura',
    name: 'Dr. Kenji Nakamura',
    specialty: 'Neurology',
    title: 'MD, PhD',
    bio: 'Neurologist with expertise in headache disorders, epilepsy, movement disorders, and cognitive neurology.',
    keywords: [
      'headache', 'migraine', 'seizure', 'epilepsy', 'dizziness', 'vertigo',
      'numbness', 'tingling', 'tremor', 'memory', 'memory loss', 'brain fog',
      'stroke', 'nerve', 'neurological', 'balance', 'weakness', 'paralysis',
      'speech', 'vision changes', 'blurry vision', 'double vision',
      'confusion', 'fainting', 'loss of consciousness', 'twitching',
      'ms', 'multiple sclerosis', 'parkinson', 'dementia', 'alzheimer'
    ],
    availableDays: [3, 4, 5], // Wed, Thu, Fri
    startHour: 9,
    endHour: 16,
    avatar: 'KN',
    avatarColor: '#f59e0b',
  },
  {
    id: 'dr-okonkwo',
    name: 'Dr. Chioma Okonkwo',
    specialty: 'Gastroenterology',
    title: 'MD, FACG',
    bio: 'Gastroenterologist specializing in digestive disorders, inflammatory bowel disease, liver disease, and preventive colonoscopy.',
    keywords: [
      'stomach', 'abdominal', 'abdomen', 'belly', 'digestive', 'gut',
      'nausea', 'vomiting', 'diarrhea', 'constipation', 'bloating',
      'heartburn', 'acid reflux', 'GERD', 'indigestion', 'gas',
      'colon', 'intestine', 'bowel', 'IBS', 'crohn', 'colitis',
      'liver', 'gallbladder', 'gallstone', 'jaundice', 'colonoscopy',
      'rectal bleeding', 'blood in stool', 'appetite loss', 'weight loss digestive',
      'swallowing', 'dysphagia', 'ulcer', 'h. pylori'
    ],
    availableDays: [1, 3, 5], // Mon, Wed, Fri
    startHour: 8,
    endHour: 15, // 8 AM - 3 PM (last slot 2:30 PM)
    avatar: 'CO',
    avatarColor: '#ef4444',
  },
];

// Generate and store all slots
DOCTORS_DATA.forEach(doctor => {
  const slots = generateSlots(doctor.id, doctor.availableDays, doctor.startHour, doctor.endHour);
  allSlots[doctor.id] = slots;
});

// Public API
const doctors = DOCTORS_DATA.map(d => ({
  id: d.id,
  name: d.name,
  specialty: d.specialty,
  title: d.title,
  bio: d.bio,
  keywords: d.keywords,
  avatar: d.avatar,
  avatarColor: d.avatarColor,
}));

function getDoctor(id) {
  return doctors.find(d => d.id === id) || null;
}

function matchDoctors(reason) {
  const reasonLower = reason.toLowerCase();

  const scored = doctors.map(doctor => {
    let score = 0;
    for (const keyword of doctor.keywords) {
      if (reasonLower.includes(keyword.toLowerCase())) {
        score += keyword.split(' ').length; // Multi-word keywords score higher
      }
    }
    return { doctor, score };
  });

  scored.sort((a, b) => b.score - a.score);

  // Return top 3 matches with score > 0, or empty if no match
  return scored.filter(s => s.score > 0).slice(0, 3).map(s => s.doctor);
}

function getAvailableSlots(doctorId, limit = 20) {
  const slots = allSlots[doctorId] || [];
  const now = new Date();
  return slots
    .filter(s => !s.isBooked && new Date(s.datetime) > now)
    .slice(0, limit);
}

function bookSlot(doctorId, slotId) {
  const slots = allSlots[doctorId];
  if (!slots) return false;
  const slot = slots.find(s => s.id === slotId);
  if (!slot || slot.isBooked) return false;
  slot.isBooked = true;
  return true;
}

function getSlotById(doctorId, slotId) {
  const slots = allSlots[doctorId] || [];
  return slots.find(s => s.id === slotId) || null;
}

// Office information
const OFFICE_INFO = {
  name: 'Kyron Medical Group',
  address: '1200 Westlake Ave N, Suite 400, Seattle, WA 98109',
  phone: '(206) 555-0100',
  fax: '(206) 555-0101',
  email: 'info@kyronmedical.com',
  hours: {
    'Monday - Friday': '8:00 AM – 6:00 PM',
    'Saturday': '9:00 AM – 1:00 PM',
    'Sunday': 'Closed',
  },
  parking: 'Free covered parking available in the building garage. Entrance on Westlake Ave N.',
  accessibility: 'Fully ADA accessible. Elevator access to all floors. Accessible parking reserved near entrance.',
  telehealth: 'Telehealth appointments available for established patients. Request via patient portal or call our office.',
  urgentCare: 'For urgent after-hours concerns, please call (206) 555-0199. For emergencies, call 911.',
};

// Mock prescription data
const PRESCRIPTION_DATA = {
  'metformin': { medication: 'Metformin 500mg', lastFilled: '2026-02-15', refillsRemaining: 3, status: 'ready', readyDate: '2026-03-20' },
  'lisinopril': { medication: 'Lisinopril 10mg', lastFilled: '2026-03-01', refillsRemaining: 2, status: 'ready', readyDate: '2026-03-28' },
  'atorvastatin': { medication: 'Atorvastatin 20mg', lastFilled: '2026-01-20', refillsRemaining: 0, status: 'needs_auth', readyDate: null },
  'default': { medication: 'Your prescription', lastFilled: '2026-02-20', refillsRemaining: 1, status: 'pending', readyDate: '2026-03-30' },
};

function getPrescriptionStatus(patientName, medication) {
  const key = medication ? medication.toLowerCase().split(' ')[0] : 'default';
  return PRESCRIPTION_DATA[key] || PRESCRIPTION_DATA['default'];
}

module.exports = {
  doctors,
  getDoctor,
  matchDoctors,
  getAvailableSlots,
  bookSlot,
  getSlotById,
  OFFICE_INFO,
  getPrescriptionStatus,
};
