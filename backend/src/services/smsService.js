let twilioClient = null;

function getTwilioClient() {
  if (twilioClient) return twilioClient;

  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    const twilio = require('twilio');
    twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    console.log('[SMS] Twilio client configured');
  } else {
    twilioClient = {
      messages: {
        create: async (opts) => {
          console.log('\n[SMS - NOT SENT, configure Twilio in .env]');
          console.log('To:', opts.to);
          console.log('Body:', opts.body);
          return { sid: 'mock-sms-' + Date.now() };
        },
      },
    };
    console.log('[SMS] No Twilio configured — SMS will be logged to console');
  }

  return twilioClient;
}

function normalizePhone(phone) {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  return phone.startsWith('+') ? phone : `+${digits}`;
}

async function sendBookingConfirmation(bookingDetails) {
  const { bookingId, doctor, slot, patient } = bookingDetails;
  if (!patient.phone) return;

  const phone = normalizePhone(patient.phone);
  const patientFirst = patient.firstName || 'there';
  const dateShort = slot.displayDate
    ? slot.displayDate.replace(/,\s*\d{4}/, '') // Remove year for brevity
    : slot.date;

  const body = `Kyron Medical: Hi ${patientFirst}! Your appt with ${doctor.name} (${doctor.specialty}) is confirmed for ${dateShort} at ${slot.displayTime}. ID: ${bookingId}. Questions? Call (206) 555-0100. Reply STOP to opt out.`;

  try {
    const client = getTwilioClient();
    await client.messages.create({
      body,
      from: process.env.TWILIO_PHONE_NUMBER || '+12065550100',
      to: phone,
    });
    console.log(`[SMS] Confirmation sent to ${phone}`);
  } catch (err) {
    console.error('[SMS] Failed to send:', err.message);
  }
}

async function sendReminder(bookingDetails) {
  const { doctor, slot, patient } = bookingDetails;
  if (!patient.phone || !patient.smsOptIn) return;

  const phone = normalizePhone(patient.phone);
  const body = `Kyron Medical reminder: You have an appointment with ${doctor.name} tomorrow, ${slot.displayDate} at ${slot.displayTime}. Reply STOP to opt out.`;

  try {
    const client = getTwilioClient();
    await client.messages.create({
      body,
      from: process.env.TWILIO_PHONE_NUMBER || '+12065550100',
      to: phone,
    });
    console.log(`[SMS] Reminder sent to ${phone}`);
  } catch (err) {
    console.error('[SMS] Reminder failed:', err.message);
  }
}

module.exports = { sendBookingConfirmation, sendReminder, normalizePhone };
