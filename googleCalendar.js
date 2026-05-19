const { google } = require("googleapis");

// ── OAuth2 Client ──────────────────────────────────────────
const createOAuth2Client = () => {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
};

// In-memory token store (use Redis/DB in production)
let storedTokens = null;

const getAuthenticatedClient = () => {
  const client = createOAuth2Client();
  if (storedTokens) {
    client.setCredentials(storedTokens);
  }
  return client;
};

const setTokens = (tokens) => {
  storedTokens = tokens;
};

const getTokens = () => storedTokens;

// ── Calendar Operations ────────────────────────────────────

/**
 * List available time slots for a given date
 */
const getAvailableSlots = async (date) => {
  const auth = getAuthenticatedClient();
  const calendar = google.calendar({ version: "v3", auth });
  const calendarId = process.env.GOOGLE_CALENDAR_ID;

  const startOfDay = new Date(date);
  startOfDay.setHours(9, 0, 0, 0); // Business hours start: 9 AM

  const endOfDay = new Date(date);
  endOfDay.setHours(18, 0, 0, 0); // Business hours end: 6 PM

  // Get busy slots
  const freeBusyResponse = await calendar.freebusy.query({
    requestBody: {
      timeMin: startOfDay.toISOString(),
      timeMax: endOfDay.toISOString(),
      items: [{ id: calendarId }],
    },
  });

  const busySlots = freeBusyResponse.data.calendars[calendarId]?.busy || [];

  // Generate 1-hour slots
  const allSlots = [];
  for (let hour = 9; hour < 18; hour++) {
    const slotStart = new Date(date);
    slotStart.setHours(hour, 0, 0, 0);
    const slotEnd = new Date(date);
    slotEnd.setHours(hour + 1, 0, 0, 0);

    const isBusy = busySlots.some((busy) => {
      const busyStart = new Date(busy.start);
      const busyEnd = new Date(busy.end);
      return slotStart < busyEnd && slotEnd > busyStart;
    });

    allSlots.push({
      start: slotStart.toISOString(),
      end: slotEnd.toISOString(),
      label: `${hour}:00 - ${hour + 1}:00`,
      available: !isBusy,
    });
  }

  return allSlots;
};

/**
 * Create a new appointment on Google Calendar
 */
const createAppointment = async ({ title, description, startTime, endTime, attendeeEmail }) => {
  const auth = getAuthenticatedClient();
  const calendar = google.calendar({ version: "v3", auth });

  const event = {
    summary: title,
    description: description || "Appointment booked via AI Assistant",
    start: { dateTime: startTime, timeZone: "Asia/Kolkata" },
    end: { dateTime: endTime, timeZone: "Asia/Kolkata" },
    attendees: attendeeEmail ? [{ email: attendeeEmail }] : [],
    reminders: {
      useDefault: false,
      overrides: [
        { method: "email", minutes: 24 * 60 },
        { method: "popup", minutes: 30 },
      ],
    },
  };

  const response = await calendar.events.insert({
    calendarId: process.env.GOOGLE_CALENDAR_ID,
    requestBody: event,
    sendUpdates: attendeeEmail ? "all" : "none",
  });

  return response.data;
};

/**
 * Get upcoming appointments
 */
const getUpcomingAppointments = async (maxResults = 10) => {
  const auth = getAuthenticatedClient();
  const calendar = google.calendar({ version: "v3", auth });

  const response = await calendar.events.list({
    calendarId: process.env.GOOGLE_CALENDAR_ID,
    timeMin: new Date().toISOString(),
    maxResults,
    singleEvents: true,
    orderBy: "startTime",
  });

  return response.data.items || [];
};

/**
 * Delete an appointment
 */
const deleteAppointment = async (eventId) => {
  const auth = getAuthenticatedClient();
  const calendar = google.calendar({ version: "v3", auth });

  await calendar.events.delete({
    calendarId: process.env.GOOGLE_CALENDAR_ID,
    eventId,
  });

  return { success: true, eventId };
};

module.exports = {
  createOAuth2Client,
  setTokens,
  getTokens,
  getAvailableSlots,
  createAppointment,
  getUpcomingAppointments,
  deleteAppointment,
};
