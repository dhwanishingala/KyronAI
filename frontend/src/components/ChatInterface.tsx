import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useChat } from '../hooks/useChat'
import Message from './Message'
import VoiceCallButton from './VoiceCallButton'

const QUICK_REPLIES = [
  'Schedule an appointment',
  'Check prescription refill',
  'Office hours & location',
  'What doctors do you have?',
]

export default function ChatInterface() {
  const { messages, sessionId, isLoading, isInitialized, error, lastFailedMessage, initialize, send, retry, selectSlot } = useChat()
  const [inputValue, setInputValue] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const hasInitialized = useRef(false)

  // Initialize on mount
  useEffect(() => {
    if (!hasInitialized.current) {
      hasInitialized.current = true
      initialize()
    }
  }, [initialize])

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async () => {
    const text = inputValue.trim()
    if (!text || isLoading) return
    setInputValue('')
    inputRef.current?.focus()
    await send(text)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleQuickReply = (text: string) => {
    if (isLoading) return
    send(text)
  }

  // Extract patient phone from session messages for voice call
  const patientPhone = messages
    .filter(m => m.role === 'user')
    .map(m => {
      const phoneMatch = m.content.match(/(\+?1?\s?[-.(]?\d{3}[-.)?\s]?\d{3}[-.\s]?\d{4})/g)
      return phoneMatch?.[0] || null
    })
    .filter(Boolean)
    .pop() || null

  const showQuickReplies = messages.length <= 2 && !isLoading

  return (
    <div className="h-full flex flex-col glass rounded-3xl overflow-hidden">
      {/* Chat header */}
      <div className="flex-none px-5 py-4 border-b border-white/[0.06] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white"
              style={{ background: 'linear-gradient(135deg, #06b6d4, #2563eb)' }}>
              K
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-kyron-mid" />
          </div>
          <div>
            <p className="text-white font-semibold text-sm">Kyra</p>
            <p className="text-slate-500 text-xs">AI Medical Receptionist</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {sessionId && (
            <VoiceCallButton
              sessionId={sessionId}
              patientPhone={patientPhone}
            />
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {/* Error banner */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-red-300"
              style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)' }}
            >
              <svg className="w-3.5 h-3.5 flex-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span className="flex-1">{error}</span>
              {lastFailedMessage && (
                <button
                  onClick={retry}
                  className="ml-1 px-2 py-0.5 rounded-lg text-xs font-medium text-red-200 hover:text-white transition-colors"
                  style={{ background: 'rgba(239, 68, 68, 0.2)' }}
                >
                  Retry
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Message list */}
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <Message
              key={msg.id}
              message={msg}
              onSendMessage={send}
              onSelectSlot={selectSlot}
            />
          ))}
        </AnimatePresence>

        {/* Quick reply chips (shown at start) */}
        <AnimatePresence>
          {showQuickReplies && isInitialized && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ delay: 0.4 }}
              className="flex flex-wrap gap-2 mt-2"
            >
              {QUICK_REPLIES.map((reply, i) => (
                <motion.button
                  key={reply}
                  onClick={() => handleQuickReply(reply)}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 + i * 0.06 }}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="btn-ghost text-xs py-1.5"
                >
                  {reply}
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="flex-none px-4 py-4 border-t border-white/[0.06]">
        <div className="flex items-end gap-3">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your message..."
              rows={1}
              disabled={!isInitialized || isLoading}
              className="w-full px-4 py-3 rounded-2xl text-sm text-slate-200 placeholder-slate-600 resize-none outline-none transition-all duration-200 disabled:opacity-50"
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                minHeight: '48px',
                maxHeight: '120px',
                lineHeight: '1.5',
              }}
              onFocus={e => {
                e.target.style.borderColor = 'rgba(6, 182, 212, 0.4)'
                e.target.style.boxShadow = '0 0 0 3px rgba(6, 182, 212, 0.08)'
              }}
              onBlur={e => {
                e.target.style.borderColor = 'rgba(255, 255, 255, 0.08)'
                e.target.style.boxShadow = 'none'
              }}
              onInput={e => {
                const target = e.target as HTMLTextAreaElement
                target.style.height = 'auto'
                target.style.height = Math.min(target.scrollHeight, 120) + 'px'
              }}
            />
          </div>

          {/* Send button */}
          <motion.button
            onClick={handleSend}
            disabled={!inputValue.trim() || isLoading || !isInitialized}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex-none w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-200"
            style={{
              background: inputValue.trim() && !isLoading
                ? 'linear-gradient(135deg, #0066FF, #06b6d4)'
                : 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: inputValue.trim() && !isLoading ? '0 4px 20px rgba(6, 182, 212, 0.3)' : 'none',
            }}
          >
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </motion.button>
        </div>

        {/* Press Enter hint */}
        {inputValue && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-slate-600 text-xs mt-1.5 px-1"
          >
            Press Enter to send · Shift+Enter for new line
          </motion.p>
        )}
      </div>
    </div>
  )
}
