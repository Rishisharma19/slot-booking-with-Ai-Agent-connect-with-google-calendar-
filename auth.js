const express = require('express');
const router = express.Router();
const calendarService = require('../services/googleCalendar');
const { google } = require('googleapis');

// Reuse the same OAuth2 client factory
const oauth2Client = calendarService.createOAuth2Client();

router.get('/google', (req, res) => {
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: [
      'https://www.googleapis.com/auth/calendar'
    ],
    state: 'bookai_state' // Simple CSRF protection
  });
  res.redirect(authUrl);
});

router.get('/google/callback', async (req, res) => {
  const { code, state } = req.query;
  
  if (state !== 'bookai_state') {
    return res.status(400).json({ error: 'Invalid state parameter' });
  }

  try {
    const { tokens } = await oauth2Client.getToken(code);
    calendarService.setTokens(tokens);
    console.log('✅ Google Calendar authorized');
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}?auth=success`);
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}?auth=error&message=${encodeURIComponent(error.message)}`);
  }
});

router.get('/status', (req, res) => {
  const tokens = calendarService.getTokens();
  res.json({ 
    authenticated: !!tokens,
    hasTokens: !!tokens 
  });
});

router.post('/logout', (req, res) => {
  calendarService.setTokens(null);
  console.log('🔓 Google auth cleared');
  res.json({ success: true, message: 'Logged out successfully' });
});

module.exports = router;
