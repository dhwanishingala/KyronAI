const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_PORT === '465',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    console.log('[Email] SMTP transporter configured');
  } else {
    // Log to console as fallback
    transporter = {
      sendMail: async (opts) => {
        console.log('\n[Email - NOT SENT, configure SMTP in .env]');
        console.log('To:', opts.to);
        console.log('Subject:', opts.subject);
        console.log('---');
        return { messageId: 'mock-' + Date.now() };
      },
    };
    console.log('[Email] No SMTP configured — emails will be logged to console');
  }

  return transporter;
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

async function sendBookingConfirmation(bookingDetails) {
  const { bookingId, doctor, slot, patient } = bookingDetails;

  const patientName = `${patient.firstName || ''} ${patient.lastName || ''}`.trim() || 'Patient';
  const appointmentDate = slot.displayDate || formatDate(slot.date);
  const appointmentTime = slot.displayTime || slot.time;

  const htmlBody = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Appointment Confirmation</title>
</head>
<body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#0a1628;color:#e2e8f0;">
  <div style="max-width:600px;margin:0 auto;padding:40px 20px;">
    <!-- Header -->
    <div style="text-align:center;margin-bottom:32px;">
      <div style="display:inline-block;background:linear-gradient(135deg,#0066FF,#00D4FF);padding:12px 28px;border-radius:50px;">
        <span style="color:white;font-size:20px;font-weight:700;letter-spacing:0.5px;">KYRON MEDICAL</span>
      </div>
    </div>

    <!-- Main Card -->
    <div style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.10);border-radius:24px;padding:32px;margin-bottom:24px;">
      <h1 style="color:#67e8f9;font-size:24px;font-weight:700;margin:0 0 8px;">Appointment Confirmed ✓</h1>
      <p style="color:#94a3b8;margin:0 0 24px;">Hi ${patientName}, your appointment has been successfully scheduled.</p>

      <div style="background:rgba(6,182,212,0.08);border:1px solid rgba(6,182,212,0.2);border-radius:16px;padding:20px;">
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="padding:8px 0;color:#94a3b8;font-size:14px;">Booking ID</td>
            <td style="padding:8px 0;color:#f1f5f9;font-weight:600;text-align:right;">${bookingId}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#94a3b8;font-size:14px;border-top:1px solid rgba(255,255,255,0.06);">Doctor</td>
            <td style="padding:8px 0;color:#f1f5f9;font-weight:600;text-align:right;border-top:1px solid rgba(255,255,255,0.06);">${doctor.name}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#94a3b8;font-size:14px;">Specialty</td>
            <td style="padding:8px 0;color:#f1f5f9;text-align:right;">${doctor.specialty}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#94a3b8;font-size:14px;border-top:1px solid rgba(255,255,255,0.06);">Date</td>
            <td style="padding:8px 0;color:#67e8f9;font-weight:700;text-align:right;border-top:1px solid rgba(255,255,255,0.06);">${appointmentDate}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#94a3b8;font-size:14px;">Time</td>
            <td style="padding:8px 0;color:#67e8f9;font-weight:700;text-align:right;">${appointmentTime}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;color:#94a3b8;font-size:14px;border-top:1px solid rgba(255,255,255,0.06);">Location</td>
            <td style="padding:8px 0;color:#f1f5f9;text-align:right;border-top:1px solid rgba(255,255,255,0.06);">Kyron Medical Group</td>
          </tr>
        </table>
      </div>
    </div>

    <!-- Location Card -->
    <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:16px;padding:20px;margin-bottom:24px;">
      <h3 style="color:#e2e8f0;font-size:14px;font-weight:600;margin:0 0 12px;text-transform:uppercase;letter-spacing:0.5px;">📍 Location</h3>
      <p style="color:#94a3b8;margin:0 0 4px;">1200 Westlake Ave N, Suite 400</p>
      <p style="color:#94a3b8;margin:0 0 12px;">Seattle, WA 98109</p>
      <p style="color:#64748b;font-size:13px;margin:0;">Free covered parking in the building garage.</p>
    </div>

    <!-- Pre-visit note -->
    <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:16px;padding:20px;margin-bottom:24px;">
      <h3 style="color:#e2e8f0;font-size:14px;font-weight:600;margin:0 0 12px;text-transform:uppercase;letter-spacing:0.5px;">📋 Before Your Visit</h3>
      <ul style="color:#94a3b8;margin:0;padding-left:16px;line-height:1.8;">
        <li>Arrive 10-15 minutes early to complete any paperwork</li>
        <li>Bring a valid photo ID and insurance card</li>
        <li>Bring a list of current medications</li>
        <li>Bring any relevant medical records or test results</li>
      </ul>
    </div>

    <!-- Footer -->
    <div style="text-align:center;color:#475569;font-size:13px;">
      <p>Questions? Call us at <a href="tel:2065550100" style="color:#67e8f9;">(206) 555-0100</a></p>
      <p>Kyron Medical Group · 1200 Westlake Ave N Suite 400, Seattle WA 98109</p>
    </div>
  </div>
</body>
</html>`;

  const textBody = `
KYRON MEDICAL — APPOINTMENT CONFIRMED

Hi ${patientName},

Your appointment has been confirmed.

Booking ID: ${bookingId}
Doctor: ${doctor.name} (${doctor.specialty})
Date: ${appointmentDate}
Time: ${appointmentTime}
Location: 1200 Westlake Ave N, Suite 400, Seattle, WA 98109

BEFORE YOUR VISIT:
- Arrive 10-15 minutes early
- Bring valid photo ID and insurance card
- Bring a list of current medications

Questions? Call (206) 555-0100

Kyron Medical Group
  `;

  try {
    const transport = getTransporter();
    await transport.sendMail({
      from: `"${process.env.FROM_NAME || 'Kyron Medical'}" <${process.env.FROM_EMAIL || 'appointments@kyronmedical.com'}>`,
      to: patient.email,
      subject: `Appointment Confirmed — ${appointmentDate} at ${appointmentTime}`,
      text: textBody,
      html: htmlBody,
    });
    console.log(`[Email] Confirmation sent to ${patient.email}`);
  } catch (err) {
    console.error('[Email] Failed to send:', err.message);
  }
}

module.exports = { sendBookingConfirmation };
