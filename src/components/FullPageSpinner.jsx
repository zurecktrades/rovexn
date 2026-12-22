import { AnimatePresence, motion } from 'framer-motion';

const ease = [0.22, 1, 0.36, 1];

export default function FullPageSpinner({
  show = true,
  label = 'Loading ROVEXN',
  detail = 'Syncing shipment details...',
  variant = 'overlay', // 'overlay' | 'fullscreen'
}) {
  const containerClass =
    variant === 'fullscreen'
      ? 'fixed inset-0 z-50 bg-brand-navy text-white'
      : 'fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs';

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          role="status"
          aria-live="polite"
          aria-busy="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease }}
          className={`flex items-center justify-center px-4 ${containerClass}`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.25, ease }}
            className="flex flex-col items-center rounded-2xl border border-line bg-card px-8 py-7 text-center shadow-2xl"
          >
            {/* Branded orbital spinner */}
            <div className="relative flex h-16 w-16 items-center justify-center">
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1.05, ease: 'linear' }}
                className="absolute inset-0 rounded-full border-[3px] border-slate-200 border-t-brand-orange"
              />
              <motion.span
                animate={{ rotate: -360 }}
                transition={{ repeat: Infinity, duration: 1.9, ease: 'linear' }}
                className="absolute inset-2 rounded-full border-2 border-transparent border-b-brand-navy"
              />
              <span className="text-xs font-extrabold tracking-tight text-brand-navy">
                RV<span className="text-brand-orange">X</span>
              </span>
            </div>

            <p className="mt-4 text-sm font-bold tracking-tight text-primary">{label}</p>
            {detail && <p className="mt-1 text-xs text-secondary">{detail}</p>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
