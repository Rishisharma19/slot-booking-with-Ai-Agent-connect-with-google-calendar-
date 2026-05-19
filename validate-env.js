#!/usr/bin/env node
require('dotenv').config();

const requiredKeys = [
  // NOTE: This project currently uses Groq (aiAgent.js) + Google Calendar.
  // GEMINI_API_KEY is not required for runtime.
  'GOOGLE_CLIENT_ID', 
  'GOOGLE_CLIENT_SECRET',
  'GOOGLE_REDIRECT_URI',
  'GOOGLE_CALENDAR_ID'
];

const missing = requiredKeys.filter(key => !process.env[key] || process.env[key] === 'your_key_here');

if (missing.length > 0) {
  console.error('\n❌ MISSING API KEYS in backend/.env:');
  console.error(missing.join(', '));
  console.error('\n📝 Copy backend/.env.example → backend/.env');
  console.error('\n🔗 Get keys from:');
  console.error('   - Google AI Studio: https://aistudio.google.com/app/apikey');
  console.error('   - Google: https://console.cloud.google.com');
  console.error('\n👉 Edit backend/.env then rerun: npm run start:backend\n');
  process.exit(1);
}

console.log('✅ All API keys present! Starting server...\n');
