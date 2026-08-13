import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { SAKON_NAKHON_DISTRICTS } from '../mockData';
import { VehicleType, UrgencyLevel, Reservation } from '../types';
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
  RotateCcw,
  CheckCircle2,
  Lock,
  Edit3,
  Save
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface EditRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  reservation: Reservation;
}

export const EditRequestModal: React.FC<EditRequestModalProps> = ({
  isOpen,
  onClose,
  reservation,
}) => {
  const { currentUser, vehicles, drivers, updateReservation } = useApp();

  const isFleetAdmin =
    currentUser.division === 'ฝ่ายบริหารงานทั่วไป' ||
    currentUser.id === 'u-8' ||
    currentUser.role === 'ADMIN';

  // Form Fields prefilled from reservation
  const [purpose, setPurpose] = useState(reservation.purpose);
  const [destination, setDestination] = useState(reservation.destination);
  const [district, setDistrict] = useState(reservation.district);
  const [fuelBudget, setFuelBudget] = useState(reservation.fuelBudget || 'งบสำนักงานฯ');

  const [startDate, setStartDate] = useState(reservation.startDate);
  const [startTime, setStartTime] = useState(reservation.startTime);
  const [endDate, setEndDate] = useState(reservation.endDate);
  const [endTime, setEndTime] = useState(reservation.endTime);

  const [requestedVehicleType, setRequestedVehicleType] = useState<VehicleType | 'ANY'>(
    reservation.requestedVehicleType
  );
  const [urgency, setUrgency] = useState<UrgencyLevel>(reservation.urgency);
  const [officialDocNumber, setOfficialDocNumber] = useState(reservation.officialDocNumber || '');

  // Vehicle Allocation Fields (for Fleet Admin)
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    reservation.vehicleId || (vehicles[0]?.id || '')
  );
  const [selectedDriverId, setSelectedDriverId] = useState<string>(
    reservation.driverId || (drivers[0]?.id || '')
  );

  // Passengers
  const [passengerCount, setPassengerCount] = useState<number>(reservation.passengerCount || 1);
  const [passengerListStr, setPassengerListStr] = useState<string>(
    (reservation.passengerNames || [])
      .filter(n => n !== reservation.requester.name)
      .join('\n')
  );

  // Requester Signature Canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(!!reservation.requesterSignature);
  const [existingSignature, setExistingSignature] = useState(reservation.requesterSignature || '');

  // Admin Signature Canvas
  const adminCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isAdminDrawing, setIsAdminDrawing] = useState(false);
  const [hasAdminSig, setHasAdminSig] = useState(!!reservation.adminSignature);
  const [existingAdminSig, setExistingAdminSig] = useState(reservation.adminSignature || '');

  // States for Popups
  const [isSaveSuccess, setIsSaveSuccess] = useState(false);
  const [isValidationError, setIsValidationError] = useState(false);

  // Sync when reservation changes or modal opens
  useEffect(() => {
    if (isOpen && reservation) {
      setPurpose(reservation.purpose);
      setDestination(reservation.destination);
      setDistrict(reservation.district);
      setFuelBudget(reservation.fuelBudget || 'งบสำนักงานฯ');
      setStartDate(reservation.startDate);
      setStartTime(reservation.startTime);
      setEndDate(reservation.endDate);
      setEndTime(reservation.endTime);
      setRequestedVehicleType(reservation.requestedVehicleType);
      setUrgency(reservation.urgency);
      setOfficialDocNumber(reservation.officialDocNumber || '');
      setSelectedVehicleId(reservation.vehicleId || (vehicles[0]?.id || ''));
      setSelectedDriverId(reservation.driverId || (drivers[0]?.id || ''));
      setPassengerCount(reservation.passengerCount || 1);
      setPassengerListStr(
        (reservation.passengerNames || [])
          .filter(n => n !== reservation.requester.name)
          .join('\n')
      );
      setExistingSignature(reservation.requesterSignature || '');
      setHasSignature(!!reservation.requesterSignature);
      setExistingAdminSig(reservation.adminSignature || '');
      setHasAdminSig(!!reservation.adminSignature);
      setIsSaveSuccess(false);
      setIsValidationError(false);
    }
  }, [isOpen, reservation, vehicles, drivers]);

  if (!isOpen) return null;

  // Formatting Thai date for top display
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
    setExistingSignature(''); // override existing if drawing new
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
    ctx.strokeStyle = '#0f172a';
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
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setExistingSignature('');
    setHasSignature(false);
  };

  // Admin Canvas Drawing Handlers
  const startAdminDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if ('touches' in e && e.cancelable) e.preventDefault();
    const canvas = adminCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsAdminDrawing(true);
    setHasAdminSig(true);
    setExistingAdminSig('');
  };

  const drawAdmin = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isAdminDrawing) return;
    if ('touches' in e && e.cancelable) e.preventDefault();
    const canvas = adminCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasPos(e);
    ctx.lineTo(x, y);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };

  const stopAdminDrawing = () => {
    setIsAdminDrawing(false);
  };

  const clearAdminSignature = () => {
    const canvas = adminCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setExistingAdminSig('');
    setHasAdminSig(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purpose.trim() || !destination.trim()) {
      setIsValidationError(true);
      return;
    }

    const rawList = passengerListStr
      .split(/[\n,]+/)
      .map(s => s.trim())
      .filter(Boolean);

    const passengerNames =
      rawList.length > 0
        ? [reservation.requester.name, ...rawList]
        : [reservation.requester.name];
    const finalPassengerCount = Math.max(passengerCount, passengerNames.length);

    let signatureDataUrl = existingSignature;
    if (!existingSignature && hasSignature && canvasRef.current) {
      signatureDataUrl = canvasRef.current.toDataURL('image/png');
    }

    let adminSigDataUrl = existingAdminSig;
    if (!existingAdminSig && hasAdminSig && adminCanvasRef.current) {
      adminSigDataUrl = adminCanvasRef.current.toDataURL('image/png');
    }

    const isAllocationScope = isFleetAdmin || !!reservation.vehicleId || reservation.status === 'PENDING_DIRECTOR';

    updateReservation(reservation.id, {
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
      ...(isAllocationScope ? {
        vehicleId: selectedVehicleId || undefined,
        driverId: selectedDriverId || undefined,
        adminSignature: adminSigDataUrl || undefined,
        adminName: reservation.adminName || currentUser.name,
        adminPosition: reservation.adminPosition || currentUser.position,
      } : {}),
    });

    setIsSaveSuccess(true);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/80 backdrop-blur-sm overflow-y-auto">
        {/* Success Popup View */}
        {isSaveSuccess ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-white w-full max-w-sm rounded-3xl shadow-2xl border border-slate-100 p-6 sm:p-8 text-center space-y-4 my-auto relative"
          >
            <div className="flex justify-center -mt-2">
              <img
                src="https://i.postimg.cc/sXxrBnQw/s-ng-sare-c.gif"
                alt="บันทึกการแก้ไขแล้ว"
                className="w-52 sm:w-60 h-auto object-contain pointer-events-none select-none"
              />
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-[#006838] tracking-tight">
              บันทึกการแก้ไขสำเร็จ!
            </h2>

            <div className="text-slate-800 text-sm sm:text-base font-semibold leading-snug">
              <p>ระบบได้อัปเดตข้อมูลคำขอใช้รถยนต์เรียบร้อยแล้ว</p>
            </div>

            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setIsSaveSuccess(false);
                  onClose();
                }}
                className="w-36 py-2.5 rounded-xl bg-[#0d9f58] hover:bg-[#0b8a4d] text-white font-extrabold text-base shadow-md transition transform active:scale-95 cursor-pointer"
              >
                ตกลง
              </button>
            </div>
          </motion.div>
        ) : isValidationError ? (
          /* Validation Error Popup */
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-white w-full max-w-sm rounded-3xl shadow-2xl border border-slate-100 p-6 sm:p-8 text-center space-y-4 my-auto relative"
          >
            <div className="flex justify-center -mt-2">
              <img
                src="https://i.postimg.cc/DzBhwVZY/s-ng-mi-sare-c.gif"
                alt="กรอกข้อมูลไม่ครบถ้วน"
                className="w-52 sm:w-60 h-auto object-contain pointer-events-none select-none"
              />
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-[#e31b23] tracking-tight">
              ไม่สามารถบันทึกได้
            </h2>

            <div className="text-slate-800 text-base font-bold leading-snug">
              <p>กรุณากรอกข้อมูลสำคัญให้ครบถ้วน</p>
              <p className="text-xs text-slate-500 font-normal mt-1">(วัตถุประสงค์ และ สถานที่เดินทาง)</p>
            </div>

            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => setIsValidationError(false)}
                className="w-36 py-2.5 rounded-xl bg-[#e5a928] hover:bg-[#d4991f] text-white font-extrabold text-base shadow-md transition transform active:scale-95 cursor-pointer"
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
            {/* Header Banner */}
            <div className="bg-amber-600 text-white p-5 sm:p-6 relative border-b border-amber-700">
              <button
                onClick={onClose}
                type="button"
                className="absolute top-4 right-4 text-amber-100 hover:text-white p-2 rounded-xl hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center space-y-1 pr-6 pl-2">
                <div className="inline-flex items-center gap-2 bg-amber-800/60 px-3 py-1 rounded-full text-xs font-bold text-amber-100 mb-1">
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>แก้ไขข้อมูลคำขอใช้รถยนต์</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  แบบฟอร์มขอใช้รถยนต์ สำนักงานคุมประพฤติ จ.สกลนคร
                </h2>
              </div>

              <div className="flex items-center justify-between mt-3 pt-2 border-t border-amber-500/50 text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-white text-amber-900 font-extrabold shadow-xs text-[11px]">
                  แก้ไขข้อมูล
                </span>
                <div className="text-amber-100 font-medium">
                  วันที่ <span className="font-bold text-white">{todayThai}</span>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-5 sm:p-7 space-y-5 max-h-[78vh] overflow-y-auto">
              
              {/* Info Notice */}
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs text-amber-900">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                    <Edit3 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">
                      ผู้ขอ: {reservation.requester.name} ({reservation.requester.division})
                    </div>
                    <div className="text-[11px] text-amber-800">
                      ท่านกำลังแก้ไขข้อมูลรายละเอียดคำขอในแบบฟอร์ม
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 1: Requester Name, Position & Division (Locked) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                    <span>ชื่อผู้ขออนุญาต</span>
                    <span className="text-slate-400 text-[10px] font-semibold flex items-center gap-0.5">
                      <Lock className="w-3 h-3 text-slate-400" /> ล็อค
                    </span>
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={reservation.requester.name}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-800 text-xs sm:text-sm font-bold cursor-not-allowed select-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                    <span>ตำแหน่ง</span>
                    <span className="text-slate-400 text-[10px] font-semibold flex items-center gap-0.5">
                      <Lock className="w-3 h-3 text-slate-400" /> ล็อค
                    </span>
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={reservation.requester.position}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-800 text-xs sm:text-sm font-bold cursor-not-allowed select-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                    <span>กลุ่มงาน / ฝ่าย</span>
                    <span className="text-slate-400 text-[10px] font-semibold flex items-center gap-0.5">
                      <Lock className="w-3 h-3 text-slate-400" /> ล็อค
                    </span>
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={reservation.requester.division}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-800 text-xs sm:text-sm font-bold cursor-not-allowed select-none"
                  />
                </div>
              </div>

              {/* Row 2: Purpose */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  วัตถุประสงค์ในการขอใช้รถยนต์ <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <FileText className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <textarea
                    required
                    rows={2}
                    value={purpose}
                    onChange={e => setPurpose(e.target.value)}
                    placeholder="ระบุวัตถุประสงค์ เช่น ไปติดต่อราชการศาลจังหวัดสกลนคร..."
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 text-sm font-medium transition outline-none"
                  />
                </div>
              </div>

              {/* Row 3: Destination & District */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    สถานที่ไปปฏิบัติราชการ <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={destination}
                      onChange={e => setDestination(e.target.value)}
                      placeholder="เช่น ศาลจังหวัดสกลนคร, ที่ทำการปกครอง..."
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 text-sm font-medium transition outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Fuel Budget */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  งบประมาณค่าน้ำมันเชื้อเพลิง
                </label>
                <input
                  type="text"
                  value={fuelBudget}
                  onChange={e => setFuelBudget(e.target.value)}
                  placeholder="ระบุงบประมาณค่าน้ำมันเชื้อเพลิง (เช่น งบสำนักงานฯ, งบโครงการ...)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 text-sm font-medium transition outline-none"
                />
              </div>

              {/* Dates & Times */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="font-bold text-slate-800 text-xs flex items-center gap-1.5 border-b border-slate-200 pb-2">
                  <Calendar className="w-4 h-4 text-amber-600" />
                  <span>วันและเวลาเดินทาง (ไป-กลับ)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      วันเดินทางไป
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={e => setStartDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-amber-500 text-xs font-medium bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      เวลาเดินทางไป
                    </label>
                    <input
                      type="time"
                      value={startTime}
                      onChange={e => setStartTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-amber-500 text-xs font-medium bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      วันเดินทางกลับ
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={e => setEndDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-amber-500 text-xs font-medium bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      เวลาเดินทางกลับ
                    </label>
                    <input
                      type="time"
                      value={endTime}
                      onChange={e => setEndTime(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-amber-500 text-xs font-medium bg-white"
                    />
                  </div>
                </div>
              </div>



              {/* Passengers Count */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  จำนวนผู้ร่วมเดินทาง (คน)
                </label>
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={passengerCount}
                  onChange={e => setPassengerCount(parseInt(e.target.value) || 1)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-amber-500 text-xs font-medium bg-white"
                />
              </div>

              {/* Passenger List String */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  รายชื่อผู้ร่วมเดินทางเพิ่มเติม (คั่นด้วยบรรทัดใหม่ หรือ เครื่องหมายจุลภาค)
                </label>
                <textarea
                  rows={2}
                  value={passengerListStr}
                  onChange={e => setPassengerListStr(e.target.value)}
                  placeholder="เช่น นายกิตติศักดิ์ มีสุข&#10;นางสาวสุภาภรณ์ วงศ์สว่าง"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-amber-500 text-xs font-medium bg-white"
                />
              </div>

              {/* Signature Canvas */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">
                    ลายมือชื่อผู้ขออนุญาต (สำหรับแบบฟอร์มเอกสาร)
                  </label>
                  {hasSignature && (
                    <button
                      type="button"
                      onClick={clearSignature}
                      className="text-xs text-rose-600 hover:text-rose-700 flex items-center gap-1 font-semibold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> ล้างลายเซ็น
                    </button>
                  )}
                </div>

                {existingSignature ? (
                  <div className="relative border border-slate-300 bg-white rounded-xl p-3 flex flex-col items-center justify-center">
                    <img
                      src={existingSignature}
                      alt="ลายเซ็นเดิม"
                      className="h-20 object-contain"
                    />
                    <div className="text-[11px] text-slate-500 mt-1">ลายเซ็นที่มีอยู่แล้ว</div>
                  </div>
                ) : (
                  <div className="relative border border-slate-300 bg-white rounded-xl overflow-hidden touch-none hover:border-amber-500 transition">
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
                      className="w-full h-44 sm:h-52 cursor-crosshair select-none block"
                    />
                    {!hasSignature && (
                      <div className="absolute inset-0 pointer-events-none flex items-center justify-center text-slate-400 text-xs sm:text-sm font-medium italic">
                        ✍️ เซ็นชื่อตรงนี้ด้วยเมาส์หรือนิ้วสัมผัส
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Fleet Allocation Section (Vehicle, Driver, Fuel Budget, Admin Signature) */}
              {(isFleetAdmin || !!reservation.vehicleId || reservation.status === 'PENDING_DIRECTOR') && (
                <div className="p-4 sm:p-5 rounded-2xl bg-sky-50/80 border border-sky-200 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between border-b border-sky-200 pb-2">
                    <div className="flex items-center gap-2">
                      <Car className="w-4.5 h-4.5 text-sky-700" />
                      <span className="text-xs font-bold text-sky-950">
                        🚘 การจัดสรรยานพาหนะ พนักงานขับรถ และงบประมาณ (สำหรับผู้จัดรถ / หัวหน้าฝ่ายบริหาร)
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Vehicle Selection */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        🚗 ยานพาหนะ / ทะเบียนรถยนต์:
                      </label>
                      <select
                        value={selectedVehicleId}
                        onChange={e => setSelectedVehicleId(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 text-xs font-semibold bg-white text-slate-900"
                      >
                        {vehicles.map(v => (
                          <option key={v.id} value={v.id}>
                            {v.name} - {v.licensePlate} ({v.type})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Driver Selection */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        👨‍✈️ พนักงานขับรถยนต์:
                      </label>
                      <select
                        value={selectedDriverId}
                        onChange={e => setSelectedDriverId(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 text-xs font-semibold bg-white text-slate-900"
                      >
                        {drivers.map(d => (
                          <option key={d.id} value={d.id}>
                            {d.name} ({d.phone})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Fuel Budget */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      ⛽ หมวดค่าน้ำมันเชื้อเพลิง / งบประมาณที่ใช้:
                    </label>
                    <select
                      value={fuelBudget}
                      onChange={e => setFuelBudget(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 focus:border-sky-500 text-xs font-semibold bg-white text-slate-900"
                    >
                      <option value="งบสำนักงานฯ">งบประมาณสำนักงานฯ (ปกติ)</option>
                      <option value="เฝ้าระวัง (jsoc)">งบเฝ้าระวัง (JSOC)</option>
                      <option value="Probation Support">งบProbation Support</option>
                      <option value="กิจกรรมใจพร้อม">งบกิจกรรมใจพร้อม</option>
                      <option value="กิจกรรมน้อง-พี่">งบกิจกรรมน้อง-พี่</option>
                      <option value="กิจกรรมเสพซ้ำ">งบกิจกรรมเสพซ้ำ</option>
                      <option value="กิจกรรมรู้...รัก">งบกิจกรรมรู้...รัก</option>
                    </select>
                  </div>

                  {/* Admin Signature */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800">
                        ✍️ ลายมือชื่อผู้จัดรถ (หัวหน้าฝ่ายบริหารงานทั่วไป / เจ้าหน้าที่จัดรถ)
                      </label>
                      {hasAdminSig && (
                        <button
                          type="button"
                          onClick={clearAdminSignature}
                          className="text-xs text-rose-600 hover:text-rose-700 flex items-center gap-1 font-semibold cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> ล้างลายเซ็นผู้จัดรถ
                        </button>
                      )}
                    </div>

                    {existingAdminSig ? (
                      <div className="relative border border-slate-300 bg-white rounded-xl p-2.5 flex flex-col items-center justify-center">
                        <img
                          src={existingAdminSig}
                          alt="ลายเซ็นผู้จัดรถเดิม"
                          className="h-16 object-contain"
                        />
                        <div className="text-[10px] text-slate-500 mt-1">ลายมือชื่อผู้จัดรถที่บันทึกไว้ในเอกสาร</div>
                      </div>
                    ) : (
                      <div className="relative border border-slate-300 bg-white rounded-xl overflow-hidden touch-none hover:border-sky-500 transition">
                        <canvas
                          ref={adminCanvasRef}
                          width={900}
                          height={220}
                          onMouseDown={startAdminDrawing}
                          onMouseMove={drawAdmin}
                          onMouseUp={stopAdminDrawing}
                          onMouseLeave={stopAdminDrawing}
                          onTouchStart={startAdminDrawing}
                          onTouchMove={drawAdmin}
                          onTouchEnd={stopAdminDrawing}
                          className="w-full h-36 cursor-crosshair select-none block"
                        />
                        {!hasAdminSig && (
                          <div className="absolute inset-0 pointer-events-none flex items-center justify-center text-slate-400 text-xs font-medium italic">
                            ✍️ เซ็นชื่อผู้จัดรถตรงนี้ด้วยเมาส์หรือนิ้วสัมผัส
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 active:scale-95 text-white font-extrabold text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>บันทึกการแก้ไข</span>
                </button>
              </div>

            </form>
          </motion.div>
        )}
      </div>
    </AnimatePresence>
  );
};
