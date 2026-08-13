import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ReservationStatus } from '../types';
import { StatusBadge, UrgencyBadge } from './StatusBadge';
import {
  Activity,
  Calendar as CalendarIcon,
  MapPin,
  Clock,
  Car,
  Filter,
  Search,
  ChevronRight,
  ShieldAlert,
  Compass,
  UserCheck,
  Eye,
  CheckCircle2,
  FileCheck
} from 'lucide-react';

export const RealTimeTracker: React.FC = () => {
  const { currentUser, reservations, vehicles, drivers, setSelectedReservationId } = useApp();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedPersonFilter, setSelectedPersonFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'LIST' | 'SCHEDULE'>('LIST');

  // Filter user visible reservations according to workflow role rules:
  // - Driver, Director, Head of Admin: see ALL requests
  // - Group Head: sees requests within their group/division
  // - Regular Staff / Requester: sees ONLY their own requests
  const isHeadOfAdmin =
    currentUser.division === 'ฝ่ายบริหารงานทั่วไป' ||
    currentUser.id === 'u-8' ||
    currentUser.role === 'ADMIN';

  const isDirector = currentUser.role === 'DIRECTOR' || currentUser.id === 'u-3';

  const isDriver = currentUser.role === 'DRIVER';

  // Find driver object ID if currentUser is a driver
  const currentDriverObj = drivers.find(
  d => d.id === currentUser.id || d.name === currentUser.name || d.phone === currentUser.phone
);
const isDriverMatch = (r) =>
  r.driverId === currentUser.id ||
  (!!currentDriverObj && r.driverId === currentDriverObj.id) ||
  drivers.find(d => d.id === r.driverId)?.name === currentUser.name;

  const userVisibleReservations = reservations.filter(r => {
    // 1. Director, Head of Admin, & Drivers see ALL requests
    if (isDirector || isHeadOfAdmin || isDriver) {
      return true;
    }

    // 2. Group Heads see requests from their division or their own requests
    if (currentUser.role === 'HEAD') {
      return (
        r.requester.division === currentUser.division ||
        r.requester.id === currentUser.id ||
        r.requester.name === currentUser.name
      );
    }

    // 3. Regular Staff / Requesters see ONLY their own requests
    return r.requester.id === currentUser.id || r.requester.name === currentUser.name;
  });

  // Filter reservations by search term, person filter & status filter
  const filteredReservations = userVisibleReservations.filter(r => {
    const drvObj = drivers.find(d => d.id === r.driverId);
    const matchSearch =
      r.destination.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.district.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.requester.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (drvObj && drvObj.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      r.id.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchSearch) return false;

    // Individual / Driver Filter
    if (selectedPersonFilter === 'MY_JOBS') {
      const isAssignedAsDriver =
        r.driverId === currentUser.id ||
        (currentDriverObj && r.driverId === currentDriverObj.id) ||
        (drivers.find(d => d.id === r.driverId)?.name === currentUser.name);
      const isRequester = r.requester.id === currentUser.id || r.requester.name === currentUser.name;
      if (!isAssignedAsDriver && !isRequester) return false;
    } else if (selectedPersonFilter !== 'ALL') {
      const selectedDriver = drivers.find(d => d.id === selectedPersonFilter);
      const isMatchDriver =
        r.driverId === selectedPersonFilter ||
        (selectedDriver && drivers.find(d => d.id === r.driverId)?.name === selectedDriver.name);
      if (!isMatchDriver) return false;
    }

    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'PENDING') {
      return (
        r.status === 'PENDING_HEAD' ||
        r.status === 'PENDING_ASSIGNMENT' ||
        r.status === 'PENDING_DIRECTOR'
      );
    }
    if (statusFilter === 'APPROVED') return r.status === 'APPROVED';
    if (statusFilter === 'IN_PROGRESS') return r.status === 'IN_PROGRESS';
    if (statusFilter === 'COMPLETED') return r.status === 'COMPLETED';

    return true;
  });

  const inProgressTrips = userVisibleReservations.filter(r => r.status === 'IN_PROGRESS');

  return (
    <div className="space-y-6">
      
      {/* Top Controls Bar: Always visible in both LIST & SCHEDULE modes */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
        
        {/* View Mode Toggle & Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Toggle buttons between List and Calendar */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('LIST')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'LIST'
                  ? 'bg-blue-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              📋 รายการติดตาม
            </button>
            <button
              type="button"
              onClick={() => setViewMode('SCHEDULE')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'SCHEDULE'
                  ? 'bg-blue-900 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              📅 ตารางปฏิทิน
            </button>
          </div>

          <div className="h-6 w-px bg-slate-200 hidden sm:block" />

          {/* Status Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: 'ALL', label: 'ทั้งหมด' },
              { id: 'PENDING', label: 'รอการอนุมัติ' },
              { id: 'APPROVED', label: 'อนุมัติแล้ว' },
              { id: 'IN_PROGRESS', label: 'กำลังเดินทาง' },
              { id: 'COMPLETED', label: 'เสร็จสิ้นภารกิจ' },
            ].map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  statusFilter === f.id
                    ? 'bg-amber-500 text-slate-950 shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search & Person Filter Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
          {/* Person / Driver Filter Dropdown */}
          <div className="relative flex items-center bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 w-full sm:w-auto">
            <UserCheck className="w-4 h-4 text-blue-700 shrink-0 mr-1.5" />
            <select
              value={selectedPersonFilter}
              onChange={e => setSelectedPersonFilter(e.target.value)}
              className="bg-transparent font-bold text-slate-800 focus:outline-none cursor-pointer text-xs pr-2 w-full"
            >
              <option value="ALL">👥 ค้นหาแยกรายบุคคล: ทั้งหมด</option>
              <option value="MY_JOBS">⭐ เฉพาะงานของฉัน ({currentUser.name})</option>
              <optgroup label="👨‍✈️ เลือกตามพนักงานขับรถ">
                {drivers.map(d => (
                  <option key={d.id} value={d.id}>
                    คนขับ: {d.name}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Search Text Input */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="ค้นหาตามอำเภอ / สถานที่ / ชื่อผู้ขอ / คนขับ..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
          </div>
        </div>
      </div>

      {/* Mode 1: List View */}
      {viewMode === 'LIST' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredReservations.length === 0 ? (
            <div className="col-span-2 p-12 text-center rounded-3xl bg-white border border-slate-200 text-slate-500 text-xs font-semibold">
              ไม่พบรายการขอใช้รถยนต์ตรงตามเงื่อนไข
            </div>
          ) : (
            filteredReservations.map(res => {
              const veh = vehicles.find(v => v.id === res.vehicleId);
              const drv = drivers.find(d => d.id === res.driverId);
              return (
                <div
                  key={res.id}
                  onClick={() => setSelectedReservationId(res.id)}
                  className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 shadow-xs hover:shadow-md transition cursor-pointer flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <UrgencyBadge urgency={res.urgency} />
                      </div>
                      <StatusBadge status={res.status} size="sm" />
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 line-clamp-1">
                      {res.destination} ({res.district})
                    </h3>

                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                      {res.purpose}
                    </p>

                    <div className="mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-600 space-y-1">
                      <div className="flex justify-between">
                        <span>📅 วันเดินทาง:</span>
                        <strong className="text-slate-800">{res.startDate} ({res.startTime} น.)</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>👤 ผู้ขอใช้รถ:</span>
                        <strong className="text-slate-800">{res.requester.name}</strong>
                      </div>
                      {veh && (
                        <div className="flex justify-between">
                          <span>🚘 รถยนต์:</span>
                          <strong className="text-blue-800">{veh.licensePlate} ({veh.name})</strong>
                        </div>
                      )}
                      {drv && (
                        <div className="flex justify-between">
                          <span>👨‍✈️ คนขับ:</span>
                          <strong className="text-slate-800">{drv.name}</strong>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-blue-900">
                    <span>คลิกดูไทม์ไลน์อนุมัติ</span>
                    <ChevronRight className="w-4 h-4 text-amber-500" />
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Mode 2: Visual Calendar Schedule Grid */}
      {viewMode === 'SCHEDULE' && (
        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-md space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-blue-600" />
              ผังกำหนดการใช้งานรถยนต์ราชการ
            </h3>
            <span className="text-xs text-slate-500">
              ตรวจสอบการจองทับซ้อนในแต่ละวัน
            </span>
          </div>

          <div className="space-y-4">
            {vehicles.map(v => {
              const vBookings = filteredReservations.filter(
                r => r.vehicleId === v.id && r.status !== 'REJECTED' && r.status !== 'CANCELLED'
              );
              return (
                <div key={v.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img
                        src={v.image}
                        alt={v.name}
                        className="w-10 h-10 rounded-lg object-contain bg-white border border-slate-200 p-0.5 shrink-0"
                        referrerPolicy="no-referrer"
                        onError={e => {
                          const fallbackId = v.image.includes('1l38rJI1LNh_6uP4yMLM0n4veHhKA06sX')
                            ? '1l38rJI1LNh_6uP4yMLM0n4veHhKA06sX'
                            : '1byqvwkR5K-TVh6ae3fNBqj-dw4MPl3IE';
                          (e.currentTarget as HTMLImageElement).src =
                            `https://drive.google.com/thumbnail?id=${fallbackId}&sz=w1000`;
                        }}
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-900">{v.name}</div>
                        <div className="text-[11px] font-bold text-blue-700">ทะเบียน: {v.licensePlate}</div>
                      </div>
                    </div>
                    <span className="text-[11px] px-2.5 py-1 rounded-lg bg-blue-100 text-blue-900 font-bold">
                      การจอง {vBookings.length} รายการ
                    </span>
                  </div>

                  {vBookings.length === 0 ? (
                    <div className="text-[11px] text-slate-400 italic">ไม่มีรายการจองตรงตามเงื่อนไขสำหรับรถคันนี้</div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {vBookings.map(b => (
                        <div
                          key={b.id}
                          onClick={() => setSelectedReservationId(b.id)}
                          className="p-2.5 rounded-xl bg-white border border-slate-200 hover:border-amber-400 cursor-pointer text-xs space-y-1 shadow-2xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-blue-900">{b.id}</span>
                            <StatusBadge status={b.status} size="sm" />
                          </div>
                          <div className="font-semibold text-slate-800 line-clamp-1">{b.destination}</div>
                          <div className="text-[10px] text-slate-500">
                            📅 {b.startDate} ({b.startTime} - {b.endTime} น.)
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
};
