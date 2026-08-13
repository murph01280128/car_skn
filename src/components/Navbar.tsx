import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { LoginModal } from './LoginModal';
import { GoogleSheetsModal } from './GoogleSheetsModal';
import {
  Home,
  Calendar,
  PlusSquare,
  Edit3,
  List,
  Truck,
  Printer,
  ChevronsLeft,
  ChevronsRight,
  Volume2,
  VolumeX,
  UserCheck,
  RotateCcw,
  LogIn,
  Sparkles,
  FileSpreadsheet,
  Users
} from 'lucide-react';

export type TabType =
  | 'ALL_REQUESTS'
  | 'VEHICLE_CALENDAR'
  | 'APPROVAL_CENTER'
  | 'REALTIME_TRACKER'
  | 'FLEET_MANAGEMENT'
  | 'OFFICIAL_DOC'
  | 'USER_MANAGEMENT';

interface NavbarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  openNewRequestModal: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onSelectTabAndCollapse?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  openNewRequestModal,
  isCollapsed = false,
  onToggleCollapse,
  onSelectTabAndCollapse,
}) => {
  const {
    currentUser,
    users,
    switchUser,
    reservations,
    soundEnabled,
    toggleSound,
    resetToInitialData,
  } = useApp();

  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isGoogleSheetsModalOpen, setIsGoogleSheetsModalOpen] = useState(false);

  // Calculate pending count for current user
  const getPendingCountForUser = () => {
    if (currentUser.division === 'ฝ่ายบริหารงานทั่วไป' || currentUser.id === 'u-8') {
      return reservations.filter(
        r =>
          r.status === 'PENDING_ASSIGNMENT' ||
          (r.status === 'PENDING_HEAD' && r.requester.division === currentUser.division)
      ).length;
    }
    if (currentUser.role === 'HEAD') {
      return reservations.filter(
        r =>
          r.status === 'PENDING_HEAD' &&
          (r.requester.division === currentUser.division || !currentUser.division)
      ).length;
    }
   if (currentUser.role === 'DRIVER') {
  return reservations.filter(
    r =>
      r.driverId === currentUser.id &&
      (r.status === 'APPROVED' || r.status === 'IN_PROGRESS')
  ).length;
}
    if (currentUser.role === 'DIRECTOR') {
      return reservations.filter(r => r.status === 'PENDING_DIRECTOR').length;
    }
    if (currentUser.role === 'ADMIN') {
      return reservations.filter(
        r =>
          r.status === 'PENDING_HEAD' ||
          r.status === 'PENDING_ASSIGNMENT' ||
          r.status === 'PENDING_DIRECTOR'
      ).length;
    }
    return 0;
  };

  const pendingApprovalCount = getPendingCountForUser();

  const isAdmin = currentUser.role === 'ADMIN';
  const isApprover =
    currentUser.role === 'HEAD' ||
    currentUser.role === 'DIRECTOR' ||
    currentUser.role === 'ADMIN' ||
    currentUser.isHeadOfDivision === true;

  const isFleetManager =
    currentUser.role === 'ADMIN' ||
    currentUser.role === 'DIRECTOR' ||
    currentUser.division === 'ฝ่ายบริหารงานทั่วไป' ||
    currentUser.id === 'u-8';

  const allNavItems = [
    {
      id: 'ALL_REQUESTS' as TabType,
      label: 'หน้าแรก',
      icon: Home,
      isModalTrigger: false,
    },
    {
      id: 'VEHICLE_CALENDAR' as TabType,
      label: 'ปฏิทินการใช้รถ',
      icon: Calendar,
      isModalTrigger: false,
    },
    {
      id: 'NEW_REQUEST' as any,
      label: 'ยื่นคำขอใช้รถ',
      icon: PlusSquare,
      isModalTrigger: true,
      onClick: openNewRequestModal,
    },
    {
      id: 'REALTIME_TRACKER' as TabType,
      label: 'ติดตามสถานะ',
      icon: Edit3,
      isModalTrigger: false,
    },
    {
      id: 'APPROVAL_CENTER' as TabType,
      label: 'อนุมัติคำขอ',
      icon: List,
      badge: pendingApprovalCount > 0 ? pendingApprovalCount : null,
      isModalTrigger: false,
      visible: isApprover,
    },
    {
      id: 'FLEET_MANAGEMENT' as TabType,
      label: 'รถยนต์ & พนักงานขับ',
      icon: Truck,
      isModalTrigger: false,
      visible: isFleetManager,
    },
    {
      id: 'OFFICIAL_DOC' as TabType,
      label: 'พิมพ์ใบขอใช้รถยนต์',
      icon: Printer,
      isModalTrigger: false,
    },
    {
      id: 'USER_MANAGEMENT' as TabType,
      label: 'จัดการผู้ใช้งาน',
      icon: Users,
      isModalTrigger: false,
      visible: isAdmin,
    },
    {
      id: 'GOOGLE_SHEETS' as any,
      label: 'Google Sheets & จัดเก็บ',
      icon: FileSpreadsheet,
      isModalTrigger: true,
      onClick: () => setIsGoogleSheetsModalOpen(true),
      visible: isAdmin,
    },
  ];

  const navItems = allNavItems.filter(item => item.visible !== false);

  return (
    <aside
      className={`bg-gradient-to-b from-[#2248cc] via-[#1f3fbc] to-[#183296] text-white flex flex-col justify-between transition-all duration-300 z-30 shadow-2xl relative ${
        isCollapsed ? 'w-16 sm:w-20 p-2 sm:p-3' : 'w-60 sm:w-72 p-3 sm:p-4'
      } h-screen sticky top-0 shrink-0`}
    >
      {/* TOP SECTION: Logos & Collapse Toggle */}
      <div>
        <div className="flex items-center justify-between pb-3">
          <div className={`flex items-center gap-2 ${isCollapsed ? 'justify-center w-full' : ''}`}>
            {isCollapsed ? (
              /* Logo when collapsed: Probation Office Logo */
              <div className="w-12 h-12 rounded-full bg-white border-2 border-white/60 flex items-center justify-center p-1 shadow-md shrink-0">
                <img
                  src="https://lh3.googleusercontent.com/d/1l38rJI1LNh_6uP4yMLM0n4veHhKA06sX"
                  alt="ตราสำนักงานคุมประพฤติ"
                  className="w-9 h-9 object-contain"
                  referrerPolicy="no-referrer"
                  onError={e => {
                    (e.currentTarget as HTMLImageElement).src =
                      'https://drive.google.com/thumbnail?id=1l38rJI1LNh_6uP4yMLM0n4veHhKA06sX&sz=w1000';
                  }}
                />
              </div>
            ) : (
              /* Logos when expanded: Garuda & Probation */
              <>
                <div className="w-12 h-12 rounded-full bg-slate-200/90 border-2 border-white/40 flex items-center justify-center p-1 shadow-md shrink-0">
                  <img
                    src="https://lh3.googleusercontent.com/d/1byqvwkR5K-TVh6ae3fNBqj-dw4MPl3IE"
                    alt="ตราครุฑ"
                    className="w-9 h-9 object-contain"
                    referrerPolicy="no-referrer"
                    onError={e => {
                      (e.currentTarget as HTMLImageElement).src =
                        'https://drive.google.com/thumbnail?id=1byqvwkR5K-TVh6ae3fNBqj-dw4MPl3IE&sz=w1000';
                    }}
                  />
                </div>
                <div className="w-12 h-12 rounded-full bg-slate-200/90 border-2 border-white/40 flex items-center justify-center p-1 shadow-md shrink-0">
                  <img
                    src="https://lh3.googleusercontent.com/d/1l38rJI1LNh_6uP4yMLM0n4veHhKA06sX"
                    alt="ตราสำนักงานคุมประพฤติ"
                    className="w-9 h-9 object-contain"
                    referrerPolicy="no-referrer"
                    onError={e => {
                      (e.currentTarget as HTMLImageElement).src =
                        'https://drive.google.com/thumbnail?id=1l38rJI1LNh_6uP4yMLM0n4veHhKA06sX&sz=w1000';
                    }}
                  />
                </div>
              </>
            )}
          </div>

          {/* Collapse/Expand Toggle Button */}
          {onToggleCollapse && !isCollapsed && (
            <button
              onClick={onToggleCollapse}
              className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition"
              title="ย่อแถบเมนู"
            >
              <ChevronsLeft className="w-6 h-6" />
            </button>
          )}
          {onToggleCollapse && isCollapsed && (
            <button
              onClick={onToggleCollapse}
              className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition mt-2 mx-auto"
              title="ขยายแถบเมนู"
            >
              <ChevronsRight className="w-6 h-6" />
            </button>
          )}
        </div>

        {/* Divider Line */}
        <div className="h-px w-full bg-white/20 my-3"></div>

        {/* NAVIGATION BUTTONS LIST */}
        <nav className="space-y-2.5 mt-2">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = !item.isModalTrigger && activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.isModalTrigger && item.onClick) {
                    item.onClick();
                  } else {
                    setActiveTab(item.id);
                  }
                  if (onSelectTabAndCollapse) {
                    onSelectTabAndCollapse();
                  }
                }}
                title={isCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl font-extrabold text-sm transition-all duration-200 ${
                  isActive
                    ? 'bg-white text-slate-950 shadow-xl scale-[1.02] ring-2 ring-white/50'
                    : 'bg-white/15 text-white hover:bg-white/25 border border-white/20 hover:border-white/40'
                } ${isCollapsed ? 'justify-center px-2' : ''}`}
              >
                <div
                  className={`p-1 rounded-xl ${
                    isActive ? 'text-blue-900 bg-slate-100' : 'text-white'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                </div>

                {!isCollapsed && (
                  <span className="truncate tracking-wide">{item.label}</span>
                )}

                {!isCollapsed && item.badge && (
                  <span className="ml-auto px-2 py-0.5 rounded-full text-xs font-black bg-amber-400 text-slate-950 shadow-sm animate-pulse">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* BOTTOM SECTION: Controls & User Profile */}
      <div className="space-y-3 pt-3">
        {/* Toggle Switch & Actions */}
        <div className={`flex items-center justify-between ${isCollapsed ? 'flex-col gap-2' : 'px-2'}`}>
          {/* Sound Toggle / Sound Switch */}
          <button
            onClick={toggleSound}
            className={`flex items-center gap-2 p-2 rounded-xl border transition ${
              soundEnabled
                ? 'bg-amber-400/20 text-amber-300 border-amber-400/40'
                : 'bg-white/10 text-white/60 border-white/20'
            }`}
            title={soundEnabled ? 'ปิดเสียงแจ้งเตือน' : 'เปิดเสียงแจ้งเตือน'}
          >
            {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            {!isCollapsed && <span className="text-xs font-semibold">{soundEnabled ? 'เปิดเสียง' : 'ปิดเสียง'}</span>}
          </button>

          {/* Switch Role / User Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsLoginModalOpen(true)}
              className="p-2 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl transition cursor-pointer"
              title="เข้าสู่ระบบ / สลับบัญชีผู้ใช้งาน"
            >
              <LogIn className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Horizontal Divider */}
        <div className="h-px w-full bg-white/20 my-2"></div>

        <div className="flex items-center gap-2">
          {/* Avatar Image */}
          <div className="w-12 h-12 rounded-full bg-amber-400 p-0.5 border-2 border-white/80 overflow-hidden shrink-0 shadow-md flex items-center justify-center">
            {currentUser.avatar ? (
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-full h-full object-cover rounded-full"
                onError={e => {
                  (e.currentTarget as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150';
                }}
              />
            ) : (
              <div className="w-full h-full bg-amber-300 text-slate-900 font-bold text-sm flex items-center justify-center">
                {currentUser.name.slice(0, 2)}
              </div>
            )}
          </div>

          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <h4 className="text-xs sm:text-sm font-bold text-white truncate leading-tight">
                {currentUser.name}
              </h4>
              <p className="text-[10px] text-blue-200 truncate mt-0.5 leading-tight">
                {currentUser.position || 'เจ้าหน้าที่สำนักงาน'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Login / Switch Account Modal */}
      <LoginModal isOpen={isLoginModalOpen} onClose={() => setIsLoginModalOpen(false)} />
      <GoogleSheetsModal isOpen={isGoogleSheetsModalOpen} onClose={() => setIsGoogleSheetsModalOpen(false)} />
    </aside>
  );
};
