import { motion } from 'framer-motion'
import type { PrescriptionStatus as PrescriptionStatusType } from '../types'

interface PrescriptionStatusProps {
  data: PrescriptionStatusType
}

const statusConfig = {
  ready:      { label: 'Ready for Pickup',       color: '#10b981', bg: 'rgba(16, 185, 129, 0.1)', border: 'rgba(16, 185, 129, 0.2)' },
  pending:    { label: 'Processing',             color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)', border: 'rgba(245, 158, 11, 0.2)' },
  needs_auth: { label: 'Authorization Required', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.1)',  border: 'rgba(239, 68, 68, 0.2)' },
  not_found:  { label: 'Not Found',              color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.1)', border: 'rgba(148, 163, 184, 0.2)' },
}

export default function PrescriptionStatus({ data }: PrescriptionStatusProps) {
  const config = statusConfig[data.status as keyof typeof statusConfig]

  if (data.status === 'not_found') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="glass-card rounded-2xl p-4 w-full"
      >
        <div className="flex items-center gap-2 mb-3">
          <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
          </svg>
          <span className="text-white font-semibold text-sm">Prescription Status</span>
        </div>
        <p className="text-slate-400 text-sm">
          No prescription records found on file. Please call us at (206) 555-0100 to verify.
        </p>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="glass-card rounded-2xl p-4 w-full"
    >
      <div className="flex items-center gap-2 mb-3">
        <svg className="w-4 h-4 text-kyron-cyan" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
        </svg>
        <span className="text-white font-semibold text-sm">Prescription Status</span>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between items-center py-2 border-b border-white/5">
          <span className="text-slate-500 text-sm">Medication</span>
          <span className="text-white text-sm font-medium">{data.medication}</span>
        </div>
        <div className="flex justify-between items-center py-2 border-b border-white/5">
          <span className="text-slate-500 text-sm">Status</span>
          <span
            className="text-xs font-semibold px-2 py-1 rounded-full"
            style={{ background: config.bg, color: config.color, border: `1px solid ${config.border}` }}
          >
            {config.label}
          </span>
        </div>
        {data.refillsRemaining != null && data.refillsRemaining > 0 && (
          <div className="flex justify-between items-center py-2 border-b border-white/5">
            <span className="text-slate-500 text-sm">Refills Remaining</span>
            <span className="text-white text-sm">{data.refillsRemaining}</span>
          </div>
        )}
        {data.readyDate && (
          <div className="flex justify-between items-center py-2">
            <span className="text-slate-500 text-sm">Ready Date</span>
            <span className="text-kyron-cyan-light text-sm">{data.readyDate}</span>
          </div>
        )}
      </div>
    </motion.div>
  )
}
