const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const recordsRoutes = require('./routes/records');
const prescriptionsRoutes = require('./routes/prescriptions');
const labsRoutes = require('./routes/labs');
const vitalsRoutes = require('./routes/vitals');
const labRequestsRoutes = require('./routes/labRequests');
const labConsentRoutes = require('./routes/labConsent');
const labRatingsRoutes = require('./routes/labRatings');
// Lab module v2 — new structured routes
const labOrdersRoutes     = require('./routes/labOrders');
const labTestMasterRoutes = require('./routes/labTestMaster');
const labPackagesRoutes   = require('./routes/labPackages');
const labTraceRoutes      = require('./routes/labTrace');
const uploadDocRoutes     = require('./routes/uploadDoc');
const dicomAnalysisRoutes = require('./routes/dicomAnalysis');
const { initDatabase } = require('./config/database');
const { connectMongo } = require('./config/mongo');
const { initPubSub } = require('./config/pubsub');
const { errorHandler } = require('./middleware/errorHandler');
const { authMiddleware } = require('./middleware/auth');
const { fhirMiddleware, registerFhirDiagnostics } = require('../../shared/fhirClient');

const app = express();
const PORT = process.env.PORT || 3004;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(fhirMiddleware);
registerFhirDiagnostics(app);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'UP', service: 'medical-records-service' });
});

app.use('/api/records', authMiddleware, recordsRoutes);
app.use('/api/prescriptions', authMiddleware, prescriptionsRoutes);
app.use('/api/labs', authMiddleware, labsRoutes);
app.use('/api/vitals', authMiddleware, vitalsRoutes);
app.use('/api/lab-requests', authMiddleware, labRequestsRoutes);
app.use('/api/lab-consent', authMiddleware, labConsentRoutes);
app.use('/api/lab-ratings', authMiddleware, labRatingsRoutes);
// Lab module v2
app.use('/api/lab-orders',      authMiddleware, labOrdersRoutes);
app.use('/api/lab-test-master', authMiddleware, labTestMasterRoutes);
app.use('/api/lab-packages',    authMiddleware, labPackagesRoutes);
app.use('/api/lab-trace',       authMiddleware, labTraceRoutes);
app.use('/api/prescriptions/upload-doc', authMiddleware, uploadDocRoutes);
app.use('/api/dicom-analysis',           authMiddleware, dicomAnalysisRoutes);
app.use(errorHandler);

Promise.all([initDatabase(), connectMongo()])
  .then(async () => {
    // Initialize GCP Pub/Sub fan-out bus (non-fatal — degrades to in-process mode)
    await initPubSub();
    app.listen(PORT, () => {
      console.log(`Medical Records Service running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });

module.exports = app;
