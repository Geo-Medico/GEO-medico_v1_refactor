const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const appointmentRoutes = require('./routes/appointments');
const voiceIntakeRoutes = require('./routes/voiceIntake');
const { initDatabase } = require('./config/database');
const { errorHandler } = require('./middleware/errorHandler');
const { authMiddleware } = require('./middleware/auth');
const { fhirMiddleware, registerFhirDiagnostics } = require('../../shared/fhirClient');
const { startAutoNoShow } = require('./schedulers/autoNoShow');

const app = express();
const PORT = process.env.PORT || 3003;

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use((err, req, res, next) => {
  if (err?.type === 'request.aborted' || err?.code === 'ECONNABORTED') {
    return res.status(499).end();
  }
  next(err);
});
app.use(fhirMiddleware);
registerFhirDiagnostics(app);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', service: 'appointment-service' });
});

app.use('/api/appointments', authMiddleware, appointmentRoutes);
app.use('/api/voice-symptoms', authMiddleware, voiceIntakeRoutes);
app.use(errorHandler);

const { execSync } = require('child_process');

const killPortHolder = () => {
  try {
    const netstat = execSync('netstat -ano', { timeout: 4000 }).toString();
    const regex = new RegExp(`TCP\\s+[^\\s]+:${PORT}\\s+[^\\s]+\\s+LISTENING\\s+(\\d+)`, 'gi');
    let match;
    const pids = new Set();
    while ((match = regex.exec(netstat)) !== null) {
      if (match[1] !== '0') pids.add(match[1]);
    }
    for (const pid of pids) {
      try {
        execSync(`taskkill /F /PID ${pid}`, { timeout: 3000 });
        console.log(`Killed PID ${pid} on port ${PORT}`);
      } catch (_) {}
    }
  } catch (_) {}
};

const startServer = (retriesLeft = 5) => {
  const server = app.listen(PORT, () => {
    console.log(`Appointment Service running on port ${PORT}`);
  });
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && retriesLeft > 0) {
      console.warn(`Port ${PORT} in use — killing holder and retrying in 4s… (${retriesLeft} left)`);
      server.close();
      killPortHolder();
      setTimeout(() => startServer(retriesLeft - 1), 4000);
    } else {
      console.error('Server error:', err);
      process.exit(1);
    }
  });
};

initDatabase()
  .then(() => {
    startAutoNoShow();
    startServer();
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });

module.exports = app;
