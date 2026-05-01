const express = require('express');
const cors    = require('cors');
const helmet  = require('helmet');
require('dotenv').config();

const carePlansRoutes = require('./routes/carePlans');
const { initDatabase } = require('./config/database');

const app  = express();
const PORT = process.env.PORT || 3008;

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/', (_req, res) =>
  res.json({ service: 'Care Plan Service', version: '1.0.0', status: 'running' })
);
app.get('/health', (_req, res) =>
  res.json({ status: 'UP', service: 'careplan-service' })
);

app.use('/api/care-plans', carePlansRoutes);

initDatabase()
  .then(() => {
    app.listen(PORT, () =>
      console.log(`Care Plan Service running on port ${PORT}`)
    );
  })
  .catch((err) => {
    console.error('[CarePlan] Failed to initialize DB:', err.message);
    process.exit(1);
  });

module.exports = app;
