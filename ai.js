const express = require('express');
const router = express.Router();
const aiAgent = require('../services/aiAgent');

// Check auth for AI tools
const requireAuth = (req, res, next) => {
  const calendarService = require('../services/googleCalendar');
  if (!calendarService.getTokens()) {
    return res.status(401).json({ error: 'Google Calendar authentication required for AI features' });
  }
  next();
};

// POST /api/ai/chat
router.post('/chat', requireAuth, async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Valid message string required' });
    }

    console.log('AI Chat request:', message);
    
    const result = await aiAgent.runAIAgent(message, history);
    
    console.log('AI Chat result:', result.message);
    
    res.json({
      success: true,
      message: result.message,
      history: result.updatedHistory
    });
  } catch (error) {
    console.error('AI chat error:', error);
    const errorMessage = error.message || 'AI service unavailable. Please try again.';
    res.status(500).json({ error: errorMessage });
  }
});

module.exports = router;
