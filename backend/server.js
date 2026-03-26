require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const chatRoutes = require('./src/routes/chat');
const voiceRoutes = require('./src/routes/voice');

const app = express();
const PORT = process.env.PORT || 3001;

// CORS
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:4173',
  'http://localhost:3000',
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.some(o => origin.startsWith(o))) {
      callback(null, true);
    } else {
      callback(new Error(`CORS: Origin ${origin} not allowed`));
    }
  },
  credentials: true,
}));

app.use(express.json({ limit: '2mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    openai: !!process.env.OPENAI_API_KEY,
    vapi: !!process.env.VAPI_API_KEY,
    twilio: !!process.env.TWILIO_ACCOUNT_SID,
    smtp: !!process.env.SMTP_HOST,
  });
});

// API Routes
app.use('/api/chat', chatRoutes);
app.use('/api/voice', voiceRoutes);

// Serve frontend static files in production
if (process.env.NODE_ENV === 'production') {
  const frontendDist = path.join(__dirname, '../frontend/dist');
  app.use(express.static(frontendDist));
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

// Global error handler
app.use((err, req, res, next) => {
  console.error('[Server Error]', err.message);
  res.status(500).json({
    error: 'Internal server error',
    details: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

app.listen(PORT, () => {
  console.log(`\n🏥 Kyron Medical Backend running on http://localhost:${PORT}`);
  console.log(`   OpenAI API:    ${process.env.OPENAI_API_KEY ? '✅' : '❌ Not configured'}`);
  console.log(`   Vapi Voice:    ${process.env.VAPI_API_KEY ? '✅' : '⚠️  Not configured (voice calls simulated)'}`);
  console.log(`   Twilio SMS:    ${process.env.TWILIO_ACCOUNT_SID ? '✅' : '⚠️  Not configured (SMS logged to console)'}`);
  console.log(`   SMTP Email:    ${process.env.SMTP_HOST ? '✅' : '⚠️  Not configured (emails logged to console)'}`);
  console.log('');
});

module.exports = app;
