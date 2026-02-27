const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const appointmentRoutes = require('./routes/appointments');
const voiceIntakeRoutes = require('./routes/voiceIntake');
const { initDatabase } = require('./config/database');
const { errorHandler } = require('./middleware/errorHandler');
const { authMiddleware } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3003;

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', service: 'appointment-service' });
});

app.use('/api/appointments', authMiddleware, appointmentRoutes);
app.use('/api/voice-symptoms', authMiddleware, voiceIntakeRoutes);
app.use(errorHandler);

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Appointment Service running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });

module.exports = app;
