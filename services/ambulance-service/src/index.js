const express = require('express');
const http    = require('http');
const { Server } = require('socket.io');
const cors   = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const staffRoutes     = require('./routes/staff');
const tripRoutes      = require('./routes/trips');
const locationRoutes  = require('./routes/locations');
const emergencyRoutes = require('./routes/emergency');
const { initDatabase } = require('./config/database');
const { registerSocketHandlers } = require('./socket/handlers');

const app        = express();
const httpServer = http.createServer(app);
const PORT       = process.env.PORT || 4000;

const io = new Server(httpServer, {
  cors: {
    origin: (process.env.ALLOWED_ORIGINS || '*').split(','),
    methods: ['GET', 'POST'],
  },
});

app.use(helmet());
app.use(cors({ origin: (process.env.ALLOWED_ORIGINS || '*').split(',') }));
app.use(express.json());

// Attach Socket.IO instance to every request so route handlers can emit events
app.use((req, _res, next) => { req.io = io; next(); });

app.get('/', (_req, res) => res.json({ service: 'Ambulance Service', version: '1.0.0', status: 'running' }));
app.get('/health', (_req, res) => res.json({ status: 'UP', service: 'ambulance-service' }));

app.use('/ambulance/api/v1/staff',     staffRoutes);
app.use('/ambulance/api/v1/trips',     tripRoutes);
app.use('/ambulance/api/v1/locations', locationRoutes);
app.use('/ambulance/api/v1/emergency', emergencyRoutes);

registerSocketHandlers(io);

initDatabase()
  .then(() => {
    httpServer.listen(PORT, () =>
      console.log(`Ambulance Service running on port ${PORT}`)
    );
  })
  .catch((err) => {
    console.error('[Ambulance] Failed to initialize DB:', err.message);
    process.exit(1);
  });

module.exports = app;
