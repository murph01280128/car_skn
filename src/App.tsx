import React, { useState } from 'react';
import { LoadingTransition } from './components/LoadingTransition';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Navbar, TabType } from './components/Navbar';
import { ToastContainer } from './components/ToastContainer';
import { NewRequestModal } from './components/NewRequestModal';
import { ReservationDetailModal } from './components/ReservationDetailModal';
import { ApprovalCenter } from './components/ApprovalCenter';
import { RealTimeTracker } from './components/RealTimeTracker';
import { FleetManager } from './components/FleetManager';
import { OfficialDocumentView } from './components/OfficialDocumentView';
import { VehicleCalendar } from './components/VehicleCalendar';
import { HomeAnnouncement } from './components/HomeAnnouncement';
import { UserManager } from './components/UserManager';
import { LoginScreen } from './components/LoginScreen';
import { StatusBadge, UrgencyBadge } from './components/StatusBadge';
import { Reservation } from './types';
import {
  Car,
  PlusCircle,
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Search,
  Building2,
  MapPin,
  Calendar,
  Users,
  ShieldCheck,
  Activity,
  Printer,
  PanelLeftClose,
  PanelLeftOpen,
  LayoutGrid,
  Columns,
  Maximize2,
  Minimize2
} from 'lucide-react';

function AppContent() {
  const {
  currentUser,
  reservations,
  selectedReservationId,
  setSelectedReservationId,
  isAuthenticated,
  authTransition,
  completeAuthTransition,
} = useApp();;

  const [activeTab, setActiveTab] = useState<TabType>('ALL_REQUESTS');
  const [isNewRequestModalOpen, setIsNewRequestModalOpen] = useState(false);
  const [newRequestPrefillDate, setNewRequestPrefillDate] = useState<string>('');
  const [docReservationToPrint, setDocReservationToPrint] = useState<Reservation | null>(null);

  // Main Left Sidebar collapse state - default collapsed on smaller/mobile screens
  const [isMainSidebarCollapsed, setIsMainSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth < 1024;
    }
    return false;
  });

  // Layout & Sidebar state for Master-Detail view
  const [viewLayout, setViewLayout] = useState<'SIDEBAR' | 'GRID'>('SIDEBAR');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);

  // Search & Filter for All Requests tab
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  if (!isAuthenticated) {
    return (
      <>
        <LoginScreen />
        <ToastContainer />
      </>
    );
  }

  const handleOpenNewRequestModal = (prefillDate?: string) => {
    setNewRequestPrefillDate(prefillDate || '');
    setIsNewRequestModalOpen(true);
  };

  const filteredReservations = reservations.filter(r => {
    const matchSearch =
      r.destination.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.district.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.purpose.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.requester.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.id.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchSearch) return false;

    if (statusFilter === 'MY_REQUESTS') {
      return r.requester.id === currentUser.id;
    }
    if (statusFilter === 'PENDING') {
      return (
        r.status === 'PENDING_HEAD' ||
        r.status === 'PENDING_ASSIGNMENT' ||
        r.status === 'PENDING_DIRECTOR'
      );
    }
    if (statusFilter === 'APPROVED') return r.status === 'APPROVED' || r.status === 'IN_PROGRESS';
    if (statusFilter === 'COMPLETED') return r.status === 'COMPLETED';

    return true;
  });

  const handleOpenPrintDoc = (res: Reservation) => {
    setDocReservationToPrint(res);
    setSelectedReservationId(null);
    setActiveTab('OFFICIAL_DOC');
    if (window.innerWidth < 1024) {
      setIsMainSidebarCollapsed(true);
    }
  };

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    if (window.innerWidth < 1024) {
      setIsMainSidebarCollapsed(true);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans flex flex-row antialiased overflow-x-hidden">
      
      {/* Left Sidebar Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        openNewRequestModal={() => {
          handleOpenNewRequestModal();
          if (window.innerWidth < 1024) {
            setIsMainSidebarCollapsed(true);
          }
        }}
        isCollapsed={isMainSidebarCollapsed}
        onToggleCollapse={() => setIsMainSidebarCollapsed(!isMainSidebarCollapsed)}
        onSelectTabAndCollapse={() => {
          if (window.innerWidth < 1024) {
            setIsMainSidebarCollapsed(true);
          }
        }}
      />

      {/* Main Right Content Panel */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Top Header */}
        <Header />

        {/* Main Body */}
        <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* TAB 1: ALL REQUESTS (หน้าแรก / ประกาศ & คำแนะนำ) */}
        {activeTab === 'ALL_REQUESTS' && (
          <div className="space-y-6">
            <HomeAnnouncement
              onNavigateTab={setActiveTab}
              onOpenNewRequest={() => handleOpenNewRequestModal()}
            />
          </div>
        )}

        {/* TAB 1.5: VEHICLE CALENDAR (ปฏิทินการใช้รถ) */}
        {activeTab === 'VEHICLE_CALENDAR' && (
          <VehicleCalendar openNewRequestModal={handleOpenNewRequestModal} />
        )}

        {/* TAB 2: APPROVAL CENTER */}
        {activeTab === 'APPROVAL_CENTER' && <ApprovalCenter />}

        {/* TAB 3: REALTIME TRACKER & SCHEDULE */}
        {activeTab === 'REALTIME_TRACKER' && <RealTimeTracker />}

        {/* TAB 4: FLEET MANAGEMENT */}
        {activeTab === 'FLEET_MANAGEMENT' && <FleetManager />}

        {/* TAB 5: OFFICIAL DOCUMENT VIEW */}
        {activeTab === 'OFFICIAL_DOC' && (
          <OfficialDocumentView
            initialReservation={docReservationToPrint}
            onBack={() => setActiveTab('ALL_REQUESTS')}
          />
        )}

        {/* TAB 6: USER MANAGEMENT (สำหรับแอดมิน) */}
        {activeTab === 'USER_MANAGEMENT' && <UserManager />}

      </main>

      {/* Footer */}
      <footer className="bg-white text-slate-600 py-6 border-t border-slate-200 mt-12 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div>
            <span className="font-bold text-slate-900">
              สำนักงานคุมประพฤติจังหวัดสกลนคร
            </span>{' '}
            | กรมคุมประพฤติ กระทรวงยุติธรรม
          </div>
          <div className="text-[11px] text-slate-500">
            ระบบขอใช้รถยนต์ สำนักงานคุมประพฤติจังหวัดสกลนคร 
          </div>
        </div>
      </footer>

      {/* Modals & Floating Toasts */}
      <NewRequestModal
        isOpen={isNewRequestModalOpen}
        onClose={() => setIsNewRequestModalOpen(false)}
        prefillDate={newRequestPrefillDate}
      />

      {(viewLayout === 'GRID' || activeTab !== 'ALL_REQUESTS') && (
        <ReservationDetailModal
          reservationId={selectedReservationId}
          onClose={() => setSelectedReservationId(null)}
          onPrintDoc={handleOpenPrintDoc}
        />
      )}

      <ToastContainer />

      </div> {/* Close Main Right Content Panel */}

      <LoadingTransition mode={authTransition} onComplete={completeAuthTransition} />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
