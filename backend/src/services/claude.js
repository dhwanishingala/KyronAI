const OpenAI = require('openai');
const { buildSystemPrompt } = require('../prompts/systemPrompt');
const {
  matchDoctors,
  getAvailableSlots,
  bookSlot,
  getSlotById,
  getDoctor,
  getPrescriptionStatus,
  saveAppointment,
  OFFICE_INFO,
} = require('../data/doctors');
const { updateSession, addMessage } = require('./sessionStore');
const { v4: uuidv4 } = require('uuid');

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// OpenAI function definitions (parameters uses JSON Schema, no input_schema wrapper)
const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'save_intake_field',
      description: 'Save a piece of patient intake information to the session. Call this immediately when you have confirmed a field value.',
      parameters: {
        type: 'object',
        properties: {
          field: {
            type: 'string',
            enum: ['firstName', 'lastName', 'dob', 'phone', 'email', 'reason', 'smsOptIn'],
            description: 'The intake field to save',
          },
          value: {
            type: 'string',
            description: 'The value to save. For smsOptIn use "true" or "false".',
          },
        },
        required: ['field', 'value'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'match_doctor',
      description: 'Match the patient to appropriate specialists based on their reason for visit. Call this after the patient describes why they are coming in.',
      parameters: {
        type: 'object',
        properties: {
          reason: {
            type: 'string',
            description: "The patient's reason for visit in their own words",
          },
        },
        required: ['reason'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_available_slots',
      description: 'Get available appointment slots for a specific doctor. Pass optional filters if the patient has expressed a day or time preference (e.g. "Tuesday", "morning").',
      parameters: {
        type: 'object',
        properties: {
          doctorId: {
            type: 'string',
            description: 'The doctor ID to get slots for',
          },
          preferredDay: {
            type: 'string',
            description: 'Day of week the patient prefers, e.g. "Monday", "Tuesday", "Wednesday". Omit if no day preference expressed.',
          },
          preferredTime: {
            type: 'string',
            enum: ['morning', 'afternoon'],
            description: 'Time of day preference. "morning" = before noon, "afternoon" = noon or later. Omit if no time preference expressed.',
          },
        },
        required: ['doctorId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'save_selected_slot',
      description: "Save the patient's selected appointment slot.",
      parameters: {
        type: 'object',
        properties: {
          doctorId: { type: 'string', description: 'The doctor ID' },
          slotId: { type: 'string', description: 'The slot ID the patient selected' },
        },
        required: ['doctorId', 'slotId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'confirm_booking',
      description: 'Confirm and finalize the appointment booking. Only call this when the patient has explicitly said yes to the confirmation.',
      parameters: {
        type: 'object',
        properties: {
          doctorId: { type: 'string' },
          slotId: { type: 'string' },
        },
        required: ['doctorId', 'slotId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'initiate_voice_call',
      description: 'Initiate an outbound phone call to the patient so they can continue the conversation by voice.',
      parameters: {
        type: 'object',
        properties: {
          phone: {
            type: 'string',
            description: 'Patient phone number (E.164 format preferred)',
          },
        },
        required: ['phone'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_prescription_status',
      description: 'Check prescription refill status for the current patient. Patient identity is resolved automatically from the session phone number.',
      parameters: {
        type: 'object',
        properties: {
          medication: { type: 'string', description: 'Medication name the patient is asking about (optional — omit to return their most recent prescription)' },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_office_info',
      description: 'Get office hours, address, or other practice information.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'What the patient is asking about (hours, address, parking, etc.)',
          },
        },
        required: ['query'],
      },
    },
  },
];

// Execute a tool and return the result string + optional frontend action
async function executeTool(toolName, toolInput, session) {
  let result = null;
  let action = null;
  let sessionUpdates = {};

  switch (toolName) {
    case 'save_intake_field': {
      const { field, value } = toolInput;
      const intakeUpdate = { ...session.intake };
      if (field === 'smsOptIn') {
        intakeUpdate.smsOptIn = value === 'true' || value === 'yes';
      } else {
        intakeUpdate[field] = value;
      }
      sessionUpdates.intake = intakeUpdate;
      result = `Saved ${field}: ${value}`;

      if (field === 'phone') {
        const { updateSession: us } = require('./sessionStore');
        us(session.id, { intake: intakeUpdate });
      }
      break;
    }

    case 'match_doctor': {
      const matches = matchDoctors(toolInput.reason);
      if (matches.length === 0) {
        result = JSON.stringify({ matched: false, message: 'No matching specialist found for this condition.' });
      } else {
        sessionUpdates.matchedDoctor = matches[0];
        sessionUpdates.doctorCandidates = matches;
        sessionUpdates.phase = 'DOCTOR_MATCH';
        result = JSON.stringify({ matched: true, topMatch: matches[0], alternatives: matches.slice(1) });
        action = { type: 'show_doctor_match', data: { doctor: matches[0], alternatives: matches.slice(1) } };
      }
      if (toolInput.reason) {
        sessionUpdates.intake = { ...session.intake, reason: toolInput.reason };
      }
      break;
    }

    case 'get_available_slots': {
      const filters = {};
      if (toolInput.preferredDay) filters.preferredDay = toolInput.preferredDay;
      if (toolInput.preferredTime) filters.preferredTime = toolInput.preferredTime;
      const slots = getAvailableSlots(toolInput.doctorId, 16, filters);
      const doctor = getDoctor(toolInput.doctorId);
      sessionUpdates.phase = 'SLOT_SELECTION';

      const hasFilters = filters.preferredDay || filters.preferredTime;

      if (slots.length === 0 && hasFilters) {
        // No slots matched — fetch unfiltered alternatives and surface what days ARE available
        const alternatives = getAvailableSlots(toolInput.doctorId, 16, {});
        const availableDays = [...new Set(alternatives.map(s => s.displayDate.split(',')[0]))]; // e.g. ["Monday", "Wednesday"]
        result = JSON.stringify({
          slots: [],
          count: 0,
          filtersApplied: [filters.preferredDay, filters.preferredTime].filter(Boolean).join(', '),
          noMatch: true,
          alternatives,
          alternativeDays: availableDays.slice(0, 4),
          suggestion: `No slots found matching the requested constraint. Offer the alternatives and ask which day works best.`,
        });
        action = { type: 'show_slots', data: { slots: alternatives, doctor, constraintMiss: true } };
      } else {
        result = JSON.stringify({
          slots,
          count: slots.length,
          filtersApplied: hasFilters ? [filters.preferredDay, filters.preferredTime].filter(Boolean).join(', ') : 'none',
        });
        action = { type: 'show_slots', data: { slots, doctor } };
      }
      break;
    }

    case 'save_selected_slot': {
      const slot = getSlotById(toolInput.doctorId, toolInput.slotId);
      if (slot) {
        sessionUpdates.selectedSlot = slot;
        sessionUpdates.phase = 'BOOKING_CONFIRM';
        result = JSON.stringify({ success: true, slot });
        action = {
          type: 'show_booking_confirm',
          data: { slot, doctor: getDoctor(toolInput.doctorId), intake: session.intake },
        };
      } else {
        result = JSON.stringify({ success: false, message: 'Slot not found or no longer available.' });
      }
      break;
    }

    case 'confirm_booking': {
      const slot = session.selectedSlot || getSlotById(toolInput.doctorId, toolInput.slotId);
      const doctor = getDoctor(toolInput.doctorId);

      if (!slot || !doctor) {
        result = JSON.stringify({ success: false, message: 'Could not find slot or doctor.' });
        break;
      }

      const booked = bookSlot(toolInput.doctorId, slot.id);
      if (!booked) {
        result = JSON.stringify({ success: false, message: 'Slot is no longer available.' });
        action = { type: 'slot_unavailable', data: {} };
        break;
      }

      const bookingId = 'KM-' + uuidv4().split('-')[0].toUpperCase();
      const bookingDetails = { bookingId, doctor, slot, patient: session.intake, bookedAt: new Date().toISOString() };

      sessionUpdates.bookingId = bookingId;
      sessionUpdates.bookingDetails = bookingDetails;
      sessionUpdates.phase = 'POST_BOOKING';

      // Persist to database
      saveAppointment({ ...bookingDetails, sessionId: session.id });

      const emailService = require('./emailService');
      const smsService = require('./smsService');
      emailService.sendBookingConfirmation(bookingDetails).catch(console.error);
      if (session.intake.smsOptIn) {
        smsService.sendBookingConfirmation(bookingDetails).catch(console.error);
      }

      result = JSON.stringify({ success: true, bookingId, bookingDetails });
      action = { type: 'show_booking_success', data: { bookingId, doctor, slot, patient: session.intake } };
      break;
    }

    case 'initiate_voice_call': {
      const phone = toolInput.phone || session.intake.phone;
      if (!phone) {
        result = JSON.stringify({ success: false, message: 'No phone number available.' });
        break;
      }
      const vapiService = require('./vapiService');
      const callResult = await vapiService.initiateCall(session, phone);
      if (callResult.success) {
        sessionUpdates.vapiCallId = callResult.callId;
        sessionUpdates.vapiCallStatus = 'initiating';
      }
      result = JSON.stringify(callResult);
      action = { type: 'voice_call_initiated', data: { ...callResult, phone } };
      break;
    }

    case 'get_prescription_status': {
      const phone = session.intake.phone || null;
      const status = getPrescriptionStatus(phone, toolInput.medication);
      result = JSON.stringify(status);
      action = { type: 'show_prescription_status', data: status };
      break;
    }

    case 'get_office_info': {
      result = JSON.stringify(OFFICE_INFO);
      break;
    }

    default:
      result = JSON.stringify({ error: 'Unknown tool' });
  }

  if (Object.keys(sessionUpdates).length > 0) {
    updateSession(session.id, sessionUpdates);
  }

  return { result, action };
}

async function chat(session, userMessage) {
  addMessage(session.id, 'user', userMessage);

  const { getSession } = require('./sessionStore');
  const currentSession = getSession(session.id);
  const systemPrompt = buildSystemPrompt(currentSession);

  let actions = [];
  let finalText = '';

  // Build OpenAI messages: system first, then history
  // Session messages are stored as plain OpenAI-format objects
  let currentMessages = [
    { role: 'system', content: systemPrompt },
    ...currentSession.messages,
  ];

  let iterations = 0;
  const MAX_ITERATIONS = 5;

  while (iterations < MAX_ITERATIONS) {
    iterations++;

    const response = await client.chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 1024,
      tools: TOOLS,
      tool_choice: 'auto',
      messages: currentMessages,
    });

    const choice = response.choices[0];
    const assistantMessage = choice.message;

    if (choice.finish_reason === 'stop' || !assistantMessage.tool_calls?.length) {
      finalText = assistantMessage.content || '';
      // Store assistant message (without system prefix — that's rebuilt each turn)
      addMessage(session.id, 'assistant', assistantMessage.content || '');
      currentMessages.push(assistantMessage);
      break;
    }

    // Process tool calls
    // OpenAI requires the assistant message with tool_calls added to history first
    currentMessages.push(assistantMessage);
    addMessage(session.id, 'assistant_with_tools', assistantMessage);

    for (const toolCall of assistantMessage.tool_calls) {
      let toolInput;
      try {
        toolInput = JSON.parse(toolCall.function.arguments);
      } catch {
        toolInput = {};
      }

      const sessionNow = getSession(session.id);
      const { result, action } = await executeTool(toolCall.function.name, toolInput, sessionNow);

      if (action) actions.push(action);

      // OpenAI tool result format: role 'tool' with tool_call_id
      const toolResultMessage = {
        role: 'tool',
        tool_call_id: toolCall.id,
        content: result,
      };
      currentMessages.push(toolResultMessage);
      addMessage(session.id, 'tool', toolResultMessage);
    }
  }

  return {
    reply: finalText,
    action: actions.length > 0 ? actions[actions.length - 1] : null,
    allActions: actions,
  };
}

async function getInitialGreeting(session) {
  const systemPrompt = buildSystemPrompt(session);

  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    max_tokens: 300,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: 'Hello' },
    ],
  });

  const text = response.choices[0].message.content || '';

  addMessage(session.id, 'user', 'Hello');
  addMessage(session.id, 'assistant', text);

  return text;
}

module.exports = { chat, getInitialGreeting };
