import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      // Hero badge
      'hero.badge': 'For Ambulance Services & Dispatchers',
      // Hero heading
      'hero.heading1': 'Your Dispatch,',
      'hero.heading2': 'Fully Digital',
      'hero.desc': 'Manage emergency calls, assign nearest units, track every trip live and generate instant reports — all from a single intelligent ambulance command centre.',
      'hero.cta.dispatch': 'Start Dispatching',
      'hero.cta.learn': 'Learn More',
      // Stats
      'stat.response.value': '< 8 min',
      'stat.response.label': 'Average response time',
      'stat.gps.value': '100%',
      'stat.gps.label': 'GPS-tracked dispatches',
      'stat.support.value': '24/7',
      'stat.support.label': 'Live dispatch support',
      'stat.missed.value': 'Zero',
      'stat.missed.label': 'Missed emergency alerts',
      // Login form
      'login.title': 'AmbuLink Sign In',
      'login.subtitle': 'Emergency Dispatch System',
      'login.tab.admin': 'Admin / Dispatcher',
      'login.tab.driver': 'Ambulance Driver',
      'login.email': 'Email',
      'login.email.ph': 'you@example.com',
      'login.password': 'Password',
      'login.submit': 'Sign In',
      'login.submitting': 'Signing in…',
      'login.welcome': 'Welcome, {{name}}!',
      // Workflow section
      'workflow.title': 'How AmbuLink Works',
      'workflow.step1.title': 'Emergency Alert Received',
      'workflow.step1.desc': 'A patient SOS or hospital dispatch request arrives instantly on the dispatcher dashboard with location, severity and patient details.',
      'workflow.step2.title': 'Nearest Unit Assigned',
      'workflow.step2.desc': 'The system auto-suggests the closest available ambulance based on real-time GPS. Dispatcher confirms or re-assigns with a single click.',
      'workflow.step3.title': 'Driver Gets Mission Brief',
      'workflow.step3.desc': 'Driver receives turn-by-turn navigation, patient vitals if available, and hospital destination — all on the AmbuLink driver app.',
      'workflow.step4.title': 'Live Trip Tracking',
      'workflow.step4.desc': 'Every second of the journey is tracked. Family, hospital & dispatcher see live ETA updates. Any deviation triggers an automatic alert.',
      'workflow.step5.title': 'Handover & Trip Report',
      'workflow.step5.desc': 'On arrival, the driver logs handover. A full trip report — distance, time, crew, patient — is auto-generated for audit and billing.',
      // Dispatch day
      'day.title': 'A Day in the Dispatch Centre',
      'day.1.label': 'Shift briefing & unit checks',
      'day.1.desc': 'All units online, fuel & equipment verified',
      'day.2.label': 'First emergency dispatch',
      'day.2.desc': 'Unit A2 assigned — 6.2 km, ETA 7 min',
      'day.3.label': 'Hospital transfer request',
      'day.3.desc': 'ICU patient moved to cardiac facility',
      'day.4.label': 'Mid-shift status report',
      'day.4.desc': '4 trips completed, 2 units on standby',
      'day.5.label': 'Concurrent multi-dispatch',
      'day.5.desc': '3 simultaneous calls handled seamlessly',
      'day.6.label': 'End-of-shift analytics',
      'day.6.desc': 'Avg response 7.4 min — 100% on-time rate',
      // Capabilities
      'cap.title': 'Key Capabilities',
      'cap.dispatch': 'Real-time dispatch',
      'cap.gps': 'GPS fleet tracking',
      'cap.sos': 'Patient SOS alerts',
      'cap.reports': 'Trip reports & audit',
      'cap.nav': 'Turn-by-turn navigation',
      'cap.comms': 'Crew communications',
    },
  },
  or: {
    translation: {
      // Hero badge
      'hero.badge': 'ଆମ୍ବୁଲେନ୍ସ ସେବା ଓ ଡିସ୍ପ୍ୟାଚର ପାଇଁ',
      // Hero heading
      'hero.heading1': 'ଆପଣଙ୍କ ଡିସ୍ପ୍ୟାଚ,',
      'hero.heading2': 'ସମ୍ପୂର୍ଣ ଡିଜିଟାଲ',
      'hero.desc': 'ଜରୁରୀ କଲ ପରିଚାଳନା, ନିକଟ ଯୁନିଟ ନ୍ୟସ୍ତ, ପ୍ରତ୍ୟେକ ଟ୍ରିପ ଲାଇଭ ଟ୍ରାକ ଓ ତ୍ୱରିତ ରିପୋର୍ଟ — ଏକ ସ୍ମାର୍ଟ ଆମ୍ବୁଲେନ୍ସ କମାଣ୍ଡ ସେଣ୍ଟରରୁ।',
      'hero.cta.dispatch': 'ଡିସ୍ପ୍ୟାଚ ଆରମ୍ଭ କରନ୍ତୁ',
      'hero.cta.learn': 'ଅଧିକ ଜାଣନ୍ତୁ',
      // Stats
      'stat.response.value': '< ୮ ମିନିଟ',
      'stat.response.label': 'ହାରାହାରି ପ୍ରତିକ୍ରିୟା ସମୟ',
      'stat.gps.value': '୧୦୦%',
      'stat.gps.label': 'GPS-ଟ୍ରାକ ଡିସ୍ପ୍ୟାଚ',
      'stat.support.value': '୨୪/୭',
      'stat.support.label': 'ଲାଇଭ ଡିସ୍ପ୍ୟାଚ ସହାୟତା',
      'stat.missed.value': 'ଶୂନ',
      'stat.missed.label': 'ଜରୁରୀ ଆଲର୍ଟ ବଞ୍ଚିଲ ନାହିଁ',
      // Login form
      'login.title': 'AmbuLink ସାଇନ ଇନ',
      'login.subtitle': 'ଜରୁରୀ ଡିସ୍ପ୍ୟାଚ ସିଷ୍ଟମ',
      'login.tab.admin': 'ଆଡମିନ / ଡିସ୍ପ୍ୟାଚର',
      'login.tab.driver': 'ଆମ୍ବୁଲେନ୍ସ ଡ୍ରାଇଭର',
      'login.email': 'ଇମେଲ',
      'login.email.ph': 'you@example.com',
      'login.password': 'ପାସୱାର୍ଡ',
      'login.submit': 'ସାଇନ ଇନ',
      'login.submitting': 'ସାଇନ ଇନ ହେଉଛି…',
      'login.welcome': 'ସ୍ୱାଗତ, {{name}}!',
      // Workflow section
      'workflow.title': 'AmbuLink କିପରି କାମ କରେ',
      'workflow.step1.title': 'ଜରୁରୀ ଆଲର୍ଟ ପ୍ରାପ୍ତ',
      'workflow.step1.desc': 'ରୋଗୀ SOS ବା ହସ୍ପିଟାଲ ଡିସ୍ପ୍ୟାଚ ଅନୁରୋଧ ଅବସ୍ଥାନ, ତୀବ୍ରତା ଓ ରୋଗୀ ବିବରଣ ସହ ଡ୍ୟାଶବୋର୍ଡରେ ତୁରନ୍ତ ଆସେ।',
      'workflow.step2.title': 'ନିକଟ ଯୁନିଟ ନ୍ୟସ୍ତ',
      'workflow.step2.desc': 'ସିଷ୍ଟମ ରିଏଲ-ଟାଇମ GPS ଆଧାରରେ ନିକଟ ଆମ୍ବୁଲେନ୍ସ ସ୍ୱୟଂ ଚୟନ କରେ। ଡ୍ୟାଚର ଗୋଟିଏ କ୍ଲିକ୍‌ରେ ନିଶ୍ଚିତ ବା ପୁଣି ନ୍ୟସ୍ତ କରନ୍ତି।',
      'workflow.step3.title': 'ଡ୍ରାଇଭର ମିଶନ ବ୍ରିଫ ପାଆନ୍ତି',
      'workflow.step3.desc': 'ଡ୍ରାଇଭର ଟର୍ନ-ବାଇ-ଟର୍ନ ଦିଗ, ଉପଲବ୍ଧ ଥିଲେ ରୋଗୀ ଭାଇଟାଲ ଓ ହସ୍ପିଟାଲ ଗନ୍ତବ୍ୟ — AmbuLink ଆପ୍‌ରେ ପ୍ରାପ୍ତ କରନ୍ତି।',
      'workflow.step4.title': 'ଲାଇଭ ଟ୍ରିପ ଟ୍ରାକିଂ',
      'workflow.step4.desc': 'ଯାତ୍ରାର ପ୍ରତ୍ୟେକ ସେକେଣ୍ଡ ଟ୍ରାକ ହୁଏ। ପରିବାର, ହସ୍ପିଟାଲ ଓ ଡ୍ୟାଚର ଲାଇଭ ETA ଅଦ୍ୟତନ ଦେଖନ୍ତି। ଯେ କୌଣସି ବ୍ୟତ୍ୟୟ ଆଟୋ ଆଲର୍ଟ ଦେଇ।',
      'workflow.step5.title': 'ହ୍ୟାଣ୍ଡଓଭର ଓ ଟ୍ରିପ ରିପୋର୍ଟ',
      'workflow.step5.desc': 'ପହଞ୍ଚିବା ପରେ ଡ୍ରାଇଭର ହ୍ୟାଣ୍ଡଓଭର ଲଗ କରନ୍ତି। ଦୂରତ୍ୱ, ସମୟ, ଦଳ, ରୋଗୀ — ସଂପୂର୍ଣ ଟ୍ରିପ ରିପୋର୍ଟ ଅଡିଟ ଓ ବିଲ ପାଇଁ ଆଟୋ ତିଆରି।',
      // Dispatch day
      'day.title': 'ଡ୍ୟାଚ ସେଣ୍ଟରରେ ଏକ ଦିନ',
      'day.1.label': 'ଶିଫ୍ଟ ବ୍ରିଫିଂ ଓ ଯୁନିଟ ଯାଞ୍ଚ',
      'day.1.desc': 'ସମସ୍ତ ଯୁନିଟ ଅନଲାଇନ, ଇନ୍ଧନ ଓ ସଜ୍ଜା ଯାଞ୍ଚ ସଂପୂର୍ଣ',
      'day.2.label': 'ପ୍ରଥମ ଜରୁରୀ ଡିସ୍ପ୍ୟାଚ',
      'day.2.desc': 'ଯୁନିଟ A2 ନ୍ୟସ୍ତ — ୬.୨ km, ETA ୭ ମିନିଟ',
      'day.3.label': 'ହସ୍ପିଟାଲ ସ୍ଥାନାନ୍ତର ଅନୁରୋଧ',
      'day.3.desc': 'ICU ରୋଗୀ କାର୍ଡ ସ୍ୱାସ୍ଥ୍ୟ ସୁବିଧାକୁ ସ୍ଥାନାନ୍ତର',
      'day.4.label': 'ମଧ୍ୟ-ଶିଫ୍ଟ ସ୍ଥିତି ରିପୋର୍ଟ',
      'day.4.desc': '୪ ଟ୍ରିପ ସଂପୂର୍ଣ, ୨ ଯୁନିଟ ଷ୍ଟାଣ୍ଡବାଇ',
      'day.5.label': 'ଏକ ସାଥେ ଏକାଧିକ ଡିସ୍ପ୍ୟାଚ',
      'day.5.desc': '୩ ଏକ ସମୟ କଲ ଅନାୟାସ ପ୍ରବନ୍ଧ',
      'day.6.label': 'ଶିଫ୍ଟ ଶେଷ ବିଶ୍ଳେଷଣ',
      'day.6.desc': 'ହାରାହାରି ପ୍ରତିକ୍ରିୟା ୭.୪ ମିନିଟ — ୧୦୦% ସମୟ ଉପରେ',
      // Capabilities
      'cap.title': 'ମୁଖ୍ୟ ସୁବିଧାସମୂହ',
      'cap.dispatch': 'ରିଏଲ-ଟାଇମ ଡିସ୍ପ୍ୟାଚ',
      'cap.gps': 'GPS ଫ୍ଲୀଟ ଟ୍ରାକିଂ',
      'cap.sos': 'ରୋଗୀ SOS ଆଲର୍ଟ',
      'cap.reports': 'ଟ୍ରିପ ରିପୋର୍ଟ ଓ ଅଡିଟ',
      'cap.nav': 'ଟର୍ନ-ବାଇ-ଟର୍ନ ଦିଗ',
      'cap.comms': 'ଦଳ ଯୋଗାଯୋଗ',
    },
  },
};

const storedLang = typeof localStorage !== 'undefined' ? (localStorage.getItem('ambu_lang') || 'en') : 'en';

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: storedLang,
    fallbackLng: 'en',
    keySeparator: false,
    interpolation: { escapeValue: false },
  });

export default i18n;
