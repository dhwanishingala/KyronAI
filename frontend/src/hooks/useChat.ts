import { useState, useCallback, useRef } from 'react';
import type { Message, ChatAction } from '../types';
import { startChatSession, sendMessage, restoreSession } from '../services/api';

const SESSION_STORAGE_KEY = 'kyron_session_id';

function genId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function classifyError(err: unknown): string {
  if (isOffline()) return 'You appear to be offline. Please check your connection and try again.';
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
    return 'Unable to reach the server. Please check your connection.';
  }
  if (msg.includes('500')) return 'The server encountered an error. Please try again.';
  if (msg.includes('429')) return 'Too many requests — please wait a moment before trying again.';
  return msg || 'Something went wrong. Please try again.';
}

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedMessage, setLastFailedMessage] = useState<string | null>(null);
  const sessionIdRef = useRef<string | null>(null);

  const addMessage = useCallback((msg: Omit<Message, 'id' | 'timestamp'>) => {
    const newMsg: Message = { ...msg, id: genId(), timestamp: new Date() };
    setMessages(prev => [...prev, newMsg]);
    return newMsg.id;
  }, []);

  const updateLastAssistantMessage = useCallback((content: string, action?: ChatAction | null) => {
    setMessages(prev => {
      const last = [...prev];
      for (let i = last.length - 1; i >= 0; i--) {
        if (last[i].role === 'assistant' && last[i].isLoading) {
          last[i] = { ...last[i], content, isLoading: false, action };
          return last;
        }
      }
      return last;
    });
  }, []);

  const removeLastLoadingMessage = useCallback(() => {
    setMessages(prev => {
      const last = [...prev];
      for (let i = last.length - 1; i >= 0; i--) {
        if (last[i].role === 'assistant' && last[i].isLoading) {
          return last.filter((_, idx) => idx !== i);
        }
      }
      return last;
    });
  }, []);

  const saveSessionId = useCallback((sid: string) => {
    sessionIdRef.current = sid;
    setSessionId(sid);
    try { localStorage.setItem(SESSION_STORAGE_KEY, sid); } catch { /* storage unavailable */ }
  }, []);

  const clearStoredSession = useCallback(() => {
    try { localStorage.removeItem(SESSION_STORAGE_KEY); } catch { /* ignore */ }
  }, []);

  const initialize = useCallback(async () => {
    if (isInitialized) return;
    setIsLoading(true);
    setError(null);

    // Attempt to restore an existing session from localStorage
    let restored = false;
    try {
      const savedId = localStorage.getItem(SESSION_STORAGE_KEY);
      if (savedId) {
        const session = await restoreSession(savedId);
        if (session && session.history.length > 0) {
          const restoredMessages: Message[] = session.history.map(m => ({
            id: genId(),
            role: m.role as 'user' | 'assistant',
            content: m.content,
            timestamp: new Date(),
            isLoading: false,
          }));
          setMessages(restoredMessages);
          sessionIdRef.current = savedId;
          setSessionId(savedId);
          setIsInitialized(true);
          restored = true;
        } else {
          // Session expired on server — clear it
          clearStoredSession();
        }
      }
    } catch {
      clearStoredSession();
    }

    if (!restored) {
      addMessage({ role: 'assistant', content: '', isLoading: true });
      try {
        const { sessionId: sid, reply, action } = await startChatSession();
        saveSessionId(sid);
        updateLastAssistantMessage(reply, action);
        setIsInitialized(true);
      } catch (err) {
        updateLastAssistantMessage("I'm having trouble connecting right now. Please refresh the page to try again.");
        setError(classifyError(err));
      }
    }

    setIsLoading(false);
  }, [isInitialized, addMessage, updateLastAssistantMessage, removeLastLoadingMessage, saveSessionId, clearStoredSession]);

  const send = useCallback(async (userMessage: string) => {
    if (!userMessage.trim() || isLoading) return;

    const sid = sessionIdRef.current || sessionId;
    if (!sid) return;

    setError(null);
    setLastFailedMessage(null);

    addMessage({ role: 'user', content: userMessage });
    addMessage({ role: 'assistant', content: '', isLoading: true });
    setIsLoading(true);

    try {
      const response = await sendMessage(sid, userMessage);

      if (response.sessionExpired) {
        saveSessionId(response.sessionId);
      }

      updateLastAssistantMessage(response.reply, response.action);
    } catch (err) {
      const errorMsg = classifyError(err);
      // Remove the loading bubble and show error inline + set retry state
      removeLastLoadingMessage();
      setLastFailedMessage(userMessage);
      setError(errorMsg);
    } finally {
      setIsLoading(false);
    }
  }, [sessionId, isLoading, addMessage, updateLastAssistantMessage, removeLastLoadingMessage, saveSessionId]);

  const retry = useCallback(() => {
    if (lastFailedMessage) {
      // Remove the last user message that failed so it doesn't duplicate
      setMessages(prev => {
        const idx = [...prev].reverse().findIndex(m => m.role === 'user' && m.content === lastFailedMessage);
        if (idx === -1) return prev;
        const realIdx = prev.length - 1 - idx;
        return prev.filter((_, i) => i !== realIdx);
      });
      const msg = lastFailedMessage;
      setLastFailedMessage(null);
      send(msg);
    }
  }, [lastFailedMessage, send]);

  const selectSlot = useCallback((slotDisplayDate: string, slotDisplayTime: string, slotId: string) => {
    send(`I'd like the ${slotDisplayTime} slot on ${slotDisplayDate}. Slot ID: ${slotId}`);
  }, [send]);

  return {
    messages,
    sessionId: sessionIdRef.current || sessionId,
    isLoading,
    isInitialized,
    error,
    lastFailedMessage,
    initialize,
    send,
    retry,
    selectSlot,
  };
}
