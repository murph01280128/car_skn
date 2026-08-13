export type UserRole = 'STAFF' | 'HEAD' | 'DIRECTOR' | 'DRIVER' | 'ADMIN';

export type VehicleType = 'VAN' | 'PICKUP_4WD' | 'SEDAN' | 'SUV';

export type VehicleStatus = 'AVAILABLE' | 'IN_USE' | 'MAINTENANCE' | 'RESERVED';

export type DriverStatus = 'AVAILABLE' | 'ON_TRIP' | 'LEAVE';

export type UrgencyLevel = 'NORMAL' | 'URGENT' | 'VERY_URGENT';

export type ReservationStatus =
  | 'PENDING_HEAD'        // รอหัวหน้ากลุ่มงานพิจารณาเห็นชอบ
  | 'PENDING_ASSIGNMENT'  // รอพนักงานขับรถ/เจ้าหน้าที่ยานพาหนะจัดรถและคนขับ
  | 'PENDING_DIRECTOR'    // รอผู้อำนวยการอนุมัติ
  | 'APPROVED'            // อนุมัติเรียบร้อย (รอเดินทาง)
  | 'IN_PROGRESS'         // อยู่ระหว่างปฏิบัติราชการ
  | 'COMPLETED'           // เสร็จสิ้นภารกิจ (คืนรถเรียบร้อย)
  | 'REJECTED'            // ไม่อนุมัติ
  | 'CANCELLED';          // ยกเลิกคำขอ

export interface User {
  id: string;
  name: string;
  position: string;
  division: string; // กลุ่มงาน/ฝ่าย
  role: UserRole;
  avatar: string;
  email: string;
  phone: string;
  username?: string;
  password?: string;
  isHeadOfDivision?: boolean;
}

export interface Vehicle {
  id: string;
  name: string;
  licensePlate: string; // เช่น กข 1234 สกลนคร
  type: VehicleType;
  seatingCapacity: number;
  status: VehicleStatus;
  currentMileage: number;
  image: string;
  fuelType: string;
  notes?: string;
}

export interface Driver {
  id: string;
  name: string;
  phone: string;
  licenseNo: string;
  status: DriverStatus;
  avatar: string;
}

export interface ApprovalLog {
  id: string;
  stepName: string;
  actionBy: string;
  actionRole: string;
  status: ReservationStatus | 'REJECTED';
  note?: string;
  timestamp: string;
}

export interface Reservation {
  id: string; // e.g., CAR-2567-001
  officialDocNumber?: string; // เลขที่หนังสือขออนุญาต
  requester: User;
  purpose: string; // วัตถุประสงค์ในการไปราชการ
  destination: string; // สถานที่ไปราชการ
  district: string; // อำเภอในจังหวัดสกลนคร หรือต่างจังหวัด
  startDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endDate: string; // YYYY-MM-DD
  endTime: string; // HH:mm
  passengerCount: number;
  passengerNames: string[];
  requestedVehicleType: VehicleType | 'ANY';
  urgency: UrgencyLevel;
  status: ReservationStatus;
  
  // Assigned resources
  vehicleId?: string;
  driverId?: string;
  
  // Trip details
  startMileage?: number;
  endMileage?: number;
  fuelExpense?: number;
  
  // Rejection/Cancellation
  rejectionReason?: string;
  
  // Fuel Budget & Signature
  fuelBudget?: string;
  requesterSignature?: string; // Base64 signature image
  approverSignature?: string; // Base64 approval signature image
  headSignature?: string; // Base64 head signature image
  headName?: string;
  headPosition?: string;
  headApprovedAt?: string;

  // Admin (Fleet officer) Signature & Approval timestamp
  adminSignature?: string;
  adminName?: string;
  adminPosition?: string;
  adminApprovedAt?: string;

  // Director Signature & Approval timestamp
  directorSignature?: string;
  directorName?: string;
  directorPosition?: string;
  directorApprovedAt?: string;
  
  // Timestamps
  createdAt: string;
  updatedAt: string;
  approvalLogs: ApprovalLog[];
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  reservationId: string;
  timestamp: string;
  read: boolean;
  type: 'APPROVAL' | 'REJECTED' | 'ASSIGNMENT' | 'STATUS_CHANGE' | 'INFO';
}

export interface SakonNakhonDistrict {
  id: string;
  nameTh: string;
  distanceKmFromCity: number;
}