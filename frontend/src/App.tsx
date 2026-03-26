import React from 'react'
import ChatInterface from './components/ChatInterface'
import { motion } from 'framer-motion'

export default function App() {
  return (
    <div className="relative h-screen w-screen overflow-hidden bg-kyron-navy">
      {/* Animated background blobs */}
      <motion.div
        className="fixed pointer-events-none"
        style={{
          width: 700,
          height: 700,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(37, 99, 235, 0.18) 0%, transparent 70%)',
          filter: 'blur(60px)',
          top: -200,
          left: -150,
        }}
        animate={{
          x: [0, 60, -30, 0],
          y: [0, 40, 80, 0],
          scale: [1, 1.05, 0.97, 1],
        }}
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="fixed pointer-events-none"
        style={{
          width: 600,
          height: 600,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(6, 182, 212, 0.15) 0%, transparent 70%)',
          filter: 'blur(80px)',
          bottom: -150,
          right: -100,
        }}
        animate={{
          x: [0, -50, 30, 0],
          y: [0, -60, 30, 0],
          scale: [1, 0.95, 1.08, 1],
        }}
        transition={{ duration: 25, repeat: Infinity, ease: 'easeInOut', delay: 5 }}
      />
      <motion.div
        className="fixed pointer-events-none"
        style={{
          width: 400,
          height: 400,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139, 92, 246, 0.12) 0%, transparent 70%)',
          filter: 'blur(60px)',
          top: '45%',
          left: '45%',
          transform: 'translate(-50%, -50%)',
        }}
        animate={{
          x: [-30, 50, -20, -30],
          y: [-20, 30, -40, -20],
          scale: [1, 1.1, 0.9, 1],
        }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut', delay: 3 }}
      />

      {/* Subtle grid texture */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.02]"
        style={{
          backgroundImage: `linear-gradient(rgba(6, 182, 212, 1) 1px, transparent 1px),
                           linear-gradient(90deg, rgba(6, 182, 212, 1) 1px, transparent 1px)`,
          backgroundSize: '60px 60px',
        }}
      />

      {/* Main content */}
      <div className="relative z-10 h-full flex flex-col">
        {/* Header */}
        <header className="flex-none px-6 py-4">
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Logo mark */}
              <div className="relative w-9 h-9">
                <div className="absolute inset-0 rounded-xl glass-card flex items-center justify-center">
                  <div className="w-5 h-5 rounded-md" style={{
                    background: 'linear-gradient(135deg, #06b6d4, #2563eb)',
                  }} />
                </div>
              </div>
              <div>
                <h1 className="text-white font-bold text-lg leading-none tracking-tight">
                  KYRON <span className="gradient-text">MEDICAL</span>
                </h1>
                <p className="text-slate-500 text-xs mt-0.5">Patient Portal</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 badge">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>AI Assistant Online</span>
              </div>
            </div>
          </div>
        </header>

        {/* Chat Area */}
        <main className="flex-1 overflow-hidden px-4 pb-4">
          <div className="h-full max-w-4xl mx-auto">
            <ChatInterface />
          </div>
        </main>

        {/* Footer */}
        <footer className="flex-none px-6 py-2 text-center">
          <p className="text-slate-600 text-xs">
            For medical emergencies, call <span className="text-red-400 font-medium">911</span> immediately.
            Kyron Medical is not a substitute for professional medical care.
          </p>
        </footer>
      </div>
    </div>
  )
}
