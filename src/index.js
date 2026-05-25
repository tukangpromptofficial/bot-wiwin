import 'dotenv/config';
import { startBot } from './wa.js';

console.log('🌶️  Bot Wiwin — Kedai Seblak Teh Wiwin');
console.log('   Powered by OpenClaw\n');

if (!process.env.GLM_API_KEY) {
  console.error('❌ GLM_API_KEY not set. Copy .env.example to .env and fill in.');
  process.exit(1);
}
if (!process.env.TEH_WIWIN_NUMBER) {
  console.error('❌ TEH_WIWIN_NUMBER not set. Copy .env.example to .env and fill in.');
  process.exit(1);
}

startBot().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
