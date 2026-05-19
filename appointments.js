const express = require('express');
const router = express.Router();
const calendarService = require('../services/googleCalendar');

// Middleware to check auth
const requireAuth = (req, res, next) => {
  if (!calendarService.getTokens()) {
    return res.status(401).json({ error: 'Google Calendar authentication required' });
  }
  next();
};

// GET /api/appointments/slots?date=2024-12-25
router.get('/slots', requireAuth, async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) {
      return res.status(400).json({ error: 'Date parameter (YYYY-MM-DD) is required' });
    }
    const slots = await calendarService.getAvailableSlots(date);
    res.json({ success: true, slots });
  } catch (error) {
    console.error('Get slots error:', error);
    res.status(500).json({ error: 'Failed to fetch available slots' });
  }
});

// GET /api/appointments/upcoming?maxResults=5
router.get('/upcoming', requireAuth, async (req, res) => {
  try {
    const maxResults = parseInt(req.query.maxResults) || 5;
    const events = await calendarService.getUpcomingAppointments(maxResults);
    res.json({ 
      success: true, 
      count: events.length,
      appointments: events.map(e => ({
        id: e.id,
        title: e.summary,
        start: e.start.dateTime || e.start.date,
        end: e.end.dateTime || e.end.date,
        description: e.description || '',
        htmlLink: e.htmlLink
      }))
    });
  } catch (error) {
    console.error('Get upcoming error:', error);
    res.status(500).json({ error: 'Failed to fetch appointments' });
  }
});

// POST /api/appointments/book
router.post('/book', requireAuth, async (req, res) => {
  try {
    const { title, startTime, endTime, description, attendeeEmail } = req.body;
    if (!title || !startTime || !endTime) {
      return res.status(400).json({ error: 'title, startTime, endTime required' });
    }
    const event = await calendarService.createAppointment({
      title, startTime, endTime, description, attendeeEmail
    });
    res.json({ success: true, event });
  } catch (error) {
    console.error('Book appointment error:', error);
    res.status(500).json({ error: 'Failed to book appointment' });
  }
});

// DELETE /api/appointments/:id
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    await calendarService.deleteAppointment(id);
    res.json({ success: true, message: `Appointment ${id} cancelled` });
  } catch (error) {
    console.error('Cancel appointment error:', error);
    res.status(500).json({ error: 'Failed to cancel appointment' });
  }
});

module.exports = router;
