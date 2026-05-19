require("dotenv").config();
const Groq = require("groq-sdk");
const calendarService = require("./googleCalendar");

const getClient = () => {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY missing!");
  return new Groq({ apiKey: key });
};

const tools = [
  { type: "function", function: { name: "get_available_slots", description: "Get available slots for a date.", parameters: { type: "object", properties: { date: { type: "string", description: "YYYY-MM-DD" } }, required: ["date"] } } },
  { type: "function", function: { name: "book_appointment", description: "Book appointment on Google Calendar.", parameters: { type: "object", properties: { title: { type: "string" }, startTime: { type: "string" }, endTime: { type: "string" }, description: { type: "string" }, attendeeEmail: { type: "string" } }, required: ["title", "startTime", "endTime"] } } },
  { type: "function", function: { name: "get_upcoming_appointments", description: "Get upcoming appointments.", parameters: { type: "object", properties: { maxResults: { type: "number" } } } } },
  { type: "function", function: { name: "cancel_appointment", description: "Cancel appointment by ID.", parameters: { type: "object", properties: { eventId: { type: "string" } }, required: ["eventId"] } } }
];

const executeTool = async (name, args) => {
  switch (name) {
    case "get_available_slots":
      return { slots: await calendarService.getAvailableSlots(args.date) };
    case "book_appointment":
      const event = await calendarService.createAppointment(args);
      return { success: true, eventId: event.id, htmlLink: event.htmlLink, summary: event.summary };
    case "get_upcoming_appointments":
      const events = await calendarService.getUpcomingAppointments(args.maxResults || 5);
      return { appointments: events.map(e => ({ id: e.id, title: e.summary, start: e.start?.dateTime || e.start?.date, htmlLink: e.htmlLink })) };
    case "cancel_appointment":
      await calendarService.deleteAppointment(args.eventId);
      return { success: true, message: "Cancelled successfully." };
    default:
      return { error: "Unknown tool" };
  }
};

const runAIAgent = async (userMessage, conversationHistory = []) => {
  const client = getClient();
  const today = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", year: "numeric", month: "long", day: "numeric" });

  const messages = [
    { role: "system", content: `You are a friendly AI appointment booking assistant. Today is ${today} IST. You can check available slots, book appointments, show upcoming appointments, and cancel appointments. Be conversational and helpful. Always confirm before booking.` },
    ...conversationHistory.filter(m => typeof m.content === "string"),
    { role: "user", content: userMessage }
  ];

  let response = await client.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages,
    tools,
    tool_choice: "auto",
    max_tokens: 1024
  });

  let assistantMessage = response.choices[0].message;

  while (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
    messages.push(assistantMessage);
    for (const toolCall of assistantMessage.tool_calls) {
      try {
        const args = JSON.parse(toolCall.function.arguments);
        const result = await executeTool(toolCall.function.name, args);
        messages.push({ role: "tool", tool_call_id: toolCall.id, content: JSON.stringify(result) });
      } catch (err) {
        messages.push({ role: "tool", tool_call_id: toolCall.id, content: JSON.stringify({ error: err.message }) });
      }
    }
    response = await client.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages,
      tools,
      tool_choice: "auto",
      max_tokens: 1024
    });
    assistantMessage = response.choices[0].message;
  }

  return {
    message: assistantMessage.content || "Done!",
    updatedHistory: messages
  };
};

module.exports = { runAIAgent };
