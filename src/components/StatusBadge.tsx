import React from 'react';
import { ReservationStatus, UrgencyLevel } from '../types';
import { Clock, CheckCircle2, AlertCircle, PlayCircle, FileCheck, XCircle, Ban } from 'lucide-react';

interface StatusBadgeProps {
  status: ReservationStatus;
  size?: 'sm' | 'md' | 'lg';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md' }) => {
  const getStatusConfig = (st: ReservationStatus) => {
    switch (st) {
      case 'PENDING_HEAD':
        return {
          label: 'รอหัวหน้าเห็นชอบ',
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          dot: 'bg-amber-500',
          icon: Clock,
        };
      case 'PENDING_ASSIGNMENT':
        return {
          label: 'รอจัดสรรรถ/คนขับ',
          bg: 'bg-sky-50 text-sky-700 border-sky-200',
          dot: 'bg-sky-500',
          icon: Clock,
        };
      case 'PENDING_DIRECTOR':
        return {
          label: 'รอ ผอ. อนุมัติ',
          bg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          dot: 'bg-indigo-500',
          icon: FileCheck,
        };
      case 'APPROVED':
        return {
          label: 'อนุมัติแล้ว (รอเดินทาง)',
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          dot: 'bg-emerald-500',
          icon: CheckCircle2,
        };
      case 'IN_PROGRESS':
        return {
          label: 'กำลังปฏิบัติราชการ',
          bg: 'bg-blue-50 text-blue-700 border-blue-200 animate-pulse',
          dot: 'bg-blue-600',
          icon: PlayCircle,
        };
      case 'COMPLETED':
        return {
          label: 'เสร็จสิ้นภารกิจ',
          bg: 'bg-slate-100 text-slate-700 border-slate-300',
          dot: 'bg-slate-500',
          icon: CheckCircle2,
        };
      case 'REJECTED':
        return {
          label: 'ไม่อนุมัติ',
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          dot: 'bg-rose-500',
          icon: XCircle,
        };
      case 'CANCELLED':
        return {
          label: 'ยกเลิกคำขอ',
          bg: 'bg-gray-100 text-gray-600 border-gray-200',
          dot: 'bg-gray-400',
          icon: Ban,
        };
      default:
        return {
          label: st,
          bg: 'bg-gray-50 text-gray-700 border-gray-200',
          dot: 'bg-gray-500',
          icon: Clock,
        };
    }
  };

  const config = getStatusConfig(status);
  const Icon = config.icon;

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs gap-1',
    md: 'px-2.5 py-1 text-xs font-medium gap-1.5',
    lg: 'px-3 py-1.5 text-sm font-semibold gap-2',
  }[size];

  return (
    <span
      className={`inline-flex items-center rounded-full border ${config.bg} ${sizeClasses} transition-all`}
    >
      <Icon className={size === 'sm' ? 'w-3 h-3' : size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
      <span>{config.label}</span>
    </span>
  );
};

export const UrgencyBadge: React.FC<{ urgency: UrgencyLevel }> = ({ urgency }) => {
  switch (urgency) {
    case 'VERY_URGENT':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">
          <AlertCircle className="w-3 h-3 text-rose-600" />
          ด่วนที่สุด
        </span>
      );
    case 'URGENT':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200">
          <AlertCircle className="w-3 h-3 text-amber-600" />
          ด่วน
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs text-gray-600 bg-gray-100 border border-gray-200">
          ปกติ
        </span>
      );
  }
};
