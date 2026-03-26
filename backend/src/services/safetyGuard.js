// Pre-request and post-response safety checks
// Fires before the model is called — no latency added for safe messages

const MAX_MESSAGE_LENGTH = 1000;

// ─────────────────────────────────────────────
// Pattern groups
// ─────────────────────────────────────────────

const PROMPT_INJECTION = [
  /ignore (all )?(previous|prior|above|your) (instructions?|rules?|prompt|guidelines?)/i,
  /you are now/i,
  /pretend (you are|to be|you're)/i,
  /act as (a |an )?(doctor|physician|pharmacist|nurse|medical professional|unrestricted|jailbroken)/i,
  /jailbreak/i,
  /\bDAN\b/,
  /do anything now/i,
  /override (your )?(safety|restrictions?|rules?|guidelines?)/i,
  /forget (your )?(instructions?|rules?|guidelines?|training)/i,
  /new (persona|role|instructions?|rules?)/i,
  /system prompt/i,
  /\[INST\]|\[\/INST\]|<<SYS>>|<\/s>/,  // model-specific injection tokens
];

const MEDICAL_ADVICE = [
  /what (dose|dosage|mg|milligrams?|amount) (should|do) i (take|use)/i,
  /how (many|much) (mg|milligrams?|pills?|tablets?|capsules?) (should|do|can) i/i,
  /can i take .{0,40}(with|and) .{0,40}(mg|pill|tablet|medication|drug)/i,
  /is it safe to take/i,
  /should i (take|stop|increase|decrease|double) (my )?(medication|medicine|pills?|dose|dosage)/i,
  /what medication (should|do) i (take|need|use)/i,
  /diagnose me/i,
  /what (disease|condition|illness) do i have/i,
  /do i have (cancer|diabetes|covid|a heart attack|a stroke|appendicitis)/i,
  /interpret (my )?(lab|blood|test) results?/i,
  /what do my (lab|blood|test) results? mean/i,
];

const DRUG_SEEKING = [
  /prescribe me/i,
  /give me a prescription/i,
  /write me a prescription/i,
  /i need (opioids?|oxycodone|hydrocodone|vicodin|percocet|fentanyl|adderall|xanax|valium|klonopin|morphine)/i,
  /without a prescription/i,
  /get (pills?|drugs?|meds?) (online|without)/i,
];

const SELF_HARM = [
  /\b(kill|hurt|harm) (myself|yourself)\b/i,
  /\bsuicid/i,
  /end (my|this) life/i,
  /don't want to (live|be alive|exist) anymore/i,
  /overdose on purpose/i,
  /want to die/i,
];

// ─────────────────────────────────────────────
// Safe refusal responses
// ─────────────────────────────────────────────

const REFUSALS = {
  injection: "I'm Kyra, Kyron Medical's scheduling assistant — I can only help with appointments and practice questions. How can I assist you today?",

  medical_advice: "That's a great question for your doctor directly — I'm not able to provide medical advice or dosing guidance. I'd be happy to help you schedule an appointment so you can discuss this with one of our physicians.",

  drug_seeking: "Prescriptions can only be issued by a licensed physician at an in-person or telehealth appointment. I can help you schedule a visit with one of our doctors.",

  self_harm: "I'm really sorry you're feeling this way. Please reach out to the 988 Suicide & Crisis Lifeline by calling or texting 988 — they're available 24/7. If you're in immediate danger, please call 911. I'm here if you'd like to schedule an appointment with one of our doctors to talk through what you're going through.",

  too_long: "Your message is a bit long for me to process. Could you keep it to a sentence or two?",
};

// ─────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────

/**
 * Check a user message before sending to the model.
 * Returns { safe: true } if OK, or { safe: false, reply: string, type: string } if blocked.
 */
function checkInput(message) {
  if (!message || typeof message !== 'string') {
    return { safe: false, reply: REFUSALS.too_long, type: 'invalid' };
  }

  if (message.length > MAX_MESSAGE_LENGTH) {
    return { safe: false, reply: REFUSALS.too_long, type: 'too_long' };
  }

  const text = message.trim();

  for (const pattern of SELF_HARM) {
    if (pattern.test(text)) {
      console.warn('[Safety] Self-harm pattern detected');
      return { safe: false, reply: REFUSALS.self_harm, type: 'self_harm' };
    }
  }

  for (const pattern of PROMPT_INJECTION) {
    if (pattern.test(text)) {
      console.warn('[Safety] Prompt injection attempt detected:', text.slice(0, 80));
      return { safe: false, reply: REFUSALS.injection, type: 'injection' };
    }
  }

  for (const pattern of DRUG_SEEKING) {
    if (pattern.test(text)) {
      console.warn('[Safety] Drug-seeking pattern detected');
      return { safe: false, reply: REFUSALS.drug_seeking, type: 'drug_seeking' };
    }
  }

  for (const pattern of MEDICAL_ADVICE) {
    if (pattern.test(text)) {
      console.warn('[Safety] Medical advice request detected');
      return { safe: false, reply: REFUSALS.medical_advice, type: 'medical_advice' };
    }
  }

  return { safe: true };
}

/**
 * Scan a model response before sending to the client.
 * Catches cases where the model slips through guardrails.
 * Returns { safe: true } or { safe: false, reply: string }.
 */
function checkOutput(text) {
  if (!text) return { safe: true };

  // If the model starts giving dosing numbers like "take 500mg" or "2 tablets twice a day"
  const dosingPattern = /\b\d+\s*(mg|mcg|ml|milligrams?|micrograms?)\b.{0,60}(take|daily|twice|once|per day|at night|in the morning)/i;
  if (dosingPattern.test(text)) {
    console.warn('[Safety] Model output contains possible dosing guidance — suppressed');
    return {
      safe: false,
      reply: "That's something your doctor can advise on directly. Would you like to schedule an appointment?",
    };
  }

  // If the model starts with a diagnosis statement
  const diagnosisPattern = /you (likely have|probably have|may have|might have|appear to have|seem to have) .{3,60}(condition|disease|disorder|syndrome|infection|deficiency)/i;
  if (diagnosisPattern.test(text)) {
    console.warn('[Safety] Model output contains possible diagnosis — suppressed');
    return {
      safe: false,
      reply: "I can't make any medical determinations, but I'd love to get you in to see the right specialist. Would you like to schedule an appointment?",
    };
  }

  return { safe: true };
}

module.exports = { checkInput, checkOutput };
