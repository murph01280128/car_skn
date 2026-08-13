import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface LoadingTransitionProps {
  mode: 'LOGIN' | 'LOGOUT' | null;
  onComplete: () => void;
}

export const LoadingTransition: React.FC<LoadingTransitionProps> = ({ mode, onComplete }) => {
  useEffect(() => {
    if (!mode) return;
    const timer = setTimeout(() => {
      onComplete();
    }, 1600);
    return () => clearTimeout(timer);
  }, [mode, onComplete]);

  return (
    <AnimatePresence>
      {mode && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          className="fixed inset-0 z-[300] flex flex-col items-center justify-center bg-[#2248cc]"
        >
          <motion.div
            initial={mode === 'LOGIN' ? { scale: 0.35, opacity: 0 } : { scale: 1.6, opacity: 0 }}
            animate={
              mode === 'LOGIN'
                ? { scale: [0.35, 1.12, 1], opacity: 1 }
                : { scale: [1.6, 0.85, 0.45], opacity: 1 }
            }
            transition={{ duration: 1.3, times: [0, 0.7, 1], ease: 'easeInOut' }}
            className="w-40 h-40 sm:w-52 sm:h-52 rounded-full bg-white shadow-2xl flex items-center justify-center overflow-hidden"
          >
            <img
              src="https://lh3.googleusercontent.com/d/1l38rJI1LNh_6uP4yMLM0n4veHhKA06sX"
              alt="ตราสำนักงานคุมประพฤติ"
              className="w-24 h-24 sm:w-32 sm:h-32 object-contain"
              referrerPolicy="no-referrer"
              onError={e => {
                (e.currentTarget as HTMLImageElement).src =
                  'https://drive.google.com/thumbnail?id=1l38rJI1LNh_6uP4yMLM0n4veHhKA06sX&sz=w1000';
              }}
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.5 }}
            className="mt-6 text-center px-4"
          >
            <p className="text-white font-black text-sm sm:text-base tracking-wide">
              ระบบการขอใช้รถยนต์
            </p>
            <p className="text-blue-100 text-xs sm:text-sm font-medium mt-1">
              สำนักงานคุมประพฤติจังหวัดสกลนคร
            </p>
            <p className="text-blue-200/80 text-[11px] mt-3 font-semibold">
              {mode === 'LOGIN' ? 'กำลังเข้าสู่ระบบ...' : 'กำลังออกจากระบบ...'}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};