import { useState, useCallback, useRef } from 'react';
import type { Message, ChatAction } from '../types';
import { startChatSession, sendMessage } from '../services/api';

// Inline uuid for simplicity (avoid extra dep)
function genId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sessionIdRef = useRef<string | null>(null);

  const addMessage = useCallback((msg: Omit<Message, 'id' | 'timestamp'>) => {
    const newMsg: Message = {
      ...msg,
      id: genId(),
      timestamp: new Date(),
    };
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

  const initialize = useCallback(async () => {
    if (isInitialized) return;
    setIsLoading(true);
    setError(null);

    // Add loading message
    addMessage({ role: 'assistant', content: '', isLoading: true });

    try {
      const { sessionId: sid, reply, action } = await startChatSession();
      sessionIdRef.current = sid;
      setSessionId(sid);
      updateLastAssistantMessage(reply, action);
      setIsInitialized(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to connect';
      setError(msg);
      updateLastAssistantMessage("I'm having trouble connecting right now. Please refresh the page to try again.");
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, addMessage, updateLastAssistantMessage]);

  const send = useCallback(async (userMessage: string) => {
    if (!userMessage.trim() || isLoading) return;

    const sid = sessionIdRef.current || sessionId;
    if (!sid) return;

    setError(null);

    // Add user message
    addMessage({ role: 'user', content: userMessage });

    // Add loading assistant message
    addMessage({ role: 'assistant', content: '', isLoading: true });

    setIsLoading(true);

    try {
      const response = await sendMessage(sid, userMessage);

      // Update session ID if expired
      if (response.sessionExpired) {
        sessionIdRef.current = response.sessionId;
        setSessionId(response.sessionId);
      }

      updateLastAssistantMessage(response.reply, response.action);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong';
      updateLastAssistantMessage("I'm sorry, I ran into an issue. Please try again.");
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [sessionId, isLoading, addMessage, updateLastAssistantMessage]);

  // Handle slot selection — send as if patient typed it
  const selectSlot = useCallback((slotDisplayDate: string, slotDisplayTime: string, slotId: string) => {
    send(`I'd like the ${slotDisplayTime} slot on ${slotDisplayDate}. Slot ID: ${slotId}`);
  }, [send]);

  return {
    messages,
    sessionId: sessionIdRef.current || sessionId,
    isLoading,
    isInitialized,
    error,
    initialize,
    send,
    selectSlot,
  };
}
