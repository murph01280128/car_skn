import React from 'react';
import { useApp } from '../context/AppContext';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, CheckCircle2, AlertTriangle, X, Info } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { currentUser, toasts, dismissToast } = useApp();

  // Filter toasts so users only receive notifications relevant to them
  const userToasts = toasts.filter(t => !t.userId || t.userId === currentUser.id);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      <AnimatePresence>
        {userToasts.map(toast => {
          const getIcon = () => {
            switch (toast.type) {
              case 'APPROVAL':
                return <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />;
              case 'REJECTED':
                return <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />;
              case 'ASSIGNMENT':
                return <Bell className="w-5 h-5 text-sky-500 shrink-0" />;
              default:
                return <Info className="w-5 h-5 text-indigo-500 shrink-0" />;
            }
          };

          const getBorder = () => {
            switch (toast.type) {
              case 'APPROVAL':
                return 'border-l-4 border-l-emerald-500';
              case 'REJECTED':
                return 'border-l-4 border-l-rose-500';
              case 'ASSIGNMENT':
                return 'border-l-4 border-l-sky-500';
              default:
                return 'border-l-4 border-l-indigo-500';
            }
          };

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 50, scale: 0.9 }}
              transition={{ duration: 0.25 }}
              className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl bg-white/95 backdrop-blur-md shadow-xl border border-gray-100 ${getBorder()}`}
            >
              <div className="mt-0.5">{getIcon()}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-gray-900 tracking-tight">
                    {toast.title}
                  </h4>
                  <span className="text-[10px] text-gray-400">
                    {new Date(toast.timestamp).toLocaleTimeString('th-TH', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="text-xs text-gray-600 mt-1 leading-relaxed line-clamp-2">
                  {toast.message}
                </p>
              </div>
              <button
                onClick={() => dismissToast(toast.id)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
