import React, { useState } from 'react'
import { motion } from 'framer-motion'
import type { Slot, Doctor } from '../types'

interface SlotPickerProps {
  slots: Slot[]
  doctor: Doctor
  onSelect: (slot: Slot) => void
}

function groupSlotsByDate(slots: Slot[]): Record<string, Slot[]> {
  return slots.reduce((acc, slot) => {
    const key = slot.date
    if (!acc[key]) acc[key] = []
    acc[key].push(slot)
    return acc
  }, {} as Record<string, Slot[]>)
}

export default function SlotPicker({ slots, doctor, onSelect }: SlotPickerProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const grouped = groupSlotsByDate(slots)
  const dates = Object.keys(grouped).slice(0, 6) // Show max 6 dates

  const handleSelect = (slot: Slot) => {
    setSelectedId(slot.id)
    setTimeout(() => onSelect(slot), 200)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="glass-card rounded-2xl p-4 w-full"
    >
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-sm font-bold"
          style={{ background: `linear-gradient(135deg, ${doctor.avatarColor}cc, ${doctor.avatarColor}44)` }}>
          {doctor.avatar}
        </div>
        <div>
          <p className="text-white font-medium text-sm">{doctor.name}</p>
          <p className="text-slate-400 text-xs">{doctor.specialty} · Select a time</p>
        </div>
      </div>

      {/* Date groups */}
      <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
        {dates.map((date, i) => {
          const dateSlots = grouped[date]
          const displayDate = dateSlots[0].displayDate

          return (
            <motion.div
              key={date}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.25 }}
            >
              <p className="text-slate-500 text-xs font-medium mb-2 uppercase tracking-wider">
                {displayDate}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {dateSlots.map(slot => (
                  <motion.button
                    key={slot.id}
                    onClick={() => handleSelect(slot)}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    className={`slot-btn ${selectedId === slot.id ? 'selected' : ''}`}
                  >
                    {slot.displayTime}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )
        })}
      </div>

      {slots.length === 0 && (
        <p className="text-slate-500 text-sm text-center py-4">
          No available slots. Please try a different doctor.
        </p>
      )}
    </motion.div>
  )
}
