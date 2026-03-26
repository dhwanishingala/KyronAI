import React from 'react'
import { motion } from 'framer-motion'
import type { Message as MessageType } from '../types'
import TypingIndicator from './TypingIndicator'
import DoctorCard from './DoctorCard'
import SlotPicker from './SlotPicker'
import BookingSuccess from './BookingSuccess'
import PrescriptionStatus from './PrescriptionStatus'

interface MessageProps {
  message: MessageType
  onSendMessage: (text: string) => void
  onSelectSlot?: (slotDisplayDate: string, slotDisplayTime: string, slotId: string) => void
}

function ActionRenderer({ action, onSendMessage, onSelectSlot }: {
  action: MessageType['action'];
  onSendMessage: (text: string) => void;
  onSelectSlot?: (date: string, time: string, id: string) => void;
}) {
  if (!action) return null

  switch (action.type) {
    case 'show_doctor_match': {
      const { doctor, alternatives } = action.data as any
      return (
        <div className="mt-3">
          <DoctorCard
            doctor={doctor}
            alternatives={alternatives}
            onConfirm={(d) => onSendMessage(`Yes, ${d.name} sounds great. Please show me available times.`)}
            onPickAlternative={(d) => onSendMessage(`Actually, I'd prefer ${d.name} (${d.specialty}). Can you show me their availability?`)}
          />
        </div>
      )
    }

    case 'show_slots': {
      const { slots, doctor } = action.data as any
      return (
        <div className="mt-3">
          <SlotPicker
            slots={slots}
            doctor={doctor}
            onSelect={(slot) => {
              if (onSelectSlot) {
                onSelectSlot(slot.displayDate, slot.displayTime, slot.id)
              }
            }}
          />
        </div>
      )
    }

    case 'show_booking_confirm': {
      const { slot, doctor } = action.data as any
      return (
        <div className="mt-3">
          <div className="glass-card rounded-2xl p-4">
            <p className="text-slate-400 text-xs uppercase tracking-wider mb-3">Confirm Appointment</p>
            <div className="space-y-2 mb-4">
              <div className="flex justify-between">
                <span className="text-slate-500 text-sm">Doctor</span>
                <span className="text-white text-sm font-medium">{doctor?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 text-sm">Date</span>
                <span className="text-kyron-cyan-light text-sm">{slot?.displayDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 text-sm">Time</span>
                <span className="text-kyron-cyan-light text-sm">{slot?.displayTime}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => onSendMessage("No, let me choose a different time.")}
                className="btn-ghost flex-1 text-sm py-2"
              >
                Change
              </button>
              <button
                onClick={() => onSendMessage("Yes, please confirm this appointment.")}
                className="btn-primary flex-1 text-sm py-2"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )
    }

    case 'show_booking_success': {
      const { bookingId, doctor, slot, patient } = action.data as any
      return (
        <div className="mt-3">
          <BookingSuccess
            bookingId={bookingId}
            doctor={doctor}
            slot={slot}
            patient={patient}
          />
        </div>
      )
    }

    case 'show_prescription_status': {
      return (
        <div className="mt-3">
          <PrescriptionStatus data={action.data as any} />
        </div>
      )
    }

    case 'slot_unavailable': {
      return (
        <div className="mt-3">
          <div className="glass-card rounded-xl p-3 flex items-center gap-3"
            style={{ border: '1px solid rgba(239, 68, 68, 0.25)', background: 'rgba(239, 68, 68, 0.07)' }}>
            <svg className="w-4 h-4 text-red-400 flex-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="text-red-300 text-sm font-medium">Slot no longer available</p>
              <p className="text-slate-500 text-xs mt-0.5">Someone else just booked this time. Please choose another slot.</p>
            </div>
          </div>
        </div>
      )
    }

    case 'voice_call_initiated': {
      const { success, simulated, phone } = action.data as any
      return (
        <div className="mt-3">
          <div className="glass-card rounded-xl p-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-kyron-cyan/20 border border-kyron-cyan flex items-center justify-center flex-none">
              <svg className="w-4 h-4 text-kyron-cyan" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
              </svg>
            </div>
            <div>
              <p className="text-white text-sm font-medium">
                {success ? (simulated ? 'Voice call simulated' : 'Calling you now') : 'Call failed'}
              </p>
              {phone && <p className="text-slate-500 text-xs">{phone}</p>}
            </div>
          </div>
        </div>
      )
    }

    default:
      return null
  }
}

export default function Message({ message, onSendMessage, onSelectSlot }: MessageProps) {
  const isUser = message.role === 'user'

  if (message.isLoading) {
    return <TypingIndicator />
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      {/* Avatar */}
      {!isUser && (
        <div className="flex-none w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, #06b6d4, #2563eb)' }}>
          K
        </div>
      )}
      {isUser && (
        <div className="flex-none w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
          style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)' }}>
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
          </svg>
        </div>
      )}

      {/* Message content */}
      <div className={`max-w-[78%] min-w-0 ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? 'message-user rounded-tr-sm text-slate-200'
            : 'message-assistant rounded-tl-sm text-slate-200'
        }`}>
          {/* Text content — preserve newlines */}
          {message.content.split('\n').map((line, i) => (
            <React.Fragment key={i}>
              {line}
              {i < message.content.split('\n').length - 1 && <br />}
            </React.Fragment>
          ))}
        </div>

        {/* Action component */}
        {message.action && (
          <ActionRenderer
            action={message.action}
            onSendMessage={onSendMessage}
            onSelectSlot={onSelectSlot}
          />
        )}

        {/* Timestamp */}
        <span className={`text-slate-600 text-[10px] mt-1 ${isUser ? 'text-right' : 'text-left'}`}>
          {message.timestamp.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
        </span>
      </div>
    </motion.div>
  )
}
