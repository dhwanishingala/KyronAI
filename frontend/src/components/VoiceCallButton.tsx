import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { initiateVoiceCall, getCallStatus } from '../services/api'

interface VoiceCallButtonProps {
  sessionId: string | null
  patientPhone?: string | null
}

type CallState = 'idle' | 'initiating' | 'ringing' | 'connected' | 'error' | 'simulated'

export default function VoiceCallButton({ sessionId, patientPhone }: VoiceCallButtonProps) {
  const [callState, setCallState] = useState<CallState>('idle')
  const [showModal, setShowModal] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [phoneInput, setPhoneInput] = useState('')

  const handleCallClick = () => {
    setShowModal(true)
  }

  const handleInitiateCall = async () => {
    if (!sessionId) return
    const phone = patientPhone || phoneInput
    if (!phone) {
      setErrorMsg('Please enter your phone number')
      return
    }

    setCallState('initiating')
    setErrorMsg('')

    try {
      const result = await initiateVoiceCall(sessionId, phone)

      if (result.simulated) {
        setCallState('simulated')
        return
      }

      if (result.success) {
        setCallState('ringing')
        // Poll for status
        if (result.callId) {
          pollCallStatus(result.callId)
        }
      } else {
        setCallState('error')
        setErrorMsg(result.message || 'Failed to initiate call')
      }
    } catch (err) {
      setCallState('error')
      setErrorMsg(err instanceof Error ? err.message : 'Failed to initiate call')
    }
  }

  const pollCallStatus = async (callId: string) => {
    let attempts = 0

    const poll = async () => {
      if (attempts > 60) return // stop after ~3 minutes
      attempts++
      try {
        const status = await getCallStatus(callId)
        if (status.status === 'ended' || status.status === 'failed') {
          setCallState('idle')
          setShowModal(false)
          return // stop polling
        }
        if (status.status === 'in-progress') {
          setCallState('connected')
        }
        // keep polling regardless — need to catch the 'ended' transition
        setTimeout(poll, 3000)
      } catch {
        setTimeout(poll, 3000)
      }
    }
    setTimeout(poll, 3000)
  }

  const handleClose = () => {
    setShowModal(false)
    setCallState('idle')
    setErrorMsg('')
    setPhoneInput('')
  }

  const StateIcon = () => {
    if (callState === 'initiating') {
      return (
        <motion.div
          className="w-12 h-12 rounded-full border-2 border-kyron-cyan border-t-transparent"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        />
      )
    }
    if (callState === 'ringing' || callState === 'connected') {
      return (
        <div className="relative w-12 h-12 flex items-center justify-center">
          <div className="voice-ring" />
          <div className="voice-ring" />
          <div className="voice-ring" />
          <div className="w-12 h-12 rounded-full bg-kyron-cyan/20 border border-kyron-cyan flex items-center justify-center">
            <svg className="w-5 h-5 text-kyron-cyan" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
            </svg>
          </div>
        </div>
      )
    }
    if (callState === 'simulated') {
      return (
        <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500 flex items-center justify-center">
          <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
      )
    }
    return (
      <div className="w-12 h-12 rounded-full bg-red-500/20 border border-red-500 flex items-center justify-center">
        <svg className="w-5 h-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </div>
    )
  }

  const stateMessages: Record<CallState, { title: string; desc: string }> = {
    idle: { title: '', desc: '' },
    initiating: { title: 'Connecting...', desc: 'Setting up your call with Kyra' },
    ringing: { title: 'Calling you now', desc: `Calling ${patientPhone || phoneInput}` },
    connected: { title: 'Connected!', desc: 'Kyra is on the line with you' },
    error: { title: 'Call failed', desc: errorMsg },
    simulated: { title: 'Call simulated', desc: 'Configure VAPI_API_KEY for real calls. Context was prepared successfully.' },
  }

  return (
    <>
      {/* Floating call button */}
      <motion.button
        onClick={handleCallClick}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="relative flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-sm font-medium text-white transition-all"
        style={{
          background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.2), rgba(37, 99, 235, 0.15))',
          border: '1px solid rgba(6, 182, 212, 0.3)',
        }}
        title="Switch to voice call"
      >
        <div className="relative">
          <svg className="w-4 h-4 text-kyron-cyan" fill="currentColor" viewBox="0 0 24 24">
            <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
          </svg>
          {/* Pulse ring */}
          <motion.div
            className="absolute inset-0 rounded-full border border-kyron-cyan/40"
            animate={{ scale: [1, 1.8], opacity: [0.6, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
        </div>
        <span className="text-slate-300">Switch to Call</span>
      </motion.button>

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <>
            <motion.div
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleClose}
            />
            <motion.div
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="glass-strong rounded-3xl p-8 w-full max-w-sm">
                <div className="text-center">
                  {/* Title */}
                  <h2 className="text-white font-bold text-xl mb-1">
                    Continue by Phone
                  </h2>
                  <p className="text-slate-400 text-sm mb-6">
                    Kyra will call you and pick up exactly where you left off in chat.
                  </p>

                  {callState === 'idle' ? (
                    <>
                      {patientPhone ? (
                        <div className="glass rounded-xl px-4 py-3 mb-6 text-center">
                          <p className="text-slate-500 text-xs mb-1">Calling</p>
                          <p className="text-kyron-cyan-light font-semibold">{patientPhone}</p>
                        </div>
                      ) : (
                        <div className="mb-6">
                          <label className="block text-slate-400 text-sm mb-2 text-left">
                            Your phone number
                          </label>
                          <input
                            type="tel"
                            value={phoneInput}
                            onChange={e => setPhoneInput(e.target.value)}
                            placeholder="+1 (555) 000-0000"
                            className="w-full px-4 py-3 rounded-xl text-white placeholder-slate-600 outline-none text-sm"
                            style={{
                              background: 'rgba(255,255,255,0.05)',
                              border: '1px solid rgba(255,255,255,0.1)',
                            }}
                            onFocus={e => e.target.style.borderColor = 'rgba(6, 182, 212, 0.5)'}
                            onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                          />
                          {errorMsg && (
                            <p className="text-red-400 text-xs mt-1 text-left">{errorMsg}</p>
                          )}
                        </div>
                      )}

                      <div className="flex gap-3">
                        <button onClick={handleClose} className="btn-ghost flex-1 text-sm">
                          Cancel
                        </button>
                        <button onClick={handleInitiateCall} className="btn-primary flex-1 text-sm">
                          Call Me Now
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="text-center">
                      <div className="flex justify-center mb-4">
                        <StateIcon />
                      </div>
                      <p className="text-white font-semibold mb-1">
                        {stateMessages[callState].title}
                      </p>
                      <p className="text-slate-400 text-sm mb-6">
                        {stateMessages[callState].desc}
                      </p>
                      {(callState === 'error' || callState === 'simulated') && (
                        <button onClick={handleClose} className="btn-ghost text-sm">
                          Close
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
