const express = require('express');
const cors    = require('cors');
const helmet  = require('helmet');
require('dotenv').config();

const virtualCareRoutes = require('./routes/virtualCare');
const { initDatabase } = require('./config/database');

const app  = express();
const PORT = process.env.PORT || 3009;

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/', (_req, res) =>
  res.json({ service: 'Virtual Care Service', version: '1.0.0', status: 'running' })
);
app.get('/health', (_req, res) =>
  res.json({ status: 'UP', service: 'virtualcare-service' })
);

app.use('/api/virtual-care', virtualCareRoutes);

initDatabase()
  .then(() => {
    app.listen(PORT, () =>
      console.log(`Virtual Care Service running on port ${PORT}`)
    );
  })
  .catch((err) => {
    console.error('[VirtualCare] Failed to initialize DB:', err.message);
    process.exit(1);
  });

module.exports = app;
