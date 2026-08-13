import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { StatusBadge, UrgencyBadge } from './StatusBadge';
import { Reservation } from '../types';
import {
  CheckSquare,
  Clock,
  UserCheck,
  CheckCircle2,
  XCircle,
  Car,
  ChevronRight,
  Filter,
  ShieldAlert,
  Search
} from 'lucide-react';

export const ApprovalCenter: React.FC = () => {
  const {
    currentUser,
    reservations,
    setSelectedReservationId,
    approveByHead,
    approveByDirector,
    rejectReservation,
    cancelReservation,
  } = useApp();

  const isApprover =
    currentUser.role === 'HEAD' ||
    currentUser.role === 'DIRECTOR' ||
    currentUser.role === 'ADMIN' ||
    currentUser.isHeadOfDivision === true;

  const [activeFilter, setActiveFilter] = useState<'PENDING_MY_ROLE' | 'ALL_PENDING' | 'APPROVED_RECENT'>('PENDING_MY_ROLE');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);

  if (!isApprover) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center max-w-lg mx-auto my-12 space-y-4 shadow-sm">
        <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-bold text-slate-900">เฉพาะผู้มีสิทธิ์อนุมัติเท่านั้น</h3>
        <p className="text-sm text-slate-600 leading-relaxed">
          เมนู "อนุมัติคำขอ" สงวนสิทธิ์สำหรับ หัวหน้ากลุ่ม/ฝ่าย, ผู้อำนวยการ และผู้ดูแลระบบ (แอดมิน) เท่านั้น
        </p>
      </div>
    );
  }

  const handleCancelReservation = (id: string) => {
    cancelReservation(id, 'ยกเลิกรายการโดยผู้ใช้');
    setShowCancelModal(true);
  };

  // Filter pending items based on role & division
  const isGeneralAdmin = currentUser.division === 'ฝ่ายบริหารงานทั่วไป' || currentUser.id === 'u-8';
  const isDirector = currentUser.role === 'DIRECTOR';
  const isGroupHead = currentUser.role === 'HEAD' && !isGeneralAdmin;
  const isAdmin = currentUser.role === 'ADMIN';

  // Base visibility check per role:
  // - หัวหน้ากลุ่มเห็นแต่คำขอของกลุ่มงานตัวเอง
  // - หัวหน้าฝ่ายบริหารเห็นคำขอของกลุ่มตัวเอง และคำขอที่หัวหน้ากลุ่มอื่นพิจารณาแล้ว (รอจัดรถ/จัดรถแล้ว)
  // - ผู้อำนวยการเห็นแต่คำขอที่รอ ผอ. อนุมัติเท่านั้น
  const isVisibleForUser = (r: Reservation) => {
    if (isAdmin) return true;

    if (isDirector) {
      return r.status === 'PENDING_DIRECTOR';
    }

    if (isGroupHead) {
      return r.requester.division === currentUser.division || !currentUser.division;
    }

    if (isGeneralAdmin) {
      if (r.requester.division === currentUser.division) return true;
      return r.status !== 'PENDING_HEAD';
    }

    if (currentUser.role === 'DRIVER') {
      return r.driverId === currentUser.id && (r.status === 'APPROVED' || r.status === 'IN_PROGRESS');
    }

    return false;
  };

  const userVisibleReservations = reservations.filter(isVisibleForUser);

  const getPendingItems = () => {
    return userVisibleReservations.filter(r => {
      // Search match
      const matchSearch =
        r.destination.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.requester.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.requester.division.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.id.toLowerCase().includes(searchTerm.toLowerCase());

      if (!matchSearch) return false;

      if (activeFilter === 'PENDING_MY_ROLE') {
        if (isDirector) return r.status === 'PENDING_DIRECTOR';

        if (isGeneralAdmin) {
          return (
            r.status === 'PENDING_ASSIGNMENT' ||
            (r.status === 'PENDING_HEAD' && r.requester.division === currentUser.division)
          );
        }

        if (isGroupHead) {
          return r.status === 'PENDING_HEAD';
        }

        if (currentUser.role === 'DRIVER') {
          return r.driverId === currentUser.id && (r.status === 'APPROVED' || r.status === 'IN_PROGRESS');
        }

        if (isAdmin) {
          return (
            r.status === 'PENDING_HEAD' ||
            r.status === 'PENDING_ASSIGNMENT' ||
            r.status === 'PENDING_DIRECTOR'
          );
        }
        return false;
      }

      if (activeFilter === 'ALL_PENDING') {
        return (
          r.status === 'PENDING_HEAD' ||
          r.status === 'PENDING_ASSIGNMENT' ||
          r.status === 'PENDING_DIRECTOR'
        );
      }

      if (activeFilter === 'APPROVED_RECENT') {
        return r.status === 'APPROVED' || r.status === 'IN_PROGRESS' || r.status === 'COMPLETED';
      }

      return true;
    });
  };

  const filteredItems = getPendingItems();

  const countPendingHead = userVisibleReservations.filter(r => r.status === 'PENDING_HEAD').length;
  const countPendingAssign = userVisibleReservations.filter(r => r.status === 'PENDING_ASSIGNMENT').length;
  const countPendingDirector = userVisibleReservations.filter(r => r.status === 'PENDING_DIRECTOR').length;
  const countApproved = userVisibleReservations.filter(r => r.status === 'APPROVED' || r.status === 'IN_PROGRESS').length;

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-white text-slate-900 shadow-sm border border-slate-200 relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
              <CheckSquare className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  ระบบพิจารณาและอนุมัติออนไลน์
                </span>
                <span className="text-xs text-amber-800 font-semibold">
                  (สิทธิ์ผู้ใช้ปัจจุบัน: {currentUser.name} - {currentUser.position})
                </span>
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">ศูนย์อนุมัติคำขอใช้รถยนต์ราชการ</h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-600 font-medium">
              รวมรอพิจารณาทั้งหมด:{' '}
              <strong className="text-amber-700 font-bold text-sm">
                {countPendingHead + countPendingAssign + countPendingDirector} รายการ
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Analytics Counter Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        
        <div
          onClick={() => setActiveFilter('ALL_PENDING')}
          className={`p-4 rounded-2xl border cursor-pointer transition ${
            activeFilter === 'ALL_PENDING'
              ? 'bg-amber-50 border-amber-300 shadow-md ring-2 ring-amber-400/50'
              : 'bg-white border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between text-amber-700 text-xs font-semibold mb-1">
            <span>รอหัวหน้าเห็นชอบ</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">{countPendingHead}</div>
          <div className="text-[10px] text-slate-500 mt-1">ขั้นตอนที่ 1 พิจารณาเบื้องต้น</div>
        </div>

        <div
          onClick={() => setActiveFilter('ALL_PENDING')}
          className={`p-4 rounded-2xl border cursor-pointer transition ${
            activeFilter === 'ALL_PENDING'
              ? 'bg-sky-50 border-sky-300 shadow-md ring-2 ring-sky-400/50'
              : 'bg-white border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between text-sky-700 text-xs font-semibold mb-1">
            <span>รอจัดสรรรถ/คนขับ</span>
            <Car className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">{countPendingAssign}</div>
          <div className="text-[10px] text-slate-500 mt-1">ขั้นตอนที่ 2 เจ้าหน้าที่ยานพาหนะ</div>
        </div>

        <div
          onClick={() => setActiveFilter('ALL_PENDING')}
          className={`p-4 rounded-2xl border cursor-pointer transition ${
            activeFilter === 'ALL_PENDING'
              ? 'bg-indigo-50 border-indigo-300 shadow-md ring-2 ring-indigo-400/50'
              : 'bg-white border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between text-indigo-700 text-xs font-semibold mb-1">
            <span>รอ ผอ. อนุมัติ</span>
            <UserCheck className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">{countPendingDirector}</div>
          <div className="text-[10px] text-slate-500 mt-1">ขั้นตอนที่ 3 ผู้อำนวยการอนุมัติ</div>
        </div>

        <div
          onClick={() => setActiveFilter('APPROVED_RECENT')}
          className={`p-4 rounded-2xl border cursor-pointer transition ${
            activeFilter === 'APPROVED_RECENT'
              ? 'bg-emerald-50 border-emerald-300 shadow-md ring-2 ring-emerald-400/50'
              : 'bg-white border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between text-emerald-700 text-xs font-semibold mb-1">
            <span>อนุมัติแล้ว / เดินทาง</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">{countApproved}</div>
          <div className="text-[10px] text-slate-500 mt-1">อนุมัติเรียบร้อยพร้อมใช้งาน</div>
        </div>

      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-slate-200">
        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveFilter('PENDING_MY_ROLE')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
              activeFilter === 'PENDING_MY_ROLE'
                ? 'bg-blue-900 text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            🎯 รออนุมัติ
          </button>
          <button
            onClick={() => setActiveFilter('ALL_PENDING')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
              activeFilter === 'ALL_PENDING'
                ? 'bg-blue-900 text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            ⏳ รออนุมัติทุกขั้นตอน ({countPendingHead + countPendingAssign + countPendingDirector})
          </button>
          <button
            onClick={() => setActiveFilter('APPROVED_RECENT')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
              activeFilter === 'APPROVED_RECENT'
                ? 'bg-blue-900 text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            ✅ อนุมัติแล้วล่าสุด
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="ค้นหาตามสถานที่ / ผู้ขอ / รหัส..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600/30"
          />
        </div>
      </div>

      {/* List of Pending Items */}
      <div className="space-y-3">
        {filteredItems.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-white border border-slate-200 space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">ไม่มีรายการรออนุมัติในหมวดนี้</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              คำขอใช้รถยนต์สอดคล้องกับสิทธิ์หรือตัวกรองที่ท่านเลือกเรียบร้อยแล้ว ท่านสามารถสลับบทบาทผู้ใช้เพื่อทดสอบขั้นตอนอนุมัติถัดไปได้
            </p>
          </div>
        ) : (
          filteredItems.map(res => (
            <div
              key={res.id}
              className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-blue-300 shadow-xs hover:shadow-md transition flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4 flex-1 min-w-0">
                <img
                  src={res.requester.avatar}
                  alt={res.requester.name}
                  className="w-11 h-11 rounded-full object-cover ring-2 ring-slate-200 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <UrgencyBadge urgency={res.urgency} />
                    <StatusBadge status={res.status} size="sm" />
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 mt-1 truncate">
                    {res.destination} ({res.district})
                  </h3>

                  <p className="text-xs text-slate-600 mt-0.5 line-clamp-1">
                    วัตถุประสงค์: {res.purpose}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 mt-2">
                    <span>
                      👤 ผู้ขอ: <strong className="text-slate-700">{res.requester.name}</strong> ({res.requester.division})
                    </span>
                    <span>
                      📅 วันเดินทาง: <strong className="text-slate-700">{res.startDate} ({res.startTime} น.)</strong>
                    </span>
                    <span>
                      👥 ผู้ร่วมเดินทาง: <strong className="text-slate-700">{res.passengerCount} ท่าน</strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 border-t md:border-t-0 pt-3 md:pt-0 shrink-0 justify-end">
                
                {/* Direct Cancel Button - Hidden if Director has approved or trip in progress/completed */}
                {res.status !== 'APPROVED' &&
                  res.status !== 'IN_PROGRESS' &&
                  res.status !== 'COMPLETED' &&
                  res.status !== 'REJECTED' &&
                  res.status !== 'CANCELLED' &&
                  !res.directorApprovedAt && (
                  <button
                    onClick={() => handleCancelReservation(res.id)}
                    className="px-4 py-1.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    ยกเลิก
                  </button>
                )}

                <button
                  onClick={() => setSelectedReservationId(res.id)}
                  className="px-4 py-1.5 rounded-full bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1 transition shadow cursor-pointer"
                >
                  <span>ดูรายละเอียด / ดำเนินการ</span>
                  <ChevronRight className="w-4 h-4 text-amber-300" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Cancellation Success Popup Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-xs sm:max-w-sm w-full shadow-2xl text-center space-y-4 border border-slate-100 flex flex-col items-center justify-center">
            <div className="w-48 h-48 sm:w-56 sm:h-56 flex items-center justify-center overflow-hidden">
              <img
                src="https://i.postimg.cc/QCrZ6jnr/ykle-kray-kar.gif"
                alt="ยกเลิกรายการแล้ว"
                className="w-full h-full object-contain"
              />
            </div>

            <h3 className="text-xl sm:text-2xl font-extrabold text-red-600 tracking-tight">
              ยกเลิกรายการแล้ว
            </h3>

            <button
              onClick={() => setShowCancelModal(false)}
              className="w-full max-w-[140px] py-2 bg-[#e3b333] hover:bg-amber-500 text-white font-bold text-sm rounded-xl shadow-md transition cursor-pointer active:scale-95"
            >
              ตกลง
            </button>
          </div>
        </div>
      )}

    </div>
  );
};