import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Reservation } from '../types';
import { StatusBadge, UrgencyBadge } from './StatusBadge';
import {
  X,
  User,
  Calendar,
  Clock,
  MapPin,
  FileText,
  Users,
  Car,
  UserCheck,
  CheckCircle2,
  XCircle,
  PlayCircle,
  Flag,
  Send,
  Printer,
  ChevronRight,
  AlertCircle,
  Lock,
  RotateCcw,
  PenTool,
  Edit3,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { EditRequestModal } from './EditRequestModal';

interface ReservationDetailModalProps {
  reservationId: string | null;
  onClose: () => void;
  onPrintDoc: (res: Reservation) => void;
  isInline?: boolean;
}

interface SignaturePadProps {
  label: string;
  subLabel?: string;
  onChange: (base64: string) => void;
}

const SignaturePad: React.FC<SignaturePadProps> = ({ label, subLabel, onChange }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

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

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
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

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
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
    onChange(canvas.toDataURL('image/png'));
  };

  const stopDrawing = () => {
    if (isDrawing && canvasRef.current) {
      onChange(canvasRef.current.toDataURL('image/png'));
    }
    setIsDrawing(false);
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
    onChange('');
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <label className="text-slate-800 font-bold flex items-center gap-1.5">
          <PenTool className="w-4 h-4 text-amber-600" />
          <span>{label}</span>
          {subLabel && <span className="text-amber-700 text-[11px] font-normal">{subLabel}</span>}
        </label>
        {hasSignature && (
          <button
            type="button"
            onClick={clearSignature}
            className="text-amber-700 hover:text-amber-800 text-xs font-semibold flex items-center gap-1 underline cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            ล้างลายมือชื่อ
          </button>
        )}
      </div>

      <div className="relative rounded-2xl bg-white border-2 border-dashed border-slate-300 hover:border-amber-500 transition overflow-hidden shadow-sm">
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
          className="w-full h-40 sm:h-48 touch-none cursor-crosshair bg-white block select-none"
        />
        {!hasSignature && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center text-slate-400 text-xs sm:text-sm font-medium italic">
            ✍️ วาดลายมือชื่อของท่านตรงนี้ (ด้วยเมาส์หรือนิ้วสัมผัส)
          </div>
        )}
      </div>
    </div>
  );
};

const formatThaiDateStr = (dateStr?: string) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('th-TH', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return dateStr;
  }
};

export const ReservationDetailModal: React.FC<ReservationDetailModalProps> = ({
  reservationId,
  onClose,
  onPrintDoc,
  isInline = false,
}) => {
  const {
    reservations,
    vehicles,
    drivers,
    currentUser,
    approveByHead,
    assignVehicleAndDriver,
    approveByDirector,
    rejectReservation,
    startTrip,
    completeTrip,
    cancelReservation,
  } = useApp();

  const [approvalNote, setApprovalNote] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  // Edit modal & Denied modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeniedModal, setShowDeniedModal] = useState(false);
  const [deniedMessage, setDeniedMessage] = useState('');

  // Allocation Edit modal state (for PENDING_DIRECTOR step)
  const [showEditAllocationModal, setShowEditAllocationModal] = useState(false);
  const [editVehicleId, setEditVehicleId] = useState('');
  const [editDriverId, setEditDriverId] = useState('');
  const [editFuelBudget, setEditFuelBudget] = useState('งบสำนักงานฯ');
  const [editAdminSig, setEditAdminSig] = useState('');
  const [editNote, setEditNote] = useState('');

  // Print Document loading progress state
  const [isPrintingProgressOpen, setIsPrintingProgressOpen] = useState(false);
  const [printProgress, setPrintProgress] = useState(0);

  const handleTriggerPrint = () => {
    if (!reservation) return;
    setIsPrintingProgressOpen(true);
    setPrintProgress(0);

    const startTime = Date.now();
    const duration = 2000; // 2 seconds animation

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(100, Math.floor((elapsed / duration) * 100));
      setPrintProgress(progress);

      if (progress >= 100) {
        clearInterval(interval);
        setTimeout(() => {
          setIsPrintingProgressOpen(false);
          onPrintDoc(reservation);
        }, 300);
      }
    }, 30);
  };

  // Duplicate vehicle modal state
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [conflictDetails, setConflictDetails] = useState<{
    vehicleConflict?: Reservation[];
    driverConflict?: Reservation[];
    chosenVehicleName?: string;
    chosenVehiclePlate?: string;
    chosenDriverName?: string;
    targetVehicleId: string;
    targetDriverId: string;
    targetFuel: string;
  } | null>(null);

  // Driver/Vehicle assignment selection
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [selectedFuelBudget, setSelectedFuelBudget] = useState('งบสำนักงานฯ');

  // Signatures for approval stages
  const [headSig, setHeadSig] = useState('');
  const [adminSig, setAdminSig] = useState('');
  const [directorSig, setDirectorSig] = useState('');

  // Director approval positions & custom title for Acting Director
  const [directorSignerName, setDirectorSignerName] = useState('');
  const [directorPositionOption, setDirectorPositionOption] = useState<string>('DIRECTOR');
  const [customDirectorPos, setCustomDirectorPos] = useState('');

  // Trip start/end mileage input
  const [startOdometer, setStartOdometer] = useState<number>(100000);
  const [endOdometer, setEndOdometer] = useState<number>(100100);
  const [fuelExpenseVal, setFuelExpenseVal] = useState<number>(500);

  const reservation = reservations.find(r => r.id === reservationId);

  useEffect(() => {
    if (currentUser) {
      setDirectorSignerName(currentUser.name);
    }
  }, [currentUser]);

  useEffect(() => {
    if (reservation) {
      setSelectedVehicleId(reservation.vehicleId || (vehicles.length > 0 ? vehicles[0].id : ''));
      setSelectedDriverId(reservation.driverId || (drivers.length > 0 ? drivers[0].id : ''));
      setSelectedFuelBudget(reservation.fuelBudget || 'งบสำนักงานฯ');
    }
  }, [reservation?.id, reservation?.vehicleId, reservation?.driverId, reservation?.fuelBudget, vehicles, drivers]);

  const handleOpenEditAllocation = () => {
    if (!reservation || !currentUser) return;

    const isFleetAdmin =
      currentUser.division === 'ฝ่ายบริหารงานทั่วไป' ||
      currentUser.id === 'u-8' ||
      currentUser.role === 'ADMIN' ||
      currentUser.isHeadOfDivision ||
      currentUser.role === 'HEAD';

    if (!isFleetAdmin) {
      setDeniedMessage(
        'การแก้ไขข้อมูลการจัดรถยนต์และพนักงานขับรถในขั้นตอนรอ ผอ. อนุมัติ สงวนสิทธิ์เฉพาะหัวหน้าฝ่ายบริหารงานทั่วไป (ผู้จัดรถ) เท่านั้น'
      );
      setShowDeniedModal(true);
      return;
    }

    setEditVehicleId(reservation.vehicleId || selectedVehicleId || vehicles[0]?.id || '');
    setEditDriverId(reservation.driverId || selectedDriverId || drivers[0]?.id || '');
    setEditFuelBudget(reservation.fuelBudget || selectedFuelBudget || 'งบสำนักงานฯ');
    setEditAdminSig(reservation.adminSignature || '');
    setEditNote('');
    setShowEditAllocationModal(true);
  };

  if (!reservationId || !reservation) return null;

  const assignedVehicle = vehicles.find(v => v.id === reservation.vehicleId);
  const assignedDriver = drivers.find(d => d.id === reservation.driverId);

  const handleHeadApprove = () => {
    approveByHead(
      reservation.id,
      approvalNote || 'เห็นชอบตามเสนอ',
      headSig,
      currentUser.name,
      currentUser.position
    );
    setApprovalNote('');
    setHeadSig('');
  };

  const isVehicleBookedOnDate = (vId: string) => {
    if (!reservation || !vId) return false;
    return reservations.some(r =>
      r.id !== reservation.id &&
      r.vehicleId === vId &&
      r.status !== 'REJECTED' &&
      r.status !== 'CANCELLED' &&
      (reservation.startDate <= r.endDate && reservation.endDate >= r.startDate)
    );
  };

  const isDriverBookedOnDate = (dId: string) => {
    if (!reservation || !dId) return false;
    return reservations.some(r =>
      r.id !== reservation.id &&
      r.driverId === dId &&
      r.status !== 'REJECTED' &&
      r.status !== 'CANCELLED' &&
      (reservation.startDate <= r.endDate && reservation.endDate >= r.startDate)
    );
  };

  const confirmAssignment = (vId: string, dId: string, fuel: string) => {
    assignVehicleAndDriver(reservation.id, vId, dId, approvalNote, fuel, adminSig);
    setApprovalNote('');
    setAdminSig('');
    setShowDuplicateModal(false);
    setConflictDetails(null);
  };

  const handleAssignVehicleDriver = () => {
    const vId = selectedVehicleId || vehicles[0]?.id || '';
    const dId = selectedDriverId || drivers[0]?.id || '';
    const fuel = selectedFuelBudget || reservation.fuelBudget || 'งบสำนักงานฯ';

    // Find conflicting reservations for vehicle & driver
    const vehicleConflicts = reservations.filter(r => {
      if (r.id === reservation.id) return false;
      if (r.status === 'REJECTED' || r.status === 'CANCELLED') return false;
      if (r.vehicleId !== vId) return false;
      return (reservation.startDate <= r.endDate && reservation.endDate >= r.startDate);
    });

    const driverConflicts = reservations.filter(r => {
      if (r.id === reservation.id) return false;
      if (r.status === 'REJECTED' || r.status === 'CANCELLED') return false;
      if (r.driverId !== dId) return false;
      return (reservation.startDate <= r.endDate && reservation.endDate >= r.startDate);
    });

    if (vehicleConflicts.length > 0 || driverConflicts.length > 0) {
      const chosenV = vehicles.find(v => v.id === vId);
      const chosenD = drivers.find(d => d.id === dId);
      setConflictDetails({
        vehicleConflict: vehicleConflicts,
        driverConflict: driverConflicts,
        chosenVehicleName: chosenV?.name,
        chosenVehiclePlate: chosenV?.licensePlate,
        chosenDriverName: chosenD?.name,
        targetVehicleId: vId,
        targetDriverId: dId,
        targetFuel: fuel,
      });
      setShowDuplicateModal(true);
      return;
    }

    confirmAssignment(vId, dId, fuel);
  };

  const handleDirectorApprove = () => {
    let finalPos = 'ผู้อำนวยการสำนักงานคุมประพฤติจังหวัดสกลนคร';
    if (directorPositionOption === 'DIRECTOR') {
      finalPos = 'ผู้อำนวยการสำนักงานคุมประพฤติจังหวัดสกลนคร';
    } else if (directorPositionOption === 'ACTING_FOR') {
      finalPos = 'ปฏิบัติราชการแทน ผู้อำนวยการสำนักงานคุมประพฤติจังหวัดสกลนคร';
    } else if (directorPositionOption === 'ACTING_REP') {
      finalPos = 'รักษาการแทน ผู้อำนวยการสำนักงานคุมประพฤติจังหวัดสกลนคร';
    } else if (directorPositionOption === 'ACTING_IN') {
      finalPos = 'รักษาการในตำแหน่ง ผู้อำนวยการสำนักงานคุมประพฤติจังหวัดสกลนคร';
    } else if (directorPositionOption === 'CUSTOM') {
      finalPos = customDirectorPos.trim() || 'ผู้อำนวยการสำนักงานคุมประพฤติจังหวัดสกลนคร';
    }

    const finalName = directorSignerName.trim() || currentUser?.name || 'นายอนุมัติ เที่ยงธรรม';

    approveByDirector(
      reservation.id,
      approvalNote || 'อนุมัติให้ใช้รถยนต์ราชการได้ตามเสนอ',
      directorSig,
      finalPos,
      finalName
    );
    setApprovalNote('');
    setDirectorSig('');
  };

  const canUserCancelThisReservation = () => {
    if (!reservation || !currentUser) return false;
    // หากผู้อำนวยการอนุมัติแล้ว หรือจบภารกิจแล้ว ไม่อนุญาตให้ยกเลิก
    if (['REJECTED', 'CANCELLED', 'COMPLETED', 'APPROVED', 'IN_PROGRESS'].includes(reservation.status)) return false;
    if (reservation.directorApprovedAt) return false;

    // Admin can cancel if not yet approved by director
    if (currentUser.role === 'ADMIN') return true;

    // 1. ขั้นตอนที่ 1: รอหัวหน้ากลุ่มพิจารณา (PENDING_HEAD) -> ผู้ขอ (requester) สามารถกดยกเลิกได้
    if (reservation.status === 'PENDING_HEAD') {
      const isRequester =
        currentUser.id === reservation.requester.id ||
        currentUser.name === reservation.requester.name;
      const isHead =
        currentUser.role === 'HEAD' ||
        currentUser.isHeadOfDivision ||
        currentUser.division === reservation.requester.division;
      return isRequester || isHead;
    }

    // 2. ขั้นตอนที่ 2: รอจัดรถ (PENDING_ASSIGNMENT) -> หัวหน้ากลุ่ม (Head of Division) มีอำนาจกดยกเลิก
    if (reservation.status === 'PENDING_ASSIGNMENT') {
      const isHead =
        currentUser.role === 'HEAD' ||
        currentUser.isHeadOfDivision ||
        currentUser.division === reservation.requester.division;
      return isHead;
    }

    // 3. ขั้นตอนที่ 3: รอผอ.อนุมัติ (PENDING_DIRECTOR) -> หัวหน้าฝ่ายบริหารงานทั่วไป (ผู้จัดรถ) มีอำนาจกดยกเลิก
    if (reservation.status === 'PENDING_DIRECTOR') {
      const isFleetAdmin =
        currentUser.division === 'ฝ่ายบริหารงานทั่วไป' ||
        currentUser.id === 'u-8';
      return isFleetAdmin;
    }

    // สำหรับสถานะอื่นๆ (APPROVED / IN_PROGRESS) -> ผู้ขอ, หัวหน้ากลุ่ม, หรือฝ่ายบริหาร
    if (['APPROVED', 'IN_PROGRESS'].includes(reservation.status)) {
      const isRequester =
        currentUser.id === reservation.requester.id ||
        currentUser.name === reservation.requester.name;
      const isHead =
        currentUser.role === 'HEAD' ||
        currentUser.division === reservation.requester.division;
      const isFleetAdmin =
        currentUser.division === 'ฝ่ายบริหารงานทั่วไป' ||
        currentUser.id === 'u-8';
      return isRequester || isHead || isFleetAdmin;
    }

    return false;
  };

  const isHeadUser =
    currentUser?.role === 'HEAD' ||
    currentUser?.isHeadOfDivision ||
    currentUser?.role === 'ADMIN' ||
    (currentUser?.division && reservation?.requester?.division && currentUser.division === reservation.requester.division && currentUser.role !== 'STAFF' && currentUser.role !== 'DRIVER');

  const isFleetAdmin =
    currentUser?.division === 'ฝ่ายบริหารงานทั่วไป' ||
    currentUser?.id === 'u-8' ||
    currentUser?.role === 'ADMIN';

  const handleCancelClick = (reasonText?: string) => {
    if (!reservation) return;
    cancelReservation(reservation.id, reasonText || 'ยกเลิกรายการโดยผู้มีสิทธิ์');
    setShowCancelModal(true);
  };

  const handleEditRequest = () => {
    if (!reservation || !currentUser) return;

    // Head, Admin, FleetAdmin can always edit request details & allocation
    if (isHeadUser || isFleetAdmin) {
      setShowEditModal(true);
      return;
    }

    // Requester can edit in PENDING_HEAD
    if (reservation.status === 'PENDING_HEAD') {
      const isRequester =
        currentUser.id === reservation.requester.id ||
        currentUser.name === reservation.requester.name;
      if (isRequester) {
        setShowEditModal(true);
        return;
      }
    }

    setDeniedMessage('สิทธิ์การแก้ไขข้อมูลสงวนสิทธิ์เฉพาะหัวหน้ากลุ่มงาน/ผู้จัดรถ/ผู้ดูแลระบบ หรือผู้ยื่นคำขอในขั้นตอนแรกเท่านั้น');
    setShowDeniedModal(true);
  };

  const handleReject = () => {
    if (!rejectReason.trim()) return;
    rejectReservation(reservation.id, rejectReason);
    setRejectReason('');
    setShowRejectInput(false);
  };

  const handleStartTripSubmit = () => {
    startTrip(reservation.id, startOdometer || assignedVehicle?.currentMileage || 120000, approvalNote);
  };

  const handleCompleteTripSubmit = () => {
    completeTrip(reservation.id, endOdometer, fuelExpenseVal, approvalNote);
  };

  const detailCard = (
    <div className={`bg-white w-full rounded-3xl shadow-xl border border-slate-200 overflow-hidden ${isInline ? '' : 'my-8'}`}>
      {/* Header */}
      <div className="bg-royal-gradient text-white p-5 sm:p-6 flex items-center justify-between border-b border-navy-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gold-500/20 text-gold-300 border border-gold-500/30 flex items-center justify-center shrink-0">
            <Car className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <UrgencyBadge urgency={reservation.urgency} />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white mt-0.5">
              {reservation.destination}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isHeadUser || isFleetAdmin || (reservation.status === 'PENDING_HEAD' && (currentUser?.id === reservation.requester.id || currentUser?.name === reservation.requester.name)) ? (
            <button
              onClick={handleEditRequest}
              className="px-3.5 py-1.5 rounded-full bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 transition shadow-sm cursor-pointer"
              title="แก้ไขรายละเอียดคำขอใช้รถยนต์และการจัดสรรรถ"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>แก้ไข</span>
            </button>
          ) : (
            <button
              onClick={handleTriggerPrint}
              className="px-3.5 py-1.5 rounded-full bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 transition shadow-sm cursor-pointer"
              title="พิมพ์ใบขออนุญาตใช้รถยนต์ราชการ"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>พิมพ์เอกสาร</span>
            </button>
          )}
          <button
            onClick={onClose}
            className="text-paper-dim hover:text-white p-2 rounded-xl hover:bg-white/10 transition cursor-pointer"
            title="ปิด"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className={`p-5 sm:p-6 space-y-6 ${isInline ? '' : 'max-h-[82vh] overflow-y-auto'}`}>
        
        {/* Top Status & Overview Banner */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs text-slate-500 block mb-1">สถานะปัจจุบัน</span>
                <StatusBadge status={reservation.status} size="lg" />
              </div>

              <div className="flex items-center gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px]">วัน-เวลา เดินทางไป</span>
                  <span className="font-bold text-slate-900">
                    {new Date(reservation.startDate).toLocaleDateString('th-TH')} ({reservation.startTime} น.)
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300" />
                <div>
                  <span className="text-slate-400 block text-[10px]">วัน-เวลา เดินทางกลับ</span>
                  <span className="font-bold text-slate-900">
                    {new Date(reservation.endDate).toLocaleDateString('th-TH')} ({reservation.endTime} น.)
                  </span>
                </div>
              </div>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Left Column: Purpose & Requester */}
              <div className="space-y-4">
                
                {/* Requester */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2">
                  <h4 className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-blue-600" />
                    ข้อมูลผู้ขอใช้รถยนต์
                  </h4>
                  <div className="flex items-center gap-3">
                    <img
                      src={reservation.requester.avatar}
                      alt={reservation.requester.name}
                      className="w-10 h-10 rounded-full object-cover ring-2 ring-slate-200"
                    />
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {reservation.requester.name}
                      </div>
                      <div className="text-xs text-slate-600">
                        {reservation.requester.position} ({reservation.requester.division})
                      </div>
                      <div className="text-[11px] text-slate-400">
                        📞 {reservation.requester.phone} | {reservation.requester.email}
                      </div>
                      {reservation.requesterSignature && (
                        <div className="mt-2 pt-2 border-t border-slate-100 flex items-center gap-2">
                          <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            ✓ ข้อมูลและคำขอผ่านการยืนยันตัวตนของผู้ขอแล้ว
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Mission Details */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
                  <h4 className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-blue-600" />
                    รายละเอียดภารกิจ
                  </h4>
                  <div>
                    <span className="text-xs font-semibold text-slate-600 block">วัตถุประสงค์:</span>
                    <p className="text-xs text-slate-900 bg-slate-50 p-2.5 rounded-xl border border-slate-100 mt-1 leading-relaxed">
                      {reservation.purpose}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-600 block">สถานที่ราชการ:</span>
                    <p className="text-xs text-slate-900 font-bold flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-rose-500" />
                      {reservation.destination} ({reservation.district})
                    </p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-600 block">
                      ผู้ร่วมเดินทาง ({reservation.passengerCount} ท่าน):
                    </span>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {reservation.passengerNames.map((pName, i) => (
                        <span
                          key={i}
                          className="px-2 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700"
                        >
                          {pName}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-600 block">งบประมาณค่าน้ำมันเชื้อเพลิง:</span>
                    <p className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 mt-1 inline-block">
                      {reservation.fuelBudget || 'งบสำนักงานฯ'}
                    </p>
                  </div>
                </div>

              </div>

              {/* Right Column: Assigned Resources & Log */}
              <div className="space-y-4">
                
                {/* Assigned Vehicle & Driver Card */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                      <Car className="w-3.5 h-3.5 text-blue-600" />
                      รถยนต์และพนักงานขับรถที่จัดสรร
                    </h4>
                    {reservation.status === 'PENDING_DIRECTOR' && (
                      <button
                        onClick={handleOpenEditAllocation}
                        className="text-[11px] text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        แก้ไขจัดสรร
                      </button>
                    )}
                  </div>

                  {assignedVehicle ? (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                      <img
                        src={assignedVehicle.image}
                        alt={assignedVehicle.name}
                        className="w-16 h-12 rounded-lg object-contain bg-white border border-slate-200 p-0.5 shrink-0"
                        referrerPolicy="no-referrer"
                        onError={e => {
                          const fallbackId = assignedVehicle.image.includes('1l38rJI1LNh_6uP4yMLM0n4veHhKA06sX')
                            ? '1l38rJI1LNh_6uP4yMLM0n4veHhKA06sX'
                            : '1byqvwkR5K-TVh6ae3fNBqj-dw4MPl3IE';
                          (e.currentTarget as HTMLImageElement).src =
                            `https://drive.google.com/thumbnail?id=${fallbackId}&sz=w1000`;
                        }}
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          {assignedVehicle.name}
                        </div>
                        <div className="text-xs font-extrabold text-blue-700">
                          ทะเบียน: {assignedVehicle.licensePlate}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          เชื้อเพลิง: {assignedVehicle.fuelType} | เลขไมล์สะสม: {assignedVehicle.currentMileage.toLocaleString()} กม.
                        </div>
                        <div className="text-[11px] font-semibold text-emerald-800 mt-1 flex items-center gap-1">
                          <span>หมวดค่าน้ำมัน:</span>
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold border border-emerald-200">
                            {reservation.fuelBudget || 'งบสำนักงานฯ'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                      รอการจัดสรรรถยนต์และพนักงานขับรถ โดยหัวหน้าฝ่ายบริหารงานทั่วไป
                    </div>
                  )}

                  {assignedDriver ? (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                      <img
                        src={assignedDriver.avatar}
                        alt={assignedDriver.name}
                        className="w-9 h-9 rounded-full object-cover ring-2 ring-slate-300"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          {assignedDriver.name}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          พนักงานขับรถยนต์ประจำภารกิจ | 📞 {assignedDriver.phone}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                      รอการจัดพนักงานขับรถ
                    </div>
                  )}

                  {/* Mileage & Fuel summary if completed */}
                  {reservation.status === 'COMPLETED' && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-1">
                      <div className="font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        สรุปการเดินทางปฏิบัติราชการ
                      </div>
                      <div>เลขไมล์ก่อนเดินทาง: {reservation.startMileage?.toLocaleString()} กม.</div>
                      <div>เลขไมล์หลังกลับ: {reservation.endMileage?.toLocaleString()} กม.</div>
                      <div>
                        ระยะทางสุทธิ:{' '}
                        <strong>
                          {((reservation.endMileage || 0) - (reservation.startMileage || 0)).toLocaleString()} กม.
                        </strong>
                      </div>
                      <div>ค่าน้ำมันเชื้อเพลิง: <strong>{reservation.fuelExpense} บาท</strong></div>
                    </div>
                  )}
                </div>

                {/* Audit Approval Logs History */}
                <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
                  <h4 className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                    ประวัติการอนุมัติและบันทึกข้อความ
                  </h4>

                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {reservation.approvalLogs.map(log => (
                      <div key={log.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{log.stepName}</span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(log.timestamp).toLocaleString('th-TH')}
                          </span>
                        </div>
                        <div className="text-slate-600 text-[11px]">
                          โดย: <strong className="text-slate-800">{log.actionBy}</strong> ({log.actionRole})
                        </div>
                        {log.note && (
                          <div className="text-amber-800 bg-amber-50 p-1.5 rounded border border-amber-200/60 text-[11px] italic">
                            "{log.note}"
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>

            {/* Dynamic Interactive Approval Control Box */}
            <div className="p-5 sm:p-6 rounded-2xl bg-white text-slate-900 space-y-4 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-amber-800 uppercase tracking-wider flex items-center gap-2">
                  <Send className="w-4 h-4 text-amber-600" />
                  การดำเนินการอนุมัติและจัดการ (บทบาทปัจจุบัน: {currentUser.name} - {currentUser.position})
                </h3>
              </div>

              {/* ACTION 1: Head Approval */}
              {reservation.status === 'PENDING_HEAD' && (currentUser.role === 'HEAD' || currentUser.role === 'ADMIN') && (
                <div className="space-y-4 bg-slate-50 p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <div className="text-xs text-amber-800 font-bold flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-amber-600" />
                      ส่วนการพิจารณาคำขอของหัวหน้ากลุ่ม/ฝ่าย
                    </div>
                    <span className="text-[10px] text-slate-600 bg-white px-2.5 py-0.5 rounded-full border border-slate-200 font-medium">
                      ขั้นตอนที่ 1/3 (พิจารณาเห็นชอบ)
                    </span>
                  </div>

                  {/* Locked Name and Position fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-700 font-semibold mb-1 flex items-center gap-1">
                        <span>ชื่อผู้พิจารณา (หัวหน้ากลุ่ม/ฝ่าย)</span>
                        <Lock className="w-3 h-3 text-amber-600" />
                        <span className="text-[10px] text-slate-500 font-normal">(ล็อกตามบัญชีผู้ใช้)</span>
                      </label>
                      <input
                        type="text"
                        value={currentUser.name}
                        readOnly
                        disabled
                        className="w-full px-3 py-2 bg-slate-100 text-amber-900 font-bold rounded-xl border border-slate-200 text-xs cursor-not-allowed select-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-700 font-semibold mb-1 flex items-center gap-1">
                        <span>ตำแหน่ง</span>
                        <Lock className="w-3 h-3 text-amber-600" />
                        <span className="text-[10px] text-slate-500 font-normal">(ล็อกตามบัญชีผู้ใช้)</span>
                      </label>
                      <input
                        type="text"
                        value={currentUser.position}
                        readOnly
                        disabled
                        className="w-full px-3 py-2 bg-slate-100 text-amber-900 font-bold rounded-xl border border-slate-200 text-xs cursor-not-allowed select-none"
                      />
                    </div>
                  </div>

                  {/* Digital Signature Pad */}
                  <SignaturePad
                    label="ลงลายมือชื่อผู้พิจารณา (หัวหน้ากลุ่ม/ฝ่าย)"
                    onChange={setHeadSig}
                  />

                  {/* Note input */}
                  <div>
                    <label className="block text-[11px] text-slate-700 font-semibold mb-1">
                      บันทึกข้อความเห็นชอบ / ความเห็น
                    </label>
                    <textarea
                      rows={2}
                      placeholder="บันทึกข้อความเห็นชอบ (เช่น เห็นชอบเพื่อลงพื้นที่ปฏิบัติราชการ)"
                      value={approvalNote}
                      onChange={e => setApprovalNote(e.target.value)}
                      className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      onClick={handleHeadApprove}
                      className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md flex items-center gap-2 transition cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      เห็นชอบคำขอ & ลงนาม
                    </button>
                    <button
                      onClick={() => setShowRejectInput(!showRejectInput)}
                      className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-xs transition cursor-pointer"
                    >
                      ไม่อนุมัติ
                    </button>
                  </div>
                </div>
              )}

              {/* ACTION 2: Vehicle & Driver Assignment */}
              {reservation.status === 'PENDING_ASSIGNMENT' && (currentUser.division === 'ฝ่ายบริหารงานทั่วไป' || currentUser.id === 'u-8' || currentUser.role === 'ADMIN') && (
                <div className="space-y-4 bg-slate-50 p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <div className="text-xs text-sky-900 font-bold flex items-center gap-1.5">
                      <Car className="w-4 h-4 text-sky-600" />
                      <span>ส่วนการจัดสรรยานพาหนะ พนักงานขับรถ และหมวดงบประมาณ</span>
                    </div>
                    <span className="text-[10px] text-slate-600 bg-white px-2.5 py-0.5 rounded-full border border-slate-200 font-medium">
                      ขั้นตอนที่ 2/3 (จัดรถและคนขับ)
                    </span>
                  </div>

                  {/* Vehicle & Driver Select Inputs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Select Vehicle */}
                    <div>
                      <label className="block text-[11px] text-slate-700 font-bold mb-1">
                        🚗 เลือกยานพาหนะ / รถยนต์ราชการ:
                      </label>
                      <select
                        value={selectedVehicleId}
                        onChange={e => setSelectedVehicleId(e.target.value)}
                        className="w-full px-3 py-2 bg-white text-slate-900 font-semibold rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                      >
                        {vehicles.map(v => {
                          const isBooked = isVehicleBookedOnDate(v.id);
                          return (
                            <option key={v.id} value={v.id}>
                              {v.name} - {v.licensePlate} {isBooked ? '⚠️ (มีรายการใช้วันนี้)' : '✅ (ว่าง)'}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    {/* Select Driver */}
                    <div>
                      <label className="block text-[11px] text-slate-700 font-bold mb-1">
                        👨‍✈️ เลือกพนักงานขับรถ:
                      </label>
                      <select
                        value={selectedDriverId}
                        onChange={e => setSelectedDriverId(e.target.value)}
                        className="w-full px-3 py-2 bg-white text-slate-900 font-semibold rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                      >
                        {drivers.map(d => {
                          const isBooked = isDriverBookedOnDate(d.id);
                          return (
                            <option key={d.id} value={d.id}>
                              {d.name} {isBooked ? '⚠️ (ติดภารกิจวันนี้)' : '✅ (พร้อมปฏิบัติงาน)'}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </div>

                  {/* Fuel Budget Category Select */}
                  <div>
                    <label className="block text-[11px] text-slate-700 font-bold mb-1">
                      ⛽ หมวดค่าน้ำมัน / งบประมาณที่ใช้:
                    </label>
                    <select
                      value={selectedFuelBudget}
                      onChange={e => setSelectedFuelBudget(e.target.value)}
                      className="w-full px-3 py-2 bg-white text-slate-900 font-semibold rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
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

                  {/* Digital Signature for Admin Head / Vehicle Allocator */}
                  <SignaturePad
                    label="ลงลายมือชื่อผู้จัดรถ (หัวหน้าฝ่ายบริหารงานทั่วไป / เจ้าหน้าที่จัดรถ)"
                    subLabel="*ลายมือชื่อและวันเวลาจะถูกดึงไปใส่ในแบบฟอร์ม PDF"
                    onChange={setAdminSig}
                  />

                  {/* Note input */}
                  <div>
                    <label className="block text-[11px] text-slate-700 font-semibold mb-1">
                      บันทึกข้อความจัดสรรรถเพิ่มเติม (ถ้ามี)
                    </label>
                    <textarea
                      rows={2}
                      placeholder="ระบุข้อความเพิ่มเติมในการจัดรถ (เช่น จัดรถตู้พร้อมพนักงานขับรถตามที่ขอ)"
                      value={approvalNote}
                      onChange={e => setApprovalNote(e.target.value)}
                      className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      onClick={handleAssignVehicleDriver}
                      className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-md flex items-center gap-2 transition cursor-pointer"
                    >
                      <Car className="w-4 h-4" />
                      ยืนยันการจัดรถและคนขับ (ส่งเรื่องเสนอ ผอ.)
                    </button>
                  </div>
                </div>
              )}

              {/* ACTION 3: Director / Acting Director Final Approval */}
              {reservation.status === 'PENDING_DIRECTOR' && (currentUser.role === 'DIRECTOR' || currentUser.role === 'ADMIN' || currentUser.role === 'HEAD' || currentUser.isHeadOfDivision) && (
                <div className="space-y-4 bg-slate-50 p-5 rounded-2xl border border-slate-200 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between border-b border-slate-200 pb-2 gap-2">
                    <div className="text-xs text-indigo-900 font-extrabold flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-indigo-600" />
                      <span>ผู้อำนวยการ / ผู้ปฏิบัติราชการแทน อนุมัติขั้นสุดท้าย</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900 text-[11px] font-bold border border-indigo-200">
                      ผู้มีอำนาจสั่งใช้รถ
                    </span>
                  </div>

                  {/* Informative info banner for Acting Director / Delegation */}
                  <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-xl text-xs text-blue-900 space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-blue-950">
                      <Info className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>กรณีปฏิบัติราชการแทน หรือ รักษาการแทน ผู้อำนวยการ</span>
                    </div>
                    <p className="text-[11px] text-blue-800 leading-relaxed">
                      ท่านสามารถเลือกสถานะการลงนาม (เช่น ปฏิบัติราชการแทน / รักษาการแทน) และตรวจสอบชื่อผู้ลงนามก่อนกดอนุมัติ ระบบจะนำข้อความตำแหน่งนี้ไปแสดงลงในใบขออนุญาตใช้รถยนต์ราชการ (PDF) โดยอัตโนมัติ
                    </p>
                  </div>

                  {/* Signer Name and Position Input Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-700 font-bold mb-1">
                        ชื่อ-นามสกุล ผู้ลงนามอนุมัติ:
                      </label>
                      <input
                        type="text"
                        value={directorSignerName}
                        onChange={e => setDirectorSignerName(e.target.value)}
                        placeholder="ระบุชื่อผู้ลงนามอนุมัติ"
                        className="w-full px-3 py-2 bg-white text-slate-900 font-bold rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-700 font-bold mb-1">
                        ตำแหน่งผู้สั่งใช้รถ:
                      </label>
                      <select
                        value={directorPositionOption}
                        onChange={e => setDirectorPositionOption(e.target.value)}
                        className="w-full px-3 py-2 bg-white text-slate-900 font-bold rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="DIRECTOR">ผู้อำนวยการสำนักงานคุมประพฤติจังหวัดสกลนคร (ปฏิบัติหน้าที่เอง)</option>
                        <option value="ACTING_FOR">ปฏิบัติราชการแทน ผู้อำนวยการสำนักงานคุมประพฤติจังหวัดสกลนคร</option>
                        <option value="ACTING_REP">รักษาการแทน ผู้อำนวยการสำนักงานคุมประพฤติจังหวัดสกลนคร</option>
                        <option value="ACTING_IN">รักษาการในตำแหน่ง ผู้อำนวยการสำนักงานคุมประพฤติจังหวัดสกลนคร</option>
                        <option value="CUSTOM">ระบุตำแหน่ง / ข้อความอื่น...</option>
                      </select>
                    </div>
                  </div>

                  {directorPositionOption === 'CUSTOM' && (
                    <div>
                      <label className="block text-[11px] text-slate-700 font-bold mb-1">
                        ระบุตำแหน่งผู้สั่งใช้รถเพิ่มเติม:
                      </label>
                      <input
                        type="text"
                        value={customDirectorPos}
                        onChange={e => setCustomDirectorPos(e.target.value)}
                        placeholder="เช่น ปฏิบัติราชการแทน ผู้อำนวยการฯ..."
                        className="w-full px-3 py-2 bg-white text-slate-900 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] text-slate-700 font-semibold mb-1">
                      บันทึกข้อความอนุมัติ / คำสั่งการ
                    </label>
                    <textarea
                      rows={2}
                      placeholder="บันทึกข้อความอนุมัติ (เช่น อนุมัติให้ใช้รถยนต์ราชการได้ตามเสนอ)"
                      value={approvalNote}
                      onChange={e => setApprovalNote(e.target.value)}
                      className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <SignaturePad
                    label="ลงลายมือชื่อผู้อำนวยการ / ผู้ปฏิบัติราชการแทน"
                    onChange={setDirectorSig}
                  />

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      onClick={handleDirectorApprove}
                      className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-lg flex items-center gap-2 transition cursor-pointer"
                    >
                      <CheckCircle2 className="w-4.5 h-4.5" />
                      อนุมัติการใช้รถยนต์ & ลงนาม
                    </button>
                    <button
                      onClick={() => setShowRejectInput(!showRejectInput)}
                      className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-xs transition cursor-pointer"
                    >
                      ไม่อนุมัติ
                    </button>
                  </div>
                </div>
              )}

              {/* ACTION 4: Driver Start Trip */}
              {reservation.status === 'APPROVED' && (currentUser.role === 'DRIVER' || currentUser.role === 'ADMIN') && (
                <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                    <PlayCircle className="w-4 h-4" />
                    พนักงานขับรถ: บันทึกออกเดินทาง
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <label className="block text-[11px] text-slate-700 mb-1 font-bold">เลขไมล์เริ่มต้น (กิโลเมตร)</label>
                      <input
                        type="number"
                        value={startOdometer}
                        onChange={e => setStartOdometer(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-white text-slate-900 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                  </div>
                  <button
                    onClick={handleStartTripSubmit}
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow flex items-center gap-2 transition"
                  >
                    <PlayCircle className="w-4 h-4" />
                    เริ่มออกเดินทางปฏิบัติราชการ
                  </button>
                </div>
              )}

              {/* ACTION 5: Driver Complete Trip */}
              {reservation.status === 'IN_PROGRESS' && (currentUser.role === 'DRIVER' || currentUser.role === 'ADMIN') && (
                <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="text-xs text-amber-800 font-semibold flex items-center gap-1">
                    <Flag className="w-4 h-4" />
                    พนักงานขับรถ: บันทึกเมื่อเดินทางกลับและเสร็จสิ้นภารกิจ
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-700 mb-1 font-bold">เลขไมล์เมื่อเดินทางกลับ (กิโลเมตร)</label>
                      <input
                        type="number"
                        value={endOdometer}
                        onChange={e => setEndOdometer(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-white text-slate-900 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-700 mb-1 font-bold">ค่าน้ำมันเชื้อเพลิง (บาท)</label>
                      <input
                        type="number"
                        value={fuelExpenseVal}
                        onChange={e => setFuelExpenseVal(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-white text-slate-900 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                  </div>
                  <button
                    onClick={handleCompleteTripSubmit}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow flex items-center gap-2 transition"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    เสร็จสิ้นภารกิจ คืนรถยนต์
                  </button>
                </div>
              )}

              {/* Rejection input box */}
              {showRejectInput && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-2">
                  <label className="block text-xs font-bold text-rose-800">ระบุเหตุผลที่ไม่อนุมัติ</label>
                  <input
                    type="text"
                    placeholder="เช่น รถยนต์ไม่เพียงพอ / ภารกิจซ้อนทับ"
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                    className="w-full px-3 py-2 bg-white text-slate-900 text-xs rounded-xl border border-rose-300"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleReject}
                      className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-lg"
                    >
                      ยืนยันปฏิเสธ
                    </button>
                    <button
                      onClick={() => setShowRejectInput(false)}
                      className="px-3 py-1.5 text-slate-500 hover:text-slate-800 text-xs"
                    >
                      ยกเลิก
                    </button>
                  </div>
                </div>
              )}

              {/* If no action needed */}
              {['COMPLETED', 'REJECTED', 'CANCELLED'].includes(reservation.status) && (
                <div className="text-xs text-slate-500 italic">
                  รายการนี้ยุติการดำเนินการแล้ว (สถานะ: {reservation.status})
                </div>
              )}

            </div>

          </div>
        </div>
  );

  const cancelPopupModal = showCancelModal && (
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
          onClick={() => {
            setShowCancelModal(false);
            onClose();
          }}
          className="w-full max-w-[140px] py-2 bg-[#e3b333] hover:bg-amber-500 text-white font-bold text-sm rounded-xl shadow-md transition cursor-pointer active:scale-95"
        >
          ตกลง
        </button>
      </div>
    </div>
  );

  const duplicateVehiclePopupModal = showDuplicateModal && conflictDetails && (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-50 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl text-center space-y-4 border border-slate-200 flex flex-col items-center justify-center relative overflow-hidden">
        
        {/* GIF Header */}
        <div className="w-56 h-48 flex items-center justify-center overflow-hidden">
          <img
            src="https://i.postimg.cc/hPdKb3yh/te-xn-rths-a.gif"
            alt="แจ้งเตือนจัดรถซ้ำ"
            className="w-full h-full object-contain select-none"
          />
        </div>

        {/* Title */}
        <div className="space-y-1 text-center w-full">
          <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            จัดรถซ้ำกับวันที่...
          </h3>
          <p className="text-xs text-amber-800 bg-amber-100 border border-amber-300/80 rounded-xl p-2 font-medium">
            ⚠️ รถยนต์คันนี้ถูกจัดสรรในภารกิจอื่นแล้วในช่วงวันเวลาดังกล่าว
          </p>
        </div>

        {/* Conflicting Reservations List */}
        <div className="w-full bg-white rounded-2xl p-3.5 border border-slate-200 shadow-sm text-left space-y-2 text-xs max-h-48 overflow-y-auto">
          <div className="font-bold text-slate-800 border-b border-slate-100 pb-1.5 flex items-center justify-between">
            <span className="text-slate-900 font-bold">
              🚘 {conflictDetails.chosenVehicleName} ({conflictDetails.chosenVehiclePlate})
            </span>
          </div>

          {conflictDetails.vehicleConflict && conflictDetails.vehicleConflict.map(c => (
            <div key={c.id} className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                <span className="font-bold text-slate-700">{c.id} ({c.requester.division})</span>
                <span className="text-amber-700 font-bold">
                  {c.startDate === c.endDate ? formatThaiDateStr(c.startDate) : `${formatThaiDateStr(c.startDate)} - ${formatThaiDateStr(c.endDate)}`}
                </span>
              </div>
              <div className="font-semibold text-slate-900">
                ภารกิจ: {c.purpose}
              </div>
              <div className="text-[11px] text-slate-600">
                สถานที่: {c.destination} ({c.district})
              </div>
              <div className="text-[11px] text-slate-500">
                เวลา: {c.startTime} - {c.endTime} น. | ผู้ขอ: {c.requester.name}
              </div>
            </div>
          ))}

          {conflictDetails.driverConflict && conflictDetails.driverConflict.length > 0 && (
            <div className="pt-1 text-[11px] text-rose-700 font-medium bg-rose-50 p-2 rounded-xl border border-rose-200">
              ⚠️ พนักงานขับรถ ({conflictDetails.chosenDriverName}) มีคิวปฏิบัติงานในวันเดียวกันเช่นกัน
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3 w-full pt-1">
          <button
            type="button"
            onClick={() => confirmAssignment(
              conflictDetails.targetVehicleId,
              conflictDetails.targetDriverId,
              conflictDetails.targetFuel
            )}
            className="w-full py-3 px-4 rounded-2xl bg-[#0e9f6e] hover:bg-emerald-600 active:scale-95 text-white font-extrabold text-base shadow-lg shadow-emerald-600/20 transition cursor-pointer flex items-center justify-center"
          >
            ตกลง
          </button>
          <button
            type="button"
            onClick={() => {
              setShowDuplicateModal(false);
              setConflictDetails(null);
            }}
            className="w-full py-3 px-4 rounded-2xl bg-[#e02424] hover:bg-rose-600 active:scale-95 text-white font-extrabold text-base shadow-lg shadow-rose-600/20 transition cursor-pointer flex items-center justify-center"
          >
            ยกเลิก
          </button>
        </div>

      </div>
    </div>
  );

  const deniedPopupModal = showDeniedModal && (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-sm w-full shadow-2xl text-center space-y-4 border border-slate-100 flex flex-col items-center justify-center relative">
        <div className="w-44 h-44 flex items-center justify-center overflow-hidden">
          <img
            src="https://i.postimg.cc/DzBhwVZY/s-ng-mi-sare-c.gif"
            alt="ไม่สามารถแก้ไขได้"
            className="w-full h-full object-contain select-none pointer-events-none"
          />
        </div>

        <div className="space-y-2 text-center w-full">
          <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
            ไม่สามารถแก้ไขได้ด้วยตนเอง
          </h3>
          <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-2xl p-3 font-medium leading-relaxed">
            {deniedMessage}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowDeniedModal(false)}
          className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm rounded-2xl shadow-md transition cursor-pointer active:scale-95"
        >
          ตกลง
        </button>
      </div>
    </div>
  );

  // Printing Progress Modal Popup
  const printProgressModal = isPrintingProgressOpen ? (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-3xl p-5 sm:p-7 max-w-lg w-full shadow-2xl border border-slate-200 text-center space-y-4 relative overflow-hidden">
        
        {/* Road Animation Stage */}
        <div className="relative w-full h-36 sm:h-44 rounded-2xl overflow-hidden border border-slate-200 bg-slate-800 shadow-inner flex items-end">
          <img
            src="https://lh3.googleusercontent.com/d/1OPN1AnCtuVBTmK44u8atVdL7or2-264d"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = 'https://drive.google.com/uc?export=view&id=1OPN1AnCtuVBTmK44u8atVdL7or2-264d';
            }}
            alt="Road background"
            className="absolute inset-0 w-full h-full object-cover"
          />
          
          {/* Moving Car GIF */}
          <div
            className="absolute bottom-1 sm:bottom-2 transition-all duration-75 ease-linear pointer-events-none z-10"
            style={{ left: `calc(${printProgress}% * 0.72 + 2%)` }}
          >
            <img
              src="https://i.postimg.cc/cCNGDdkb/rthw-ng.gif"
              alt="Moving Car"
              className="h-16 sm:h-20 object-contain filter drop-shadow-md"
            />
          </div>
        </div>

        {/* Red Progress Bar */}
        <div className="w-full bg-slate-200 h-3.5 rounded-full overflow-hidden p-0.5 border border-slate-300/60 shadow-inner">
          <div
            className="bg-red-600 h-full rounded-full transition-all duration-75 ease-out shadow-xs"
            style={{ width: `${printProgress}%` }}
          />
        </div>

        {/* Progress Text */}
        <div className="text-base sm:text-lg font-bold text-slate-800 tracking-tight pt-1">
          กำลังดาวน์โหลด... {printProgress}%
        </div>
      </div>
    </div>
  ) : null;

  // Edit Allocation Modal Popup (for PENDING_DIRECTOR step)
  const editAllocationPopupModal = showEditAllocationModal && reservation && (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-fadeIn overflow-y-auto">
      <div className="bg-white rounded-3xl p-5 sm:p-7 max-w-2xl w-full shadow-2xl border border-slate-200 space-y-5 my-8 relative">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold shrink-0">
              <Edit3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                แก้ไขการจัดสรรรถยนต์และคนขับ (ขั้นตอนรอ ผอ. อนุมัติ)
              </h3>
              <p className="text-xs text-slate-500">
                แก้ไขรถยนต์ พนักงานขับรถ และหมวดค่าน้ำมัน
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowEditAllocationModal(false)}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lock Date & Time Card */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700">
            <span className="flex items-center gap-1.5 text-blue-900 font-extrabold">
              <Calendar className="w-4 h-4 text-blue-600" />
              วัน-เวลาเดินทางปฏิบัติราชการ (ใช้วันและเวลาเดิมตามคำขอ)
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold border border-amber-200 flex items-center gap-1">
              <Lock className="w-3 h-3" />
              วันเวลาเดิม
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-800 pt-1">
            <div className="bg-white p-2.5 rounded-xl border border-slate-200">
              <span className="text-[10px] text-slate-400 block font-semibold">วัน-เวลาเดินทางไป:</span>
              <span className="font-bold text-slate-900">
                {formatThaiDateStr(reservation.startDate)} ({reservation.startTime} น.)
              </span>
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-slate-200">
              <span className="text-[10px] text-slate-400 block font-semibold">วัน-เวลาเดินทางกลับ:</span>
              <span className="font-bold text-slate-900">
                {formatThaiDateStr(reservation.endDate)} ({reservation.endTime} น.)
              </span>
            </div>
          </div>
        </div>

        {/* Form Controls */}
        <div className="space-y-4">
          
          {/* Select Vehicle */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
              <Car className="w-4 h-4 text-blue-600" />
              <span>เลือกรถยนต์ราชการ:</span>
            </label>
            <select
              value={editVehicleId}
              onChange={e => setEditVehicleId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-slate-900 rounded-xl border border-slate-300 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {vehicles.map(v => (
                <option key={v.id} value={v.id}>
                  {v.name} - ทะเบียน {v.licensePlate} ({v.fuelType})
                </option>
              ))}
            </select>
          </div>

          {/* Select Driver */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
              <User className="w-4 h-4 text-blue-600" />
              <span>เลือกพนักงานขับรถยนต์:</span>
            </label>
            <select
              value={editDriverId}
              onChange={e => setEditDriverId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white text-slate-900 rounded-xl border border-slate-300 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {drivers.map(d => (
                <option key={d.id} value={d.id}>
                  {d.name} (โทร. {d.phone})
                </option>
              ))}
            </select>
          </div>

          {/* Fuel Budget Category */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-emerald-600" />
              <span>หมวดค่าน้ำมันเชื้อเพลิง:</span>
            </label>
            <input
              type="text"
              value={editFuelBudget}
              onChange={e => setEditFuelBudget(e.target.value)}
              placeholder="ระบุหมวดค่าน้ำมันเชื้อเพลิง (เช่น งบสำนักงานฯ, งบโครงการ...)"
              className="w-full px-3.5 py-2.5 bg-white text-slate-900 rounded-xl border border-slate-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Signature Pad */}
          <SignaturePad
            label="ลงลายมือชื่อผู้จัดรถ / หัวหน้าฝ่ายบริหารงานทั่วไป (ลงลายมือชื่อใหม่)"
            onChange={setEditAdminSig}
          />

          {/* Optional Note */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              บันทึกข้อความจัดรถเพิ่มเติม (ถ้ามี)
            </label>
            <textarea
              rows={2}
              value={editNote}
              onChange={e => setEditNote(e.target.value)}
              placeholder="ระบุข้อความจัดรถเพิ่มเติม..."
              className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

        </div>

        {/* Modal Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={() => setShowEditAllocationModal(false)}
            className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={() => {
              const vId = editVehicleId || reservation.vehicleId || vehicles[0]?.id || '';
              const dId = editDriverId || reservation.driverId || drivers[0]?.id || '';
              const fuel = editFuelBudget || reservation.fuelBudget || 'งบสำนักงานฯ';
              const sig = editAdminSig || reservation.adminSignature || '';

              assignVehicleAndDriver(
                reservation.id,
                vId,
                dId,
                editNote || 'แก้ไขการจัดสรรรถยนต์และคนขับ',
                fuel,
                sig
              );
              setShowEditAllocationModal(false);
            }}
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs shadow-md transition cursor-pointer flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            บันทึกการแก้ไข
          </button>
        </div>

      </div>
    </div>
  );

  if (isInline) {
    return (
      <>
        {detailCard}
        {cancelPopupModal}
        {duplicateVehiclePopupModal}
        {deniedPopupModal}
        {printProgressModal}
        {editAllocationPopupModal}
        {reservation && (
          <EditRequestModal
            isOpen={showEditModal}
            onClose={() => setShowEditModal(false)}
            reservation={reservation}
          />
        )}
      </>
    );
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="w-full max-w-4xl"
        >
          {detailCard}
        </motion.div>
        {cancelPopupModal}
        {duplicateVehiclePopupModal}
        {deniedPopupModal}
        {printProgressModal}
        {editAllocationPopupModal}
        {reservation && (
          <EditRequestModal
            isOpen={showEditModal}
            onClose={() => setShowEditModal(false)}
            reservation={reservation}
          />
        )}
      </div>
    </AnimatePresence>
  );
};