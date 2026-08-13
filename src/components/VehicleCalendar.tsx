import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Reservation, Vehicle } from '../types';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Filter,
  Truck,
  User,
  Clock,
  MapPin,
  Plus,
  Info,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Eye,
  FileText
} from 'lucide-react';

interface VehicleCalendarProps {
  openNewRequestModal: (prefillDate?: string) => void;
}

const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const THAI_DAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const THAI_DAYS_SHORT = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];

// Distinct color styling by Division (กลุ่มงาน)
const DIVISION_COLOR_MAP: Record<string, string> = {
  'กลุ่มยุทธศาสตร์ฯ': 'bg-indigo-100 text-indigo-950 border-indigo-300 font-semibold',
  'กลุ่มคุมประพฤติพื้นที่ 1': 'bg-emerald-100 text-emerald-950 border-emerald-300 font-semibold',
  'กลุ่มคุมประพฤติพื้นที่ 2': 'bg-amber-100 text-amber-950 border-amber-300 font-semibold',
  'กลุ่มคุมประพฤติพื้นที่ 3': 'bg-purple-100 text-purple-950 border-purple-300 font-semibold',
  'ฝ่ายบริหารงานทั่วไป': 'bg-teal-100 text-teal-950 border-teal-300 font-semibold',
};

const FALLBACK_COLOR_PALETTE = [
  'bg-sky-100 text-sky-950 border-sky-300 font-semibold',
  'bg-fuchsia-100 text-fuchsia-950 border-fuchsia-300 font-semibold',
  'bg-orange-100 text-orange-950 border-orange-300 font-semibold',
  'bg-lime-100 text-lime-950 border-lime-300 font-semibold',
  'bg-blue-100 text-blue-950 border-blue-300 font-semibold',
  'bg-pink-100 text-pink-950 border-pink-300 font-semibold',
];

const getDivisionStyle = (division: string): string => {
  if (!division) return 'bg-slate-100 text-slate-800 border-slate-300 font-semibold';
  if (DIVISION_COLOR_MAP[division]) {
    return DIVISION_COLOR_MAP[division];
  }
  let hash = 0;
  for (let i = 0; i < division.length; i++) {
    hash = division.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % FALLBACK_COLOR_PALETTE.length;
  return FALLBACK_COLOR_PALETTE[index];
};

export const VehicleCalendar: React.FC<VehicleCalendarProps> = ({ openNewRequestModal }) => {
  const { reservations, vehicles, drivers, setSelectedReservationId } = useApp();

  const today = new Date();
  const [currentYear, setCurrentYear] = useState<number>(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>(today.getMonth()); // 0 - 11
  const [selectedDateStr, setSelectedDateStr] = useState<string>(
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
      today.getDate()
    ).padStart(2, '0')}`
  );
  const [selectedVehicleFilter, setSelectedVehicleFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Month navigation
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  const handleToday = () => {
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
    const dateTodayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(today.getDate()).padStart(2, '0')}`;
    setSelectedDateStr(dateTodayStr);
  };

  // Helper to construct calendar days matrix
  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfWeek = (year: number, month: number) => {
    return new Date(year, month, 1).getDay(); // 0 = Sunday
  };

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDayOfWeek = getFirstDayOfWeek(currentYear, currentMonth);

  // Generate date strings for cell mapping
  const calendarCells: { dayNumber: number | null; dateStr: string | null; isToday: boolean }[] = [];

  // Blank cells before first day
  for (let i = 0; i < firstDayOfWeek; i++) {
    calendarCells.push({ dayNumber: null, dateStr: null, isToday: false });
  }

  // Days of month
  for (let d = 1; d <= daysInMonth; d++) {
    const dStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const isToday =
      today.getFullYear() === currentYear &&
      today.getMonth() === currentMonth &&
      today.getDate() === d;

    calendarCells.push({
      dayNumber: d,
      dateStr: dStr,
      isToday,
    });
  }

  // Filter reservations: Only show APPROVED / IN_PROGRESS / COMPLETED (คำขอที่ได้รับการอนุมัติแล้วเท่านั้น)
  const filteredReservations = reservations.filter(r => {
    if (selectedVehicleFilter !== 'ALL' && r.vehicleId !== selectedVehicleFilter) {
      return false;
    }
    // Only approved, in-progress, or completed requests show on calendar
    return r.status === 'APPROVED' || r.status === 'IN_PROGRESS' || r.status === 'COMPLETED';
  });

  // Function to get reservations occurring on a specific date string (YYYY-MM-DD)
  const getReservationsForDate = (dateStr: string) => {
    return filteredReservations.filter(r => {
      // Check if dateStr is between r.startDate and r.endDate inclusive
      return dateStr >= r.startDate && dateStr <= r.endDate;
    });
  };

  // Helper for status badge style
  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'APPROVED':
      case 'IN_PROGRESS':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300 font-semibold';
      case 'PENDING_HEAD':
      case 'PENDING_ASSIGNMENT':
      case 'PENDING_DIRECTOR':
        return 'bg-amber-100 text-amber-800 border-amber-300 font-semibold';
      case 'COMPLETED':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'REJECTED':
      case 'CANCELLED':
        return 'bg-rose-100 text-rose-800 border-rose-300 line-through';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  // Selected Date's reservations for detailed view panel
  const selectedDayReservations = selectedDateStr ? getReservationsForDate(selectedDateStr) : [];

  const thaiYear = currentYear + 543;

  return (
    <div className="space-y-6">
      {/* Main Calendar Section */}
      <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
        {/* Calendar Header / Month Controls */}
        <div className="p-4 sm:p-6 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-lg sm:text-xl font-black text-blue-900 flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-amber-500" />
              {THAI_MONTHS[currentMonth]} พ.ศ. {thaiYear}
            </h3>
            <span className="text-xs font-bold text-slate-500 bg-slate-200/80 px-2.5 py-1 rounded-lg">
              {currentYear}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Vehicle Selector Filter */}
            <div className="flex items-center gap-1 bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
              <Truck className="w-4 h-4 text-amber-500" />
              <select
                value={selectedVehicleFilter}
                onChange={e => setSelectedVehicleFilter(e.target.value)}
                className="bg-transparent text-slate-800 text-xs font-bold focus:outline-none cursor-pointer"
              >
                <option value="ALL">รถยนต์ทุกคัน ({vehicles.length} คัน)</option>
                {vehicles.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.licensePlate} - {v.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleToday}
              className="px-3 py-1.5 rounded-xl bg-blue-900 text-white text-xs font-bold hover:bg-blue-800 transition shadow-2xs cursor-pointer"
            >
              วันนี้
            </button>

            <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-2xs">
              <button
                onClick={handlePrevMonth}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition cursor-pointer"
                title="เดือนก่อนหน้า"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={handleNextMonth}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition cursor-pointer"
                title="เดือนถัดไป"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Division/Group Color Legend Bar */}
        <div className="px-4 py-2 bg-slate-100/90 border-b border-slate-200 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-slate-600 text-[11px] shrink-0">
            สัญลักษณ์สีตามกลุ่มงาน:
          </span>
          <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto">
            {Object.entries(DIVISION_COLOR_MAP).map(([divName, styleClass]) => (
              <span
                key={divName}
                className={`px-2 py-0.5 rounded-md text-[10px] border shadow-2xs ${styleClass}`}
              >
                ● {divName}
              </span>
            ))}
          </div>
        </div>

        {/* Days of Week Header */}
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-100 text-center font-bold text-xs text-slate-700">
          {THAI_DAYS.map((day, idx) => (
            <div
              key={day}
              className={`py-3 border-r last:border-r-0 border-slate-200 ${
                idx === 0 || idx === 6 ? 'text-rose-600 bg-rose-50/50' : 'text-slate-800'
              }`}
            >
              <span className="hidden sm:inline">{day}</span>
              <span className="sm:hidden">{THAI_DAYS_SHORT[idx]}</span>
            </div>
          ))}
        </div>

        {/* Calendar Grid Cells */}
        <div className="grid grid-cols-7 auto-rows-fr border-b border-slate-200 bg-slate-200 gap-px">
          {calendarCells.map((cell, index) => {
            if (!cell.dayNumber || !cell.dateStr) {
              return (
                <div key={`blank-${index}`} className="bg-slate-50/60 min-h-[100px] p-2" />
              );
            }

            const dayRes = getReservationsForDate(cell.dateStr);
            const isSelected = selectedDateStr === cell.dateStr;

            return (
              <div
                key={cell.dateStr}
                onClick={() => setSelectedDateStr(cell.dateStr)}
                className={`bg-white min-h-[110px] sm:min-h-[125px] p-2 flex flex-col justify-between transition cursor-pointer relative group hover:bg-blue-50/40 ${
                  cell.isToday ? 'ring-2 ring-blue-600 ring-inset bg-blue-50/20' : ''
                } ${isSelected ? 'bg-amber-50/60 ring-2 ring-amber-500 ring-inset' : ''}`}
              >
                {/* Date Header */}
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                      cell.isToday
                        ? 'bg-blue-900 text-white shadow-xs'
                        : isSelected
                        ? 'bg-amber-500 text-slate-950 font-black'
                        : 'text-slate-800'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>

                  {dayRes.length > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                      {dayRes.length} รายการ
                    </span>
                  )}
                </div>

                {/* Reservation Badges inside Cell - Show Group Name with Group Color */}
                <div className="space-y-1 overflow-y-auto max-h-[75px] scrollbar-none flex-1">
                  {dayRes.slice(0, 3).map(r => {
                    const divisionName = r.requester.division || 'ไม่ระบุกลุ่มงาน';
                    const divStyle = getDivisionStyle(divisionName);
                    return (
                      <div
                        key={r.id}
                        onClick={e => {
                          e.stopPropagation();
                          setSelectedReservationId(r.id);
                        }}
                        className={`p-1 rounded-lg text-[10px] leading-tight border transition truncate hover:scale-[1.02] shadow-2xs ${divStyle}`}
                        title={`${divisionName} - ${r.destination} (${r.requester.name})`}
                      >
                        <div className="font-extrabold truncate flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0"></span>
                          <span className="truncate">{divisionName}</span>
                        </div>
                        <div className="text-[9px] opacity-85 truncate pl-2">
                          {r.startTime} น. - {r.destination}
                        </div>
                      </div>
                    );
                  })}

                  {dayRes.length > 3 && (
                    <div className="text-[9px] font-bold text-blue-800 text-center bg-blue-50 rounded py-0.5 border border-blue-200">
                      + อีก {dayRes.length - 3} รายการ
                    </div>
                  )}
                </div>

                {/* Add Booking Quick Plus Button */}
                <button
                  onClick={e => {
                    e.stopPropagation();
                    openNewRequestModal(cell.dateStr);
                  }}
                  className="mt-1 opacity-0 group-hover:opacity-100 text-[10px] text-amber-700 font-bold hover:underline flex items-center justify-center gap-0.5 transition"
                >
                  <Plus className="w-3 h-3" /> จองวันนี้
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Day Agenda Detail Section */}
      {selectedDateStr && (
        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-200">
                รายละเอียดภารกิจประจำวัน
              </span>
              <h3 className="text-lg font-black text-slate-900 mt-1 flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-900" />
                วันที่ {new Date(selectedDateStr).toLocaleDateString('th-TH', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  weekday: 'long',
                })}
              </h3>
            </div>

            <button
              onClick={() => openNewRequestModal(selectedDateStr)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-bold text-xs shadow-md hover:from-amber-400 hover:to-amber-500 flex items-center gap-2 transition self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>ยื่นจองรถสำหรับวันนี้</span>
            </button>
          </div>

          {selectedDayReservations.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <Truck className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="text-sm font-bold text-slate-700">
                ไม่มีรายการขอใช้รถยนต์ในวันที่เลือก
              </div>
              <p className="text-xs text-slate-500">
                ยานพาหนะพร้อมใช้งานตลอดทั้งวัน ท่านสามารถยื่นคำขอจองรถยนต์สำหรับวันดังกล่าวได้เลย
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {selectedDayReservations.map(r => {
                const veh = vehicles.find(v => v.id === r.vehicleId);
                const drv = drivers.find(d => d.id === r.driverId);

                return (
                  <div
                    key={r.id}
                    onClick={() => setSelectedReservationId(r.id)}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 hover:border-blue-400 hover:bg-white shadow-xs hover:shadow-md transition cursor-pointer space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full border ${getStatusStyle(
                          r.status
                        )}`}
                      >
                        {r.status === 'APPROVED' || r.status === 'IN_PROGRESS'
                          ? 'อนุมัติแล้ว'
                          : r.status === 'COMPLETED'
                          ? 'เสร็จสิ้น'
                          : 'รออนุมัติ'}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-slate-900 line-clamp-1">
                        {r.destination} ({r.district})
                      </h4>
                      <p className="text-xs text-slate-600 mt-0.5 line-clamp-1">{r.purpose}</p>
                    </div>

                    <div className="text-xs text-slate-700 space-y-1 bg-white p-2.5 rounded-xl border border-slate-200">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span>
                          เวลา {r.startTime} - {r.endTime} น.
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span>ผู้ขอ: {r.requester.name} ({r.requester.division})</span>
                      </div>
                      <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
                        <Truck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>
                          {veh ? `${veh.name} (${veh.licensePlate})` : 'รอจัดสรรรถยนต์'}
                        </span>
                      </div>
                      {drv && (
                        <div className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>คนขับ: {drv.name}</span>
                        </div>
                      )}
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-bold text-blue-800 flex items-center justify-end gap-1 hover:underline">
                        <Eye className="w-3.5 h-3.5" /> รายละเอียดคำขอ
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
