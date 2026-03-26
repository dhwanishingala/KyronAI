import React, { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import type { Doctor, Slot, PatientIntake } from '../types'

interface BookingSuccessProps {
  bookingId: string
  doctor: Doctor
  slot: Slot
  patient: PatientIntake
}

function Particle({ delay }: { delay: number }) {
  const x = (Math.random() - 0.5) * 200
  const y = (Math.random() - 0.5) * 200
  const colors = ['#06b6d4', '#2563eb', '#8b5cf6', '#67e8f9', '#a78bfa']
  const color = colors[Math.floor(Math.random() * colors.length)]

  return (
    <motion.div
      className="absolute w-1.5 h-1.5 rounded-full pointer-events-none"
      style={{ background: color, top: '50%', left: '50%' }}
      initial={{ opacity: 1, scale: 0, x: 0, y: 0 }}
      animate={{ opacity: 0, scale: 1, x, y }}
      transition={{ duration: 1.2, delay, ease: 'easeOut' }}
    />
  )
}

export default function BookingSuccess({ bookingId, doctor, slot, patient }: BookingSuccessProps) {
  const patientName = patient.firstName ? `${patient.firstName}!` : 'there!'

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="glass-card rounded-2xl p-5 w-full relative overflow-hidden success-glow"
    >
      {/* Particles */}
      <div className="absolute inset-0 pointer-events-none">
        {Array.from({ length: 20 }).map((_, i) => (
          <Particle key={i} delay={i * 0.04} />
        ))}
      </div>

      {/* Success icon */}
      <div className="flex justify-center mb-4">
        <motion.div
          className="relative w-16 h-16 rounded-full flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #06b6d4, #2563eb)' }}
          initial={{ scale: 0, rotate: -45 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <motion.path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M5 13l4 4L19 7"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 0.3, duration: 0.4 }}
            />
          </svg>
        </motion.div>
      </div>

      {/* Content */}
      <div className="text-center mb-4">
        <h3 className="text-white font-bold text-lg mb-1">Appointment Booked!</h3>
        <p className="text-slate-400 text-sm">Your appointment has been confirmed, {patientName}</p>
      </div>

      {/* Details */}
      <div className="space-y-2 mb-4">
        <div className="flex items-center justify-between py-2 border-b border-white/5">
          <span className="text-slate-500 text-sm">Booking ID</span>
          <span className="text-kyron-cyan-light font-mono font-semibold text-sm">{bookingId}</span>
        </div>
        <div className="flex items-center justify-between py-2 border-b border-white/5">
          <span className="text-slate-500 text-sm">Doctor</span>
          <span className="text-white text-sm font-medium">{doctor.name}</span>
        </div>
        <div className="flex items-center justify-between py-2 border-b border-white/5">
          <span className="text-slate-500 text-sm">Date</span>
          <span className="text-kyron-cyan-light text-sm font-medium">{slot.displayDate}</span>
        </div>
        <div className="flex items-center justify-between py-2">
          <span className="text-slate-500 text-sm">Time</span>
          <span className="text-kyron-cyan-light text-sm font-medium">{slot.displayTime}</span>
        </div>
      </div>

      {/* Notification status */}
      {patient.email && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="flex items-center gap-2 text-xs text-slate-400 bg-white/[0.03] rounded-lg px-3 py-2"
        >
          <svg className="w-3.5 h-3.5 text-emerald-400 flex-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          <span>Confirmation sent to <span className="text-slate-300">{patient.email}</span></span>
        </motion.div>
      )}
    </motion.div>
  )
}
