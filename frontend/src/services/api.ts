import type { ChatAction } from '../types';

const API_BASE = '/api';

interface ChatStartResponse {
  sessionId: string;
  reply: string;
  action: ChatAction | null;
}

interface ChatMessageResponse {
  sessionId: string;
  reply: string;
  action: ChatAction | null;
  sessionExpired?: boolean;
}

export async function startChatSession(): Promise<ChatStartResponse> {
  const res = await fetch(`${API_BASE}/chat/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Server error ${res.status}`);
  }

  return res.json();
}

export async function sendMessage(
  sessionId: string,
  message: string
): Promise<ChatMessageResponse> {
  const res = await fetch(`${API_BASE}/chat/message`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, message }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Server error ${res.status}`);
  }

  return res.json();
}

export async function initiateVoiceCall(
  sessionId: string,
  phone?: string
): Promise<{ success: boolean; callId?: string; simulated?: boolean; message?: string }> {
  const res = await fetch(`${API_BASE}/voice/initiate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, phone }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Server error ${res.status}`);
  }

  return res.json();
}

export async function getCallStatus(callId: string): Promise<{ status: string; simulated?: boolean }> {
  const res = await fetch(`${API_BASE}/voice/status/${callId}`);
  if (!res.ok) throw new Error(`Server error ${res.status}`);
  return res.json();
}
