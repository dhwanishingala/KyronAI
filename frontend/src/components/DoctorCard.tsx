import React from 'react'
import { motion } from 'framer-motion'
import type { Doctor } from '../types'

interface DoctorCardProps {
  doctor: Doctor
  alternatives?: Doctor[]
  onConfirm: (doctor: Doctor) => void
  onPickAlternative?: (doctor: Doctor) => void
}

function DoctorAvatar({ doctor }: { doctor: Doctor }) {
  return (
    <div className="relative flex-none">
      <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-lg"
        style={{ background: `linear-gradient(135deg, ${doctor.avatarColor}cc, ${doctor.avatarColor}66)` }}>
        {doctor.avatar}
      </div>
      <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 border-2 border-kyron-deep" />
    </div>
  )
}

export default function DoctorCard({ doctor, alternatives, onConfirm, onPickAlternative }: DoctorCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="w-full"
    >
      <div className="glass-card rounded-2xl p-4 mb-3">
        {/* Doctor info */}
        <div className="flex items-start gap-4 mb-4">
          <DoctorAvatar doctor={doctor} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-white font-semibold text-base">{doctor.name}</h3>
              <span className="text-slate-400 text-sm">{doctor.title}</span>
            </div>
            <div className="badge mt-1 mb-2" style={{
              background: `${doctor.avatarColor}18`,
              borderColor: `${doctor.avatarColor}33`,
              color: doctor.avatarColor,
            }}>
              {doctor.specialty}
            </div>
            <p className="text-slate-400 text-sm leading-relaxed">{doctor.bio}</p>
          </div>
        </div>

        {/* Accept button */}
        <button
          onClick={() => onConfirm(doctor)}
          className="btn-primary w-full text-sm py-2.5"
        >
          Book with {doctor.name.split(' ')[1]}
        </button>
      </div>

      {/* Alternatives */}
      {alternatives && alternatives.length > 0 && onPickAlternative && (
        <div className="flex gap-2">
          <span className="text-slate-500 text-xs pt-2 flex-none">Other options:</span>
          <div className="flex gap-2 flex-wrap">
            {alternatives.map(alt => (
              <button
                key={alt.id}
                onClick={() => onPickAlternative(alt)}
                className="btn-ghost text-xs py-1.5 px-3"
              >
                {alt.name.split(' ').slice(1).join(' ')} — {alt.specialty}
              </button>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  )
}
