import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { SAKON_NAKHON_DISTRICTS } from '../mockData';
import { VehicleType, UrgencyLevel } from '../types';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  FileText,
  Users,
  Car,
  AlertTriangle,
  Send,
  Info,
  RotateCcw,
  CheckCircle2,
  Lock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface NewRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  prefillDate?: string;
}

export const NewRequestModal: React.FC<NewRequestModalProps> = ({
  isOpen,
  onClose,
  prefillDate,
}) => {
  const { currentUser, createReservation, reservations } = useApp();

  // Form Fields based on the government request form mockup
  const [requesterName, setRequesterName] = useState(currentUser.name);
  const [requesterPosition, setRequesterPosition] = useState(currentUser.position);
  const [division, setDivision] = useState(currentUser.division || 'กลุ่มยุทธศาสตร์และอำนวยการ');
  
  const [purpose, setPurpose] = useState('');
  const [destination, setDestination] = useState('');
  const [district, setDistrict] = useState(SAKON_NAKHON_DISTRICTS[0].nameTh);
  const [fuelBudget, setFuelBudget] = useState('งบสำนักงานฯ');
  
  const [startDate, setStartDate] = useState(
    prefillDate || new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [startTime, setStartTime] = useState('08:30');
  const [endDate, setEndDate] = useState(
    prefillDate || new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [endTime, setEndTime] = useState('16:30');
  
  const [requestedVehicleType, setRequestedVehicleType] = useState<VehicleType | 'ANY'>('ANY');
  const [urgency, setUrgency] = useState<UrgencyLevel>('NORMAL');
  const [officialDocNumber, setOfficialDocNumber] = useState('');

  // Passengers
  const [passengerCount, setPassengerCount] = useState<number>(1);
  const [passengerListStr, setPassengerListStr] = useState<string>('');

  // Signature Canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

  // Submission Success & Validation Error Popup states
  const [isSubmittedSuccess, setIsSubmittedSuccess] = useState(false);
  const [isValidationError, setIsValidationError] = useState(false);

  // Sync user info when currentUser or modal opens
  useEffect(() => {
    if (isOpen) {
      setIsSubmittedSuccess(false);
      setIsValidationError(false);
      setRequesterName(currentUser.name);
      setRequesterPosition(currentUser.position);
      setDivision(currentUser.division || 'กลุ่มยุทธศาสตร์และอำนวยการ');
      if (prefillDate) {
        setStartDate(prefillDate);
        setEndDate(prefillDate);
      }
    }
  }, [isOpen, currentUser, prefillDate]);

  if (!isOpen) return null;

  // Formatting Thai date for top right display
  const todayThai = new Date().toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  // Canvas Drawing Handlers
  const getCanvasPos = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!canvasRef.current) return { x: 0, y: 0 };
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / (rect.width || 1);
    const scaleY = canvas.height / (rect.height || 1);

    let clientX = 0;
    let clientY = 0;

    if ('touches' in e && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      const mouseEvt = e as React.MouseEvent<HTMLCanvasElement>;
      clientX = mouseEvt.clientX;
      clientY = mouseEvt.clientY;
    }

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if ('touches' in e && e.cancelable) {
      e.preventDefault();
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setHasSignature(true);
  };

  const draw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawing) return;
    if ('touches' in e && e.cancelable) {
      e.preventDefault();
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasPos(e);
    ctx.lineTo(x, y);
    ctx.strokeStyle = '#0f172a'; // Deep blue/slate ink
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  // Check conflicts
  const checkConflicts = () => {
    return reservations.filter(r => {
      if (r.status === 'REJECTED' || r.status === 'CANCELLED') return false;
      const isOverlap =
        (startDate >= r.startDate && startDate <= r.endDate) ||
        (endDate >= r.startDate && endDate <= r.endDate);
      return isOverlap;
    });
  };

  const conflictingTrips = checkConflicts();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purpose.trim() || !destination.trim()) {
      setIsValidationError(true);
      return;
    }

    // Convert passenger string list to array
    const rawList = passengerListStr
      .split(/[\n,]+/)
      .map(s => s.trim())
      .filter(Boolean);

    const passengerNames = rawList.length > 0 ? [requesterName, ...rawList] : [requesterName];
    const finalPassengerCount = Math.max(passengerCount, passengerNames.length);

    // Signature image data URL
    let signatureDataUrl = '';
    if (hasSignature && canvasRef.current) {
      signatureDataUrl = canvasRef.current.toDataURL('image/png');
    }

    createReservation({
      purpose,
      destination,
      district,
      startDate,
      startTime,
      endDate,
      endTime,
      passengerCount: finalPassengerCount,
      passengerNames,
      requestedVehicleType,
      urgency,
      officialDocNumber,
      fuelBudget: fuelBudget.trim() || 'งบสำนักงานฯ',
      requesterSignature: signatureDataUrl || undefined,
    });

    // Show custom success popup
    setIsSubmittedSuccess(true);
  };

  const selectedDistrictObj = SAKON_NAKHON_DISTRICTS.find(d => d.nameTh === district);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
        {/* Success Popup View */}
        {isSubmittedSuccess ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-white w-full max-w-sm rounded-3xl shadow-2xl border border-slate-100 p-6 sm:p-8 text-center space-y-4 my-auto relative"
          >
            {/* Animated Delivery GIF */}
            <div className="flex justify-center -mt-2">
              <img
                src="https://i.postimg.cc/sXxrBnQw/s-ng-sare-c.gif"
                alt="ส่งคำขอแล้ว"
                className="w-52 sm:w-60 h-auto object-contain pointer-events-none select-none"
              />
            </div>

            {/* Bold Green Heading */}
            <h2 className="text-3xl sm:text-4xl font-black text-[#006838] tracking-tight">
              ส่งคำขอแล้ว!
            </h2>

            {/* Subtitle Message */}
            <div className="text-slate-800 text-base sm:text-lg font-semibold leading-snug">
              <p>สามารถติดตามสถานะ</p>
              <p>
                ได้ที่หน้า:<span className="font-bold underline decoration-slate-900 underline-offset-4">ติดตามสถานะ</span>
              </p>
            </div>

            {/* Confirm OK Button */}
            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setIsSubmittedSuccess(false);
                  onClose();
                }}
                className="w-36 py-2.5 rounded-xl bg-[#0d9f58] hover:bg-[#0b8a4d] text-white font-extrabold text-lg shadow-md hover:shadow-lg transition transform active:scale-95 cursor-pointer"
              >
                ตกลง
              </button>
            </div>
          </motion.div>
        ) : isValidationError ? (
          /* Validation Error Popup View */
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-white w-full max-w-sm rounded-3xl shadow-2xl border border-slate-100 p-6 sm:p-8 text-center space-y-4 my-auto relative"
          >
            {/* Animated Folder Lightbulb GIF */}
            <div className="flex justify-center -mt-2">
              <img
                src="https://i.postimg.cc/DzBhwVZY/s-ng-mi-sare-c.gif"
                alt="ไม่สามารถส่งคำขอได้"
                className="w-52 sm:w-60 h-auto object-contain pointer-events-none select-none"
              />
            </div>

            {/* Bold Red Heading */}
            <h2 className="text-2xl sm:text-3xl font-black text-[#e31b23] tracking-tight">
              ไม่สามารถส่งคำขอได้
            </h2>

            {/* Subtitle Message */}
            <div className="text-slate-800 text-base sm:text-lg font-bold leading-snug">
              <p>กรุณากรอกข้อมูลให้ครบถ้วน</p>
            </div>

            {/* Confirm OK Button */}
            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => setIsValidationError(false)}
                className="w-36 py-2.5 rounded-xl bg-[#e5a928] hover:bg-[#d4991f] text-white font-extrabold text-lg shadow-md hover:shadow-lg transition transform active:scale-95 cursor-pointer"
              >
                ตกลง
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 15 }}
            className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-6"
          >
          {/* Form Header Banner */}
          <div className="bg-royal-gradient text-white p-5 sm:p-6 relative border-b border-navy-800">
            <button
              onClick={onClose}
              type="button"
              className="absolute top-4 right-4 text-paper-dim hover:text-paper p-2 rounded-xl hover:bg-white/10 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-1 pr-6 pl-2">
              <h2 className="text-xl sm:text-2xl font-black text-paper tracking-tight">
                แบบฟอร์มขอใช้รถยนต์ สำนักงานคุมประพฤติ จ.สกลนคร
              </h2>
            </div>

            {/* Top Sub-bar with Date */}
            <div className="flex items-center justify-between mt-4 pt-3 border-t border-line-dim text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-gold-500 text-ink font-extrabold shadow-xs text-[11px]">
                แก้ไข
              </span>
              <div className="text-paper-dim font-medium">
                วันที่ <span className="text-gold-300 font-bold">{todayThai}</span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-5 sm:p-7 space-y-5 max-h-[78vh] overflow-y-auto">
            
            {/* Auto-fill Account Notice */}
            <div className="p-3.5 rounded-2xl bg-blue-50/80 border border-blue-200/80 flex items-center justify-between text-xs text-blue-900">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">
                    ผู้ยื่นคำขอ: {currentUser.name}
                  </div>
                  <div className="text-[11px] text-blue-700">
                    ข้อมูลส่วนตัวและกลุ่มงานถูกล็อกตามบัญชีผู้ใช้งาน เพื่อความถูกต้องของระบบเสนออนุมัติ
                  </div>
                </div>
              </div>
              <Lock className="w-4 h-4 text-blue-500 shrink-0" />
            </div>

            {/* Row 1: ชื่อผู้ขออนุญาต & ตำแหน่ง (Locked) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                  <span>ชื่อผู้ขออนุญาต</span>
                  <span className="text-blue-600 text-[10px] font-semibold flex items-center gap-0.5">
                    <Lock className="w-3 h-3" /> ล็อกอัตโนมัติ
                  </span>
                </label>
                <input
                  type="text"
                  readOnly
                  value={requesterName}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-800 text-sm font-semibold cursor-not-allowed select-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                  <span>ตำแหน่ง</span>
                  <span className="text-blue-600 text-[10px] font-semibold flex items-center gap-0.5">
                    <Lock className="w-3 h-3" /> ล็อกอัตโนมัติ
                  </span>
                </label>
                <input
                  type="text"
                  readOnly
                  value={requesterPosition}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-800 text-sm font-semibold cursor-not-allowed select-none"
                />
              </div>
            </div>

            {/* Row 2: กลุ่มงาน (Locked) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                <span>กลุ่มงาน / ฝ่าย</span>
                <span className="text-blue-600 text-[10px] font-semibold flex items-center gap-0.5">
                  <Lock className="w-3 h-3" /> ล็อกตามกลุ่มงาน
                </span>
              </label>
              <input
                type="text"
                readOnly
                value={division}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-800 text-sm font-semibold cursor-not-allowed select-none"
              />
            </div>

            {/* Row 3: ภารกิจงาน */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ภารกิจงาน <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={purpose}
                onChange={e => setPurpose(e.target.value)}
                placeholder="ระบุภารกิจงาน"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>

            {/* Row 4: สถานที่ & งบประมาณค่าน้ำมัน */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  สถานที่ <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={destination}
                  onChange={e => setDestination(e.target.value)}
                  placeholder="ระบุสถานที่"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  งบประมาณค่าน้ำมันเชื้อเพลิง
                </label>
                <input
                  type="text"
                  value={fuelBudget}
                  onChange={e => setFuelBudget(e.target.value)}
                  placeholder="ระบุงบประมาณค่าน้ำมันเชื้อเพลิง (เช่น งบสำนักงานฯ, งบโครงการ...)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/30 font-medium"
                />
              </div>
            </div>

            {/* Row 5: จำนวนผู้เดินทาง & ผู้ที่เดินทางไปด้วย */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  จำนวนผู้เดินทาง (ท่าน)
                </label>
                <input
                  type="number"
                  min={1}
                  value={passengerCount}
                  onChange={e => setPassengerCount(parseInt(e.target.value) || 1)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ผู้ที่เดินทางไปด้วย
                </label>
                <textarea
                  rows={2}
                  value={passengerListStr}
                  onChange={e => setPassengerListStr(e.target.value)}
                  placeholder="ระบุชื่อผู้ที่เดินทางไปด้วย (ถ้ามี)"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600/30 resize-none"
                />
              </div>
            </div>

            {/* Row 6 & 7: วันที่ไป/เวลาที่ไป & วันที่กลับ/เวลาที่กลับ */}
            <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Depart */}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    วันที่ไป
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      required
                      value={startDate}
                      onChange={e => setStartDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="time"
                        required
                        value={startTime}
                        onChange={e => setStartTime(e.target.value)}
                        className="w-24 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                      />
                    </div>
                  </div>
                </div>

                {/* Return */}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    วันที่กลับ
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      required
                      value={endDate}
                      onChange={e => setEndDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="time"
                        required
                        value={endTime}
                        onChange={e => setEndTime(e.target.value)}
                        className="w-24 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                      />
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* Row 8: ลงลายมือชื่อ Digital Signature Pad */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                  ลงลายมือชื่อ <span className="text-slate-400 text-[10px] font-normal">(เซ็นด้วยเมาส์หรือนิ้วสัมผัส เพื่อนำไปใส่ PDF)</span>
                </label>
                {hasSignature && (
                  <button
                    type="button"
                    onClick={clearSignature}
                    className="text-xs text-rose-600 hover:text-rose-700 font-bold underline flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    ล้างลายมือชื่อ
                  </button>
                )}
              </div>

              <div className="relative border border-slate-300 bg-white rounded-2xl overflow-hidden shadow-xs hover:border-blue-500 transition">
                <canvas
                  ref={canvasRef}
                  width={900}
                  height={240}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                  className="w-full h-44 sm:h-52 cursor-crosshair touch-none bg-white block select-none"
                />
                {!hasSignature && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center text-slate-400 text-xs sm:text-sm font-medium">
                    ✍️ จรดปลายเมาส์หรือลากนิ้วสัมผัสตรงนี้เพื่อเซ็นลายมือชื่อ
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
                {hasSignature && (
                  <span className="text-emerald-600 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> บันทึกลายมือชื่อเรียบร้อย
                  </span>
                )}
              </div>
            </div>

            {/* Submit Action Button (Pill style like mockup) */}
            <div className="pt-3 text-center">
              <button
                type="submit"
                className="w-full sm:w-auto px-10 py-3 rounded-full bg-gradient-to-r from-navy-900 via-navy-800 to-blue-700 text-white font-black text-sm shadow-xl hover:from-navy-800 hover:to-blue-500 transition transform active:scale-95 flex items-center justify-center gap-2.5 mx-auto ring-4 ring-blue-100"
              >
                <Send className="w-4 h-4 text-gold-300" />
                <span>ส่งคำขอใช้รถยนต์</span>
              </button>
            </div>

          </form>
        </motion.div>
        )}
      </div>
    </AnimatePresence>
  );
};

