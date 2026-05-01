const {format, parseISO} = require('/opt/healthcare/frontend/node_modules/date-fns');
const dates = [
  '2026-04-30 02:43:55.538',
  '2026-04-30 16:27:00',
  '2026-04-30T02:43:55.538',
  '2026-04-30T16:27:00.000Z',
];
for (const d of dates) {
  try {
    const parsed = parseISO(d);
    const result = format(parsed, 'yyyy-MM-dd HH:mm:ss');
    console.log(`OK: "${d}" => "${result}"`);
  } catch(e) {
    console.log(`FAIL: "${d}" => ${e.message}`);
  }
}
