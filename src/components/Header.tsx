import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Bell, CheckCheck, LogIn, LogOut, UserCheck, FileSpreadsheet, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LoginModal } from './LoginModal';
import { GoogleSheetsModal } from './GoogleSheetsModal';

export const Header: React.FC = () => {
  const {
    currentUser,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    setSelectedReservationId,
    logout,
  } = useApp();

  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isGoogleSheetsModalOpen, setIsGoogleSheetsModalOpen] = useState(false);

  const userNotifications = notifications.filter(n => n.userId === currentUser.id);
  const unreadCount = userNotifications.filter(n => !n.read).length;

  const isAdmin = currentUser.role === 'ADMIN';

  return (
    <header className="pt-5 px-4 sm:px-6 lg:px-8 bg-slate-100">
      <div className="max-w-[1600px] mx-auto">
        {/* Title Header & Right Actions */}
        <div className="flex items-center justify-between pb-2">
          {/* Main Title Text */}
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[#1e40af] tracking-tight drop-shadow-2xs">
              ระบบขอใช้รถยนต์
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-slate-700 mt-0.5">
              สำนักงานคุมประพฤติจังหวัดสกลนคร
            </p>
          </div>

          {/* Right Action Controls: Google Sheets, Notification Bell & Login / Switch Account Button */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Google Sheets / Storage Info Button (Visible to Admin only) */}
            {isAdmin && (
              <button
                onClick={() => setIsGoogleSheetsModalOpen(true)}
                className="px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-md hover:shadow-lg transition cursor-pointer ring-2 ring-emerald-300/60"
                title="จัดเก็บข้อมูล & Google Sheets"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-200 shrink-0" />
                <span className="hidden md:inline">Google Sheets / แหล่งเก็บข้อมูล</span>
                <span className="md:hidden">Google Sheets</span>
              </button>
            )}

            {/* Login / Switch Account Dropdown Button */}
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl bg-white hover:bg-blue-50 border border-slate-300 hover:border-blue-300 text-slate-800 flex items-center gap-2 shadow-2xs transition cursor-pointer"
                title="โปรไฟล์ผู้ใช้งาน / ออกจากระบบ"
              >
                <div className="w-7 h-7 rounded-full bg-amber-400 border border-white overflow-hidden shrink-0 flex items-center justify-center font-bold text-slate-900 text-xs shadow-2xs">
                  {currentUser.avatar ? (
                    <img src={currentUser.avatar} alt={currentUser.name} className="w-full h-full object-cover" />
                  ) : (
                    currentUser.name.slice(0, 2)
                  )}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-extrabold text-slate-900 leading-tight">{currentUser.name}</p>
                  <p className="text-[10px] font-semibold text-blue-700 leading-tight truncate max-w-[140px]">{currentUser.position}</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 ml-0.5" />
              </button>

              <AnimatePresence>
                {showUserMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-2 w-64 rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200 z-50 overflow-hidden p-2"
                  >
                    <div className="p-3 bg-slate-50 rounded-xl mb-1">
                      <p className="text-xs font-black text-slate-900">{currentUser.name}</p>
                      <p className="text-[11px] font-semibold text-blue-700">{currentUser.position}</p>
                      <p className="text-[10px] text-slate-500">{currentUser.division}</p>
                    </div>

                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        setIsLoginModalOpen(true);
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-900 rounded-lg flex items-center gap-2 transition cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4 text-blue-600" />
                      <span>สลับบัญชีผู้ใช้งาน</span>
                    </button>

                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        logout();
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-lg flex items-center gap-2 transition cursor-pointer mt-1"
                    >
                      <LogOut className="w-4 h-4 text-rose-600" />
                      <span>ออกจากระบบ (Logout)</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Notification Bell Button */}
            <div className="relative">
              <button
                onClick={() => setShowNotifMenu(!showNotifMenu)}
                className="relative p-2.5 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 hover:text-blue-900 shadow-2xs transition cursor-pointer"
                title="การแจ้งเตือน"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-md animate-bounce">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Popover Dropdown */}
              <AnimatePresence>
                {showNotifMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200 z-50 overflow-hidden"
                  >
                    <div className="px-4 py-3 bg-[#1e40af] text-white flex items-center justify-between border-b border-blue-900">
                      <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-amber-300" />
                        <h3 className="text-sm font-bold">การแจ้งเตือนระบบ</h3>
                        {unreadCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                            ใหม่ {unreadCount}
                          </span>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllNotificationsRead}
                          className="text-xs text-amber-200 hover:text-white flex items-center gap-1 font-medium cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          อ่านทั้งหมด
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {userNotifications.length === 0 ? (
                        <div className="p-6 text-center text-slate-400 text-xs">
                          ยังไม่มีการแจ้งเตือนสำหรับท่านในขณะนี้
                        </div>
                      ) : (
                        userNotifications.map(notif => (
                          <div
                            key={notif.id}
                            onClick={() => {
                              markNotificationRead(notif.id);
                              if (notif.reservationId) {
                                setSelectedReservationId(notif.reservationId);
                              }
                              setShowNotifMenu(false);
                            }}
                            className={`p-3.5 hover:bg-slate-50 cursor-pointer transition flex items-start gap-3 ${
                              !notif.read ? 'bg-blue-50/60' : ''
                            }`}
                          >
                            <div className="mt-1">
                              {!notif.read ? (
                                <span className="w-2.5 h-2.5 rounded-full bg-blue-600 block ring-2 ring-blue-200" />
                              ) : (
                                <span className="w-2 h-2 rounded-full bg-slate-300 block" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <h4 className="text-xs font-bold text-slate-900 truncate">
                                  {notif.title}
                                </h4>
                                <span className="text-[10px] text-slate-400">
                                  {new Date(notif.timestamp).toLocaleTimeString('th-TH', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>
                              <p className="text-xs text-slate-600 mt-0.5 leading-tight line-clamp-2">
                                {notif.message}
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Thin Blue Accent Underline */}
        <div className="h-0.5 w-full bg-[#1e40af] mt-2 mb-2 rounded-full opacity-90"></div>
      </div>

      {/* Modals */}
      <LoginModal isOpen={isLoginModalOpen} onClose={() => setIsLoginModalOpen(false)} />
      <GoogleSheetsModal isOpen={isGoogleSheetsModalOpen} onClose={() => setIsGoogleSheetsModalOpen(false)} />
    </header>
  );
};
