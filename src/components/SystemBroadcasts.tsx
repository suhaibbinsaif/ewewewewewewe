import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Terminal, 
  X, 
  Check, 
  Archive, 
  RotateCcw, 
  Trash2, 
  Radio, 
  Pause,
  ExternalLink,
  Layers,
  Sparkles
} from 'lucide-react';
import { useToast, SystemBroadcastItem } from '../context/ToastContext';

interface BroadcastCardProps {
  toast: SystemBroadcastItem;
  onRead: (id: string) => void;
  onDismiss: (id: string) => void;
}

function BroadcastCard({ toast, onRead, onDismiss }: BroadcastCardProps) {
  const [animState, setAnimState] = useState<'idle' | 'reading' | 'dismissing'>('idle');
  const [isHovered, setIsHovered] = useState(false);
  const [progress, setProgress] = useState(100);
  const durationMs = 6500;
  const startTimeRef = useRef<number>(Date.now());
  const elapsedBeforePauseRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);
  const isTriggeredRef = useRef(false);

  // Auto-read countdown with pause on hover
  useEffect(() => {
    if (animState !== 'idle' || isTriggeredRef.current) return;

    if (isHovered) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    startTimeRef.current = Date.now() - elapsedBeforePauseRef.current;

    const tick = () => {
      if (isTriggeredRef.current) return;
      const elapsed = Date.now() - startTimeRef.current;
      elapsedBeforePauseRef.current = elapsed;
      const remaining = Math.max(0, 100 - (elapsed / durationMs) * 100);
      setProgress(remaining);

      if (remaining <= 0) {
        // Auto-archive via the subtle 'Read' animation state
        triggerRead();
      } else {
        animFrameRef.current = requestAnimationFrame(tick);
      }
    };

    animFrameRef.current = requestAnimationFrame(tick);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isHovered, animState]);

  const triggerRead = () => {
    if (animState !== 'idle' || isTriggeredRef.current) return;
    isTriggeredRef.current = true;
    setAnimState('reading');
    setTimeout(() => {
      onRead(toast.id);
    }, 380);
  };

  const triggerDismiss = () => {
    if (animState !== 'idle' || isTriggeredRef.current) return;
    isTriggeredRef.current = true;
    setAnimState('dismissing');
    setTimeout(() => {
      onDismiss(toast.id);
    }, 300);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -12, scale: 0.95 }}
      animate={
        animState === 'reading'
          ? {
              opacity: 0,
              y: 6,
              scale: 0.96,
              transition: { duration: 0.38, ease: 'easeInOut' },
            }
          : animState === 'dismissing'
          ? {
              opacity: 0,
              x: 28,
              scale: 0.92,
              filter: 'blur(3px)',
              transition: { duration: 0.3, ease: 'easeOut' },
            }
          : {
              opacity: 1,
              y: 0,
              x: 0,
              scale: 1,
              filter: 'blur(0px)',
              transition: { duration: 0.28, ease: 'easeOut' },
            }
      }
      exit={{ opacity: 0, x: 20, scale: 0.94, transition: { duration: 0.22 } }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`group relative pointer-events-auto rounded-sm overflow-hidden backdrop-blur-md transition-colors duration-300 shadow-[0_8px_30px_rgba(0,0,0,0.8)] ${
        animState === 'reading'
          ? 'bg-zinc-950/80 border border-zinc-700/40 text-zinc-500'
          : animState === 'dismissing'
          ? 'bg-red-950/20 border border-red-500/30 text-gray-400'
          : 'bg-black/92 border border-lime-500/40 hover:border-lime-400/80 text-gray-200'
      }`}
      role="alert"
    >
      {/* Corner cyber tech brackets */}
      <div className="absolute top-0 left-0 w-1.5 h-1.5 border-t border-l border-lime-400/60" />
      <div className="absolute top-0 right-0 w-1.5 h-1.5 border-t border-r border-lime-400/60" />
      <div className="absolute bottom-0 left-0 w-1.5 h-1.5 border-b border-l border-lime-400/60" />
      <div className="absolute bottom-0 right-0 w-1.5 h-1.5 border-b border-r border-lime-400/60" />

      {/* Cyber scanning shimmer effect on read transition */}
      {animState === 'reading' && (
        <motion.div
          initial={{ left: '-100%' }}
          animate={{ left: '200%' }}
          transition={{ duration: 0.38, ease: 'linear' }}
          className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-lime-400/20 to-transparent pointer-events-none z-10"
        />
      )}

      <div className="p-3.5 flex items-start gap-3">
        {/* Terminal Icon / Status Indicator */}
        <div className="mt-0.5 shrink-0">
          {animState === 'reading' ? (
            <div className="w-5 h-5 rounded-full bg-lime-500/10 border border-lime-500/30 flex items-center justify-center text-lime-400">
              <Check className="w-3 h-3" />
            </div>
          ) : (
            <div className="relative">
              <Terminal className="w-4 h-4 text-lime-400 group-hover:text-lime-300 transition-colors" />
              <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-lime-400 rounded-full animate-ping opacity-75" />
            </div>
          )}
        </div>

        {/* Message Content & Telemetry Metadata */}
        <div 
          className="flex-1 min-w-0 pr-1 cursor-pointer select-none"
          onClick={triggerRead}
          title="Click to mark as read & archive"
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono font-bold tracking-wider uppercase text-lime-400/90">
                &gt; SYSTEM BROADCAST
              </span>
              <span className="text-[9px] font-mono text-gray-500">
                [{toast.timestamp}]
              </span>
            </div>

            {/* Read/Unread State Badge */}
            {animState === 'reading' ? (
              <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 bg-lime-500/20 text-lime-300 border border-lime-500/40 rounded-xs flex items-center gap-1">
                <Check className="w-2.5 h-2.5" /> ARCHIVING
              </span>
            ) : animState === 'dismissing' ? (
              <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 bg-red-500/20 text-red-300 border border-red-500/40 rounded-xs">
                DISMISSING
              </span>
            ) : isHovered ? (
              <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 bg-white/10 text-gray-300 rounded-xs flex items-center gap-0.5">
                <Pause className="w-2 h-2 text-lime-400" /> PAUSED
              </span>
            ) : (
              <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 bg-lime-500/10 text-lime-400 border border-lime-500/20 rounded-xs">
                NEW
              </span>
            )}
          </div>

          <div
            className={`text-xs sm:text-sm font-mono break-words leading-relaxed transition-colors duration-200 ${
              animState === 'reading'
                ? 'text-gray-400 line-through/20'
                : 'text-gray-200 group-hover:text-white'
            }`}
          >
            {toast.message}
          </div>
        </div>

        {/* Action Controls: Read & Dismiss */}
        <div className="flex items-center gap-1 shrink-0 -mt-1 -mr-1">
          {/* Read / Archive button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerRead();
            }}
            disabled={animState !== 'idle'}
            className="p-1.5 text-gray-400 hover:text-lime-300 hover:bg-lime-500/10 rounded-sm transition-all cursor-pointer"
            title="Mark as Read & Archive"
            aria-label="Mark broadcast as read"
          >
            <Check className="w-3.5 h-3.5" />
          </button>

          {/* Dismiss button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerDismiss();
            }}
            disabled={animState !== 'idle'}
            className="p-1.5 text-gray-400 hover:text-red-300 hover:bg-red-500/10 rounded-sm transition-all cursor-pointer"
            title="Dismiss to Archive"
            aria-label="Dismiss broadcast"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Auto-read countdown bar */}
      <div className="h-[2px] w-full bg-white/5 relative overflow-hidden">
        <motion.div
          className={`h-full ${
            animState === 'reading'
              ? 'bg-lime-400/40'
              : animState === 'dismissing'
              ? 'bg-red-400/40'
              : 'bg-lime-400'
          }`}
          style={{ width: `${progress}%` }}
          transition={{ duration: 0.1, ease: 'linear' }}
        />
      </div>
    </motion.div>
  );
}

export function SystemBroadcasts() {
  const { 
    toasts, 
    archivedToasts, 
    addToast, 
    markAsRead, 
    dismissToast, 
    markAllAsRead, 
    dismissAll,
    restoreToast,
    clearArchive,
    isArchiveOpen,
    setIsArchiveOpen,
  } = useToast();

  const [activeTab, setActiveTab] = useState<'all' | 'read' | 'dismissed'>('all');

  // Background Simulated Network Activity
  useEffect(() => {
    const timeouts = [
      setTimeout(() => addToast('New member joined: 0x9A...F3', 'network'), 3200),
      setTimeout(() => addToast('Project "Neon Syndicate" approved for deployment.', 'system'), 16000),
      setTimeout(() => addToast('Upcoming Event: Neural Net Workshop registration open.', 'system'), 36000),
      setTimeout(() => addToast('Cluster mesh re-synchronized across 1,024 nodes.', 'network'), 72000),
    ];

    return () => timeouts.forEach(clearTimeout);
  }, [addToast]);

  const filteredArchive = archivedToasts.filter((item) => {
    if (activeTab === 'all') return true;
    if (activeTab === 'read') return item.status === 'read';
    if (activeTab === 'dismissed') return item.status === 'archived';
    return true;
  });

  // Strict deduplication by ID for key stability across animations
  const displayToasts = toasts.filter(
    (toast, idx, arr) => idx === arr.findIndex((t) => t.id === toast.id)
  );

  const displayArchive = filteredArchive.filter(
    (item, idx, arr) => idx === arr.findIndex((i) => i.id === item.id)
  );

  return (
    <>
      {/* Active Broadcasts Stack (Top-Right HUD) */}
      <div 
        role="region"
        aria-live="polite"
        aria-label="System Broadcast Transmissions"
        className="fixed top-20 sm:top-24 right-4 sm:right-6 z-[200] flex flex-col gap-2 max-w-[calc(100vw-2rem)] sm:max-w-sm pointer-events-none"
      >
        {/* Top Clutter Control Bar (When 2+ broadcasts are active) */}
        {displayToasts.length >= 2 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="pointer-events-auto bg-black/90 backdrop-blur-md border border-lime-500/30 px-3 py-1.5 rounded-sm flex items-center justify-between text-[11px] font-mono text-gray-300 shadow-[0_4px_16px_rgba(0,0,0,0.6)]"
          >
            <div className="flex items-center gap-1.5 text-lime-400 font-bold">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>{displayToasts.length} BROADCASTS</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={markAllAsRead}
                className="text-[10px] text-gray-300 hover:text-lime-300 px-1.5 py-0.5 hover:bg-lime-500/10 rounded-xs transition-colors flex items-center gap-1 cursor-pointer"
                title="Mark all as read and archive"
              >
                <Check className="w-3 h-3 text-lime-400" />
                Read All
              </button>
              <span className="text-gray-600">|</span>
              <button
                type="button"
                onClick={dismissAll}
                className="text-[10px] text-gray-300 hover:text-red-300 px-1.5 py-0.5 hover:bg-red-500/10 rounded-xs transition-colors flex items-center gap-1 cursor-pointer"
                title="Dismiss all to archive"
              >
                <X className="w-3 h-3 text-red-400" />
                Dismiss All
              </button>
            </div>
          </motion.div>
        )}

        {/* Active Broadcasts Cards */}
        <AnimatePresence mode="popLayout">
          {displayToasts.map((toast) => (
            <BroadcastCard
              key={toast.id}
              toast={toast}
              onRead={markAsRead}
              onDismiss={dismissToast}
            />
          ))}
        </AnimatePresence>

        {/* Persistent Compact Archive HUD Pill */}
        {archivedToasts.length > 0 && toasts.length === 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="self-end pointer-events-auto"
          >
            <button
              id="btn-broadcast-archive-toggle"
              type="button"
              onClick={() => setIsArchiveOpen(true)}
              className="group bg-black/85 hover:bg-black/95 backdrop-blur-md border border-lime-500/40 hover:border-lime-400 text-lime-400 hover:text-lime-300 px-2.5 py-1 rounded-sm text-[10px] font-mono flex items-center gap-2 shadow-[0_4px_16px_rgba(0,0,0,0.6)] cursor-pointer transition-all"
              title="Open System Broadcast Archive Log"
            >
              <Archive className="w-3 h-3 group-hover:scale-110 transition-transform" />
              <span>ARCHIVE [{archivedToasts.length}]</span>
            </button>
          </motion.div>
        )}
      </div>

      {/* Broadcast Archive & Telemetry Log Modal / Drawer */}
      <AnimatePresence>
        {isArchiveOpen && (
          <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 sm:p-6">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsArchiveOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm cursor-pointer"
            />

            {/* Modal Dialog */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              className="relative w-full max-w-xl bg-zinc-950 border border-lime-500/40 rounded-sm shadow-[0_0_50px_rgba(0,0,0,0.9)] overflow-hidden z-10 flex flex-col max-h-[85vh]"
            >
              {/* Corner Tech Accents */}
              <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-lime-400" />
              <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-lime-400" />
              <div className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-lime-400" />
              <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-lime-400" />

              {/* Modal Header */}
              <div className="p-4 sm:p-5 border-b border-lime-500/20 bg-black/50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-sm bg-lime-500/10 border border-lime-500/30 flex items-center justify-center text-lime-400">
                    <Archive className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-white uppercase tracking-wider font-mono flex items-center gap-2">
                      Broadcast Transmissions Archive
                      <span className="text-[10px] text-lime-400 bg-lime-500/10 px-1.5 py-0.5 rounded-xs border border-lime-500/30">
                        {archivedToasts.length} LOGS
                      </span>
                    </h3>
                    <p className="text-[11px] text-gray-400 font-mono">
                      Subtle fade-out archives read transmissions to reduce HUD clutter.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsArchiveOpen(false)}
                  className="text-gray-400 hover:text-white p-1 hover:bg-white/10 rounded-sm transition-colors cursor-pointer"
                  aria-label="Close archive log"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Controls Toolbar: Tabs & Actions */}
              <div className="p-3 border-b border-white/5 bg-zinc-900/40 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                {/* Status Filter Tabs */}
                <div className="flex items-center gap-1">
                  {(['all', 'read', 'dismissed'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`px-2.5 py-1 rounded-sm uppercase text-[10px] transition-colors cursor-pointer ${
                        activeTab === tab
                          ? 'bg-lime-500/20 text-lime-300 border border-lime-500/40 font-bold'
                          : 'text-gray-400 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {/* Test & Clear Actions */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const samples = [
                        'Neural cluster heartbeat verified at 99.98% uptime.',
                        'Tactical satellite relay locked on frequency 1420 MHz.',
                        'Encrypted channel #shadow-ops initiated transmission.',
                        'Cybernetic core load balanced across 8 regional hubs.',
                      ];
                      const randomSample = samples[Math.floor(Math.random() * samples.length)];
                      addToast(randomSample, 'system');
                    }}
                    className="px-2.5 py-1 bg-lime-500/10 hover:bg-lime-500/20 border border-lime-500/30 text-lime-400 text-[10px] rounded-sm transition-colors flex items-center gap-1.5 cursor-pointer"
                    title="Send a sample broadcast to test animations"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Ping Test Broadcast</span>
                  </button>

                  {archivedToasts.length > 0 && (
                    <button
                      type="button"
                      onClick={clearArchive}
                      className="px-2 py-1 text-red-400/80 hover:text-red-300 hover:bg-red-500/10 rounded-sm transition-colors text-[10px] flex items-center gap-1 cursor-pointer"
                      title="Clear archived transmission records"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Clear Log</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Archive Items List */}
              <div className="p-4 sm:p-5 overflow-y-auto space-y-2.5 flex-1 min-h-[220px]">
                {displayArchive.length === 0 ? (
                  <div className="py-12 text-center text-gray-500 font-mono text-xs flex flex-col items-center justify-center gap-2">
                    <Layers className="w-8 h-8 text-gray-600 stroke-[1.5]" />
                    <p className="uppercase tracking-wider font-bold">// ARCHIVE BUFFER EMPTY</p>
                    <p className="text-[11px] text-gray-500 max-w-xs">
                      Broadcasts marked as read or dismissed will subtly catalog here to reduce on-screen clutter.
                    </p>
                  </div>
                ) : (
                  displayArchive.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 bg-black/60 border border-white/10 hover:border-lime-500/30 rounded-sm flex items-start justify-between gap-3 group transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`text-[9px] font-mono uppercase px-1.5 py-0.2 rounded-xs border ${
                              item.status === 'read'
                                ? 'bg-lime-500/10 text-lime-400 border-lime-500/30'
                                : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                            }`}
                          >
                            {item.status === 'read' ? 'READ' : 'DISMISSED'}
                          </span>
                          <span className="text-[10px] font-mono text-gray-500">
                            [{item.timestamp}]
                          </span>
                        </div>
                        <p className="text-xs text-gray-300 font-mono break-words">
                          {item.message}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => restoreToast(item.id)}
                        className="text-gray-500 hover:text-lime-300 p-1.5 hover:bg-lime-500/10 rounded-sm transition-colors shrink-0 cursor-pointer"
                        title="Restore transmission to active HUD"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-3 bg-black/60 border-t border-white/5 flex items-center justify-between text-[11px] font-mono text-gray-400">
                <span className="text-gray-500">
                  Total Captured: {archivedToasts.length} transmissions
                </span>
                <button
                  type="button"
                  onClick={() => setIsArchiveOpen(false)}
                  className="px-3 py-1 bg-white/5 hover:bg-white/10 text-white rounded-sm transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
