// Initialize all service databases
require('dotenv').config();

const services = [
  'user-service',
  'provider-service',
  'appointment-service',
  'medical-records-service',
  'consent-service',
  'billing-service',
  'analytics-service'
];

async function initializeAllDatabases() {
  console.log('Initializing all service databases...\n');
  
  for (const service of services) {
    try {
      console.log(`Initializing ${service}...`);
      const { initDatabase } = require(`./services/${service}/src/config/database`);
      await initDatabase();
      console.log(`✓ ${service} initialized\n`);
    } catch (error) {
      console.error(`✗ ${service} failed:`, error.message);
      console.error(error.stack);
    }
  }
  
  console.log('\n✓ All databases initialized!');
  process.exit(0);
}

initializeAllDatabases();
