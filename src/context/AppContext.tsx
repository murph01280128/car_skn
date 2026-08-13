import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  User,
  Vehicle,
  Driver,
  Reservation,
  ReservationStatus,
  AppNotification,
  UrgencyLevel,
  VehicleType
} from '../types';
import {
  MOCK_USERS,
  MOCK_VEHICLES,
  MOCK_DRIVERS,
  INITIAL_RESERVATIONS,
  INITIAL_NOTIFICATIONS
} from '../mockData';
import { playNotificationChime } from '../utils/audioNotification';
import { db } from '../firebase';
import { collection, doc, setDoc, getDocs } from 'firebase/firestore';

// ★ ฟังก์ชันช่วยทำความสะอาดข้อมูลก่อนส่งขึ้น Firestore
// Firestore ไม่ยอมรับค่า field ที่เป็น undefined เด็ดขาด (จะ throw error ทันทีทั้ง document)
// การแปลงผ่าน JSON.stringify -> JSON.parse จะตัด key ที่มีค่า undefined ออกไปเองโดยอัตโนมัติ
// (ทั้งใน object ชั้นบนสุด และ object ที่ซ้อนอยู่ข้างในด้วย) จึงปลอดภัยสำหรับข้อมูลของแอปนี้
const sanitizeForFirestore = <T,>(data: T): T => {
  return JSON.parse(JSON.stringify(data));
};

export interface ToastMessage {
  id: string;
  userId?: string;
  title: string;
  message: string;
  type: 'APPROVAL' | 'REJECTED' | 'ASSIGNMENT' | 'STATUS_CHANGE' | 'INFO';
  timestamp: string;
}

interface AppContextType {
    authTransition: 'LOGIN' | 'LOGOUT' | null;
  completeAuthTransition: () => void;
  currentUser: User;
  users: User[];
  reservations: Reservation[];
  vehicles: Vehicle[];
  drivers: Driver[];
  notifications: AppNotification[];
  toasts: ToastMessage[];
  soundEnabled: boolean;
  selectedReservationId: string | null;
  isAuthenticated: boolean;
  avatarPresets: string[];
  addAvatarPreset: (url: string) => void;
  removeAvatarPreset: (url: string) => void;
  
  // Actions
  switchUser: (userId: string) => void;
  login: (userId: string) => void;
  logout: () => void;
  registerUser: (newUser: Omit<User, 'id' | 'avatar'> & { avatar?: string }) => User;
  addUser: (userData: Omit<User, 'id' | 'avatar'> & { avatar?: string }) => User | null;
  updateUser: (userId: string, updatedData: Partial<User>) => void;
  deleteUser: (userId: string) => void;
  setToasts: React.Dispatch<React.SetStateAction<ToastMessage[]>>;
  toggleSound: () => void;
  setSelectedReservationId: (id: string | null) => void;
  dismissToast: (id: string) => void;
  
  createReservation: (data: {
    purpose: string;
    destination: string;
    district: string;
    startDate: string;
    startTime: string;
    endDate: string;
    endTime: string;
    passengerCount: number;
    passengerNames: string[];
    requestedVehicleType: VehicleType | 'ANY';
    urgency: UrgencyLevel;
    officialDocNumber?: string;
  }) => string;
  
  approveByHead: (
    reservationId: string,
    note?: string,
    signature?: string,
    headName?: string,
    headPosition?: string
  ) => void;
  assignVehicleAndDriver: (
    reservationId: string,
    vehicleId: string,
    driverId: string,
    note?: string,
    fuelBudget?: string,
    adminSignature?: string
  ) => void;
  approveByDirector: (
    reservationId: string,
    note?: string,
    directorSignature?: string,
    directorPosition?: string,
    directorName?: string
  ) => void;
  rejectReservation: (reservationId: string, reason: string) => void;
  startTrip: (reservationId: string, startMileage: number, note?: string) => void;
  completeTrip: (reservationId: string, endMileage: number, fuelExpense: number, note?: string) => void;
  cancelReservation: (reservationId: string, reason: string) => void;
  updateReservation: (reservationId: string, updatedData: Partial<Reservation>) => void;
  
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  
  updateVehicleStatus: (vehicleId: string, status: Vehicle['status'], notes?: string) => void;
  updateDriverStatus: (driverId: string, status: Driver['status']) => void;
  updateVehicle: (vehicleId: string, updatedData: Partial<Vehicle>) => void;
  updateDriver: (driverId: string, updatedData: Partial<Driver>) => void;
  
  resetToInitialData: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'snk_probation_car_reservation_v1';

const INITIAL_AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200',
  'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=200',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=200',
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=200',
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200',
];

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_users`);
    if (!saved) return MOCK_USERS;
    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : MOCK_USERS;
    } catch {
      return MOCK_USERS;
    }
  });
  const [currentUser, setCurrentUser] = useState<User>(() => {
    const savedId = localStorage.getItem(`${LOCAL_STORAGE_KEY}_current_user_id`);
    if (savedId) {
      const found = users.find(u => u.id === savedId);
      if (found) return found;
    }
    return users[0] || MOCK_USERS[0];
  });
  const [authTransition, setAuthTransition] = useState<'LOGIN' | 'LOGOUT' | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    const savedAuth = localStorage.getItem(`${LOCAL_STORAGE_KEY}_is_auth`);
    return savedAuth === 'true';
  });

  useEffect(() => {
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_users`, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_current_user_id`, currentUser.id);
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_is_auth`, isAuthenticated ? 'true' : 'false');
  }, [isAuthenticated]);
  const [vehicles, setVehicles] = useState<Vehicle[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_vehicles`);
    if (!saved) return MOCK_VEHICLES;
    try {
      const parsed: Vehicle[] = JSON.parse(saved);
      return parsed.map(v => {
        const mockMatch = MOCK_VEHICLES.find(mv => mv.id === v.id);
        if (mockMatch && (v.image.includes('unsplash.com') || !v.image)) {
          return { ...v, image: mockMatch.image };
        }
        return v;
      });
    } catch {
      return MOCK_VEHICLES;
    }
  });
  const [drivers, setDrivers] = useState<Driver[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_drivers`);
    return saved ? JSON.parse(saved) : MOCK_DRIVERS;
  });
  const [reservations, setReservations] = useState<Reservation[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_reservations`);
    return saved ? JSON.parse(saved) : INITIAL_RESERVATIONS;
  });
  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_notifs`);
    return saved ? JSON.parse(saved) : INITIAL_NOTIFICATIONS;
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [avatarPresets, setAvatarPresets] = useState<string[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_avatar_presets`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_AVATAR_PRESETS;
  });

  const addAvatarPreset = (url: string) => {
    if (!url || avatarPresets.includes(url)) return;
    setAvatarPresets(prev => {
      const next = [...prev, url];
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_avatar_presets`, JSON.stringify(next));
      return next;
    });
  };

  const removeAvatarPreset = (url: string) => {
    setAvatarPresets(prev => {
      const next = prev.filter(u => u !== url);
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_avatar_presets`, JSON.stringify(next));
      return next;
    });
  };

  // ★ ดึงข้อมูลทั้งหมดจาก Firebase มารวมกับข้อมูลเริ่มต้นตอนเปิดแอป (ผู้ใช้ / รถยนต์ / คนขับ / คำขอ / แจ้งเตือน)
  // สำหรับ users/vehicles/drivers: ถ้า Firebase มีข้อมูล id เดิม (ที่เคยถูกแก้ไข/เปลี่ยนสถานะ) จะใช้ของ Firebase แทนค่าตัวอย่างเริ่มต้น
  useEffect(() => {
    const fetchAllFromFirebase = async () => {
      try {
        const [usersSnap, vehiclesSnap, driversSnap, reservationsSnap, notifsSnap] = await Promise.all([
          getDocs(collection(db, 'users')),
          getDocs(collection(db, 'vehicles')),
          getDocs(collection(db, 'drivers')),
          getDocs(collection(db, 'reservations')),
          getDocs(collection(db, 'notifications')),
        ]);

        const fbUsers = usersSnap.docs.map(d => d.data() as User);
        const fbVehicles = vehiclesSnap.docs.map(d => d.data() as Vehicle);
        const fbDrivers = driversSnap.docs.map(d => d.data() as Driver);
        const fbReservations = reservationsSnap.docs.map(d => d.data() as Reservation);
        const fbNotifs = notifsSnap.docs.map(d => d.data() as AppNotification);

        if (fbUsers.length > 0) {
          const byId = new Map(MOCK_USERS.map(u => [u.id, u]));
          fbUsers.forEach(u => byId.set(u.id, u));
          setUsers(Array.from(byId.values()));
        }

        if (fbVehicles.length > 0) {
          const byId = new Map(MOCK_VEHICLES.map(v => [v.id, v]));
          fbVehicles.forEach(v => byId.set(v.id, v));
          setVehicles(Array.from(byId.values()));
        }

        if (fbDrivers.length > 0) {
          const byId = new Map(MOCK_DRIVERS.map(d => [d.id, d]));
          fbDrivers.forEach(d => byId.set(d.id, d));
          setDrivers(Array.from(byId.values()));
        }

        if (fbReservations.length > 0) {
          const byId = new Map(INITIAL_RESERVATIONS.map(r => [r.id, r]));
          fbReservations.forEach(r => byId.set(r.id, r));
          setReservations(Array.from(byId.values()));
        }

        if (fbNotifs.length > 0) {
          const byId = new Map(INITIAL_NOTIFICATIONS.map(n => [n.id, n]));
          fbNotifs.forEach(n => byId.set(n.id, n));
          setNotifications(Array.from(byId.values()));
        }
      } catch (err) {
        console.error('โหลดข้อมูลจาก Firebase ไม่สำเร็จ:', err);
      }
    };
    fetchAllFromFirebase();
  }, []);

  // ★ ระบบ sync อัตโนมัติ: ทุกครั้งที่ข้อมูลแต่ละส่วนเปลี่ยนแปลง (ไม่ว่าจะมาจากฟังก์ชันไหนก็ตาม)
  // จะถูกบันทึกลง Firebase ให้เองทันที ไม่ต้องแก้ฟังก์ชันการทำงานเดิมเลยสักตัวเดียว
  const lastSyncedUsersRef = useRef<Map<string, User>>(new Map());
  const lastSyncedVehiclesRef = useRef<Map<string, Vehicle>>(new Map());
  const lastSyncedDriversRef = useRef<Map<string, Driver>>(new Map());
  const lastSyncedReservationsRef = useRef<Map<string, Reservation>>(new Map());
  const lastSyncedNotificationsRef = useRef<Map<string, AppNotification>>(new Map());

  useEffect(() => {
    users.forEach(u => {
      if (lastSyncedUsersRef.current.get(u.id) === u) return; // ไม่เปลี่ยน ข้ามการเขียน
      lastSyncedUsersRef.current.set(u.id, u);
      setDoc(doc(db, 'users', u.id), sanitizeForFirestore(u)).catch(err => console.error(`บันทึกผู้ใช้ ${u.id} ไม่สำเร็จ:`, err));
    });
  }, [users]);

  useEffect(() => {
    vehicles.forEach(v => {
      if (lastSyncedVehiclesRef.current.get(v.id) === v) return;
      lastSyncedVehiclesRef.current.set(v.id, v);
      setDoc(doc(db, 'vehicles', v.id), sanitizeForFirestore(v)).catch(err => console.error(`บันทึกรถยนต์ ${v.id} ไม่สำเร็จ:`, err));
    });
  }, [vehicles]);

  useEffect(() => {
    drivers.forEach(d => {
      if (lastSyncedDriversRef.current.get(d.id) === d) return;
      lastSyncedDriversRef.current.set(d.id, d);
      setDoc(doc(db, 'drivers', d.id), sanitizeForFirestore(d)).catch(err => console.error(`บันทึกคนขับ ${d.id} ไม่สำเร็จ:`, err));
    });
  }, [drivers]);

  useEffect(() => {
    reservations.forEach(r => {
      if (lastSyncedReservationsRef.current.get(r.id) === r) return;
      lastSyncedReservationsRef.current.set(r.id, r);
      setDoc(doc(db, 'reservations', r.id), sanitizeForFirestore(r)).catch(err => console.error(`บันทึกคำขอ #${r.id} ไม่สำเร็จ:`, err));
    });
  }, [reservations]);

  useEffect(() => {
    notifications.forEach(n => {
      if (lastSyncedNotificationsRef.current.get(n.id) === n) return;
      lastSyncedNotificationsRef.current.set(n.id, n);
      setDoc(doc(db, 'notifications', n.id), sanitizeForFirestore(n)).catch(err => console.error(`บันทึกแจ้งเตือน ${n.id} ไม่สำเร็จ:`, err));
    });
  }, [notifications]);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [selectedReservationId, setSelectedReservationId] = useState<string | null>(null);

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_vehicles`, JSON.stringify(vehicles));
  }, [vehicles]);

  useEffect(() => {
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_drivers`, JSON.stringify(drivers));
  }, [drivers]);

  useEffect(() => {
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_reservations`, JSON.stringify(reservations));
  }, [reservations]);

  useEffect(() => {
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_notifs`, JSON.stringify(notifications));
  }, [notifications]);

  const addNotificationAndToast = (
    userId: string,
    title: string,
    message: string,
    reservationId: string,
    type: AppNotification['type']
  ) => {
    const notifId = 'notif-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6);
    const nowIso = new Date().toISOString();

    const newNotif: AppNotification = {
      id: notifId,
      userId,
      title,
      message,
      reservationId,
      timestamp: nowIso,
      read: false,
      type,
    };

    setNotifications(prev => [newNotif, ...prev]);

    // Show toast for target user
    const toastId = 'toast-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4);
    setToasts(prev => [...prev, { id: toastId, userId, title, message, type, timestamp: nowIso }]);

    // Only play audio chime if the notification is for the current active user
    if (soundEnabled && currentUser && userId === currentUser.id) {
      playNotificationChime();
    }
  };

  const dismissToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // ★ แจ้งเตือนเมื่อผู้ใช้พยายามทำรายการที่ตัวเองไม่มีสิทธิ์ (เช่น พนักงานทั่วไปพยายามกดอนุมัติ)
  const pushUnauthorizedToast = (action: string) => {
    const toastId = 'toast-unauthorized-' + Date.now();
    setToasts(prev => [
      ...prev,
      {
        id: toastId,
        userId: currentUser.id,
        title: 'ไม่มีสิทธิ์ดำเนินการนี้',
        message: `บัญชี "${currentUser.name}" (${currentUser.position}) ไม่มีสิทธิ์${action}`,
        type: 'REJECTED',
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  // ★ กำหนดสิทธิ์ตามบทบาท (role) ของผู้ใช้ปัจจุบัน ใช้ตรวจสอบก่อนอนุมัติ/ปฏิเสธ/จัดสรรทุกครั้ง
  // (สำคัญ: ต้องเช็คตรงนี้ในชั้น Context ไม่ใช่แค่ซ่อนปุ่มที่ UI เพราะฟังก์ชันพวกนี้ต้องกันไม่ให้
  // ถูกเรียกตรงๆได้จากใครก็ตามที่ล็อกอินเข้ามา ไม่ว่า role อะไรก็ตาม)
  const isAdminUser = currentUser.role === 'ADMIN';
  const isDirectorUser = currentUser.role === 'DIRECTOR' || currentUser.id === 'u-3';
  const isFleetHandlerUser =
    currentUser.division === 'ฝ่ายบริหารงานทั่วไป' ||
    currentUser.id === 'u-8';
  const isHeadUser = currentUser.role === 'HEAD' || !!currentUser.isHeadOfDivision;

  const canApproveByHead = isAdminUser || currentUser.role === 'HEAD';
  const canAssignVehicle = isAdminUser || isDirectorUser || isFleetHandlerUser;
  const canApproveByDirector = isAdminUser || isDirectorUser;
  // ★ ใครมีสิทธิ์แก้ไข/จัดการ "ยานพาหนะและคนขับ" (ตรงกับเงื่อนไข isAdmin ใน FleetManager.tsx)
  const canManageFleet = isAdminUser || isDirectorUser || isFleetHandlerUser;
  // ★ ใครมีสิทธิ์บริหารจัดการบัญชีผู้ใช้งาน (ตรงกับหน้า UserManager.tsx ที่ให้เฉพาะแอดมินเข้าถึง)
  const canManageUsers = isAdminUser;

  // ★ ตรวจสอบสิทธิ์การยกเลิกคำขอ ตามสถานะปัจจุบันของคำขอ + บทบาทผู้ใช้
  // (ย้าย logic เดิมที่เคยมีแค่ใน ReservationDetailModal.tsx เข้ามาไว้ที่ชั้น Context ด้วย
  // เพราะเดิม cancelReservation() ไม่มีการเช็คสิทธิ์เลย ใครก็เรียกยกเลิกคำขอใครก็ได้)
  const canCancelReservation = (target: Reservation): boolean => {
    if (['REJECTED', 'CANCELLED', 'COMPLETED', 'APPROVED', 'IN_PROGRESS'].includes(target.status)) {
      return false;
    }
    if (isAdminUser) return true;

    if (target.status === 'PENDING_HEAD') {
      const isRequester =
        currentUser.id === target.requester.id || currentUser.name === target.requester.name;
      const isHead =
        currentUser.role === 'HEAD' ||
        currentUser.isHeadOfDivision ||
        currentUser.division === target.requester.division;
      return isRequester || isHead;
    }

    if (target.status === 'PENDING_ASSIGNMENT') {
      const isHead =
        currentUser.role === 'HEAD' ||
        currentUser.isHeadOfDivision ||
        currentUser.division === target.requester.division;
      return isHead;
    }

    if (target.status === 'PENDING_DIRECTOR') {
      return isFleetHandlerUser;
    }

    return false;
  };

  // ★ ตรวจสอบสิทธิ์แก้ไขรายละเอียดคำขอ (updateReservation) — สอดคล้องกับ handleEditRequest()
  // ใน ReservationDetailModal.tsx: หัวหน้ากลุ่ม/แอดมินแก้ได้ทุกสถานะ, ผู้ยื่นคำขอเองแก้ได้เฉพาะตอน PENDING_HEAD
  const canUpdateReservation = (target: Reservation): boolean => {
    if (isAdminUser || isHeadUser || isFleetHandlerUser) return true;
    if (target.status === 'PENDING_HEAD') {
      return currentUser.id === target.requester.id || currentUser.name === target.requester.name;
    }
    return false;
  };

  const switchUser = (userId: string) => {
    const found = users.find(u => u.id === userId);
    if (found) {
      setCurrentUser(found);
      setIsAuthenticated(true);
      const toastId = 'toast-user-' + Date.now();
      setToasts(prev => [
        ...prev,
        {
          id: toastId,
          title: `สลับผู้ใช้เป็น: ${found.name}`,
          message: `ตำแหน่ง: ${found.position} (${found.division})`,
          type: 'INFO',
          timestamp: new Date().toISOString(),
        }
      ]);
    }
  };

  const login = (userId: string) => {
  setAuthTransition('LOGIN');
  switchUser(userId);
    };

  const logout = () => {
  setAuthTransition('LOGOUT');
};

const completeAuthTransition = () => {
  if (authTransition === 'LOGOUT') {
    setIsAuthenticated(false);
    const toastId = 'toast-logout-' + Date.now();
    setToasts(prev => [
      ...prev,
      {
        id: toastId,
        title: 'ออกจากระบบเรียบร้อย',
        message: 'เข้าสู่หน้าเข้าสู่ระบบเต็มหน้าจอ',
        type: 'INFO',
        timestamp: new Date().toISOString(),
      }
    ]);
  }
  setAuthTransition(null);
};

  const registerUser = (userData: Omit<User, 'id' | 'avatar'> & { avatar?: string }) => {
    // การลงทะเบียนบัญชีใหม่ด้วยตนเองไม่ต้องเช็คสิทธิ์ (เป็น public action โดยเจตนา)
    const newId = 'user-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    const defaultAvatar = userData.avatar || `https://images.unsplash.com/photo-${1534528741775 + Math.floor(Math.random() * 1000)}?auto=format&fit=crop&q=80&w=250`;
    
    const createdUser: User = {
      ...userData,
      id: newId,
      avatar: defaultAvatar
    };

    setUsers(prev => [...prev, createdUser]);

    const toastId = 'toast-reg-' + Date.now();
    setToasts(prev => [
      ...prev,
      {
        id: toastId,
        title: `ลงทะเบียนสำเร็จ: ${createdUser.name}`,
        message: `กรุณาเข้าสู่ระบบด้วยชื่อผู้ใช้และรหัสผ่านของท่าน`,
        type: 'INFO',
        timestamp: new Date().toISOString()
      }
    ]);

    return createdUser;
  };

  // ★ แก้บั๊ก: เดิม addUser ไม่เช็คสิทธิ์เลย ทั้งที่ UserManager.tsx ให้เฉพาะแอดมินเห็นหน้านี้
  // ต้องกันไว้ที่ Context ด้วย ไม่งั้นใครก็เรียก addUser() ตรงๆ ผ่าน useApp() ได้
  const addUser = (userData: Omit<User, 'id' | 'avatar'> & { avatar?: string }): User | null => {
    if (!canManageUsers) {
      pushUnauthorizedToast('เพิ่มผู้ใช้งานใหม่ในระบบ');
      return null;
    }

    const newId = 'u-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const defaultAvatar = userData.avatar || `https://images.unsplash.com/photo-1534528741775?auto=format&fit=crop&q=80&w=250`;
    
    const createdUser: User = {
      ...userData,
      id: newId,
      avatar: defaultAvatar
    };

    setUsers(prev => [...prev, createdUser]);

    const toastId = 'toast-adduser-' + Date.now();
    setToasts(prev => [
      ...prev,
      {
        id: toastId,
        title: `เพิ่มผู้ใช้ใหม่สำเร็จ: ${createdUser.name}`,
        message: `ตำแหน่ง: ${createdUser.position} (${createdUser.division})`,
        type: 'INFO',
        timestamp: new Date().toISOString()
      }
    ]);

    return createdUser;
  };

  // ★ แก้บั๊ก: เดิม updateUser ไม่เช็คสิทธิ์เลย เพิ่มเช็คว่าต้องเป็นแอดมินเท่านั้น
  const updateUser = (userId: string, updatedData: Partial<User>) => {
    if (!canManageUsers) {
      pushUnauthorizedToast('แก้ไขข้อมูลผู้ใช้งานผู้อื่น');
      return;
    }

    setUsers(prev => prev.map(u => (u.id === userId ? { ...u, ...updatedData } : u)));
    if (currentUser.id === userId) {
      setCurrentUser(prev => ({ ...prev, ...updatedData }));
    }

    const toastId = 'toast-edituser-' + Date.now();
    setToasts(prev => [
      ...prev,
      {
        id: toastId,
        title: 'อัปเดตข้อมูลผู้ใช้งานเรียบร้อย',
        message: 'ปรับปรุงข้อมูลบุคลากรในระบบแล้ว',
        type: 'INFO',
        timestamp: new Date().toISOString()
      }
    ]);
  };

  // ★ แก้บั๊ก: เดิม deleteUser ไม่เช็คสิทธิ์เลย เพิ่มเช็คว่าต้องเป็นแอดมินเท่านั้น
  // และกันไม่ให้ลบบัญชีตัวเอง (ย้าย logic ป้องกันนี้จาก UserManager.tsx เข้ามาไว้ที่ Context ด้วย)
  const deleteUser = (userId: string) => {
    if (!canManageUsers) {
      pushUnauthorizedToast('ลบผู้ใช้งานออกจากระบบ');
      return;
    }

    if (userId === currentUser.id) {
      pushUnauthorizedToast('ลบบัญชีผู้ใช้งานของตนเองที่กำลังเข้าสู่ระบบอยู่');
      return;
    }

    const target = users.find(u => u.id === userId);
    setUsers(prev => prev.filter(u => u.id !== userId));

    if (target) {
      const toastId = 'toast-deluser-' + Date.now();
      setToasts(prev => [
        ...prev,
        {
          id: toastId,
          title: `ลบผู้ใช้งาน: ${target.name}`,
          message: 'นำออกจากระบบเรียบร้อยแล้ว',
          type: 'INFO',
          timestamp: new Date().toISOString()
        }
      ]);
    }
  };

  const toggleSound = () => {
    setSoundEnabled(prev => !prev);
  };

  const generateUniqueReservationId = (): string => {
    const existingNumbers = reservations
      .map(r => parseInt(r.id.replace(/^CAR-2567-/, ''), 10))
      .filter(n => !isNaN(n));
    let nextNum = (existingNumbers.length > 0 ? Math.max(...existingNumbers) : 0) + 1;
    let candidateId = `CAR-2567-${String(nextNum).padStart(3, '0')}`;
    while (reservations.some(r => r.id === candidateId)) {
      nextNum += 1;
      candidateId = `CAR-2567-${String(nextNum).padStart(3, '0')}`;
    }
    return candidateId;
  };

  const createReservation = (data: {
    purpose: string;
    destination: string;
    district: string;
    startDate: string;
    startTime: string;
    endDate: string;
    endTime: string;
    passengerCount: number;
    passengerNames: string[];
    requestedVehicleType: VehicleType | 'ANY';
    urgency: UrgencyLevel;
    officialDocNumber?: string;
    fuelBudget?: string;
    requesterSignature?: string;
  }): string => {
    // การยื่นคำขอใหม่เป็นสิทธิ์ของผู้ใช้ที่ล็อกอินทุกคนโดยเจตนา (ไม่ต้องเช็ค role เพิ่ม)
    const newId = generateUniqueReservationId();
    const runningNum = newId.replace(/^CAR-2567-/, '');
    const nowIso = new Date().toISOString();

    const newReservation: Reservation = {
      id: newId,
      officialDocNumber: data.officialDocNumber || `ยธ 0312/ว${runningNum}`,
      requester: currentUser,
      purpose: data.purpose,
      destination: data.destination,
      district: data.district,
      startDate: data.startDate,
      startTime: data.startTime,
      endDate: data.endDate,
      endTime: data.endTime,
      passengerCount: data.passengerCount,
      passengerNames: data.passengerNames,
      requestedVehicleType: data.requestedVehicleType,
      urgency: data.urgency,
      fuelBudget: data.fuelBudget || 'งบสำนักงานฯ',
      requesterSignature: data.requesterSignature,
      status: 'PENDING_HEAD', // เริ่มต้นรอหัวหน้าเห็นชอบ
      createdAt: nowIso,
      updatedAt: nowIso,
      approvalLogs: [
        {
          id: `log-${Date.now()}`,
          stepName: 'ยื่นคำขอใช้รถยนต์ราชการ',
          actionBy: currentUser.name,
          actionRole: `${currentUser.position} (${currentUser.division})`,
          status: 'PENDING_HEAD',
          timestamp: nowIso,
        },
      ],
    };

    setReservations(prev => [newReservation, ...prev]);

    // Notify head
    const headUsers = users.filter(
  u =>
    u.role === 'ADMIN' ||
    (u.role === 'HEAD' && (u.division === currentUser.division || !u.division))
);
    headUsers.forEach(head => {
      addNotificationAndToast(
        head.id,
        'มีคำขอใช้รถยนต์รอพิจารณาใหม่',
        `คำขอ #${newId} โดย ${currentUser.name} ไปยัง ${data.destination} (${data.district})`,
        newId,
        'APPROVAL'
      );
    });

    return newId;
  };

  const approveByHead = (
    reservationId: string,
    note?: string,
    signature?: string,
    headName?: string,
    headPosition?: string
  ) => {
    if (!canApproveByHead) {
      pushUnauthorizedToast('เห็นชอบคำขอในฐานะหัวหน้ากลุ่มงาน');
      return;
    }

    const targetForCheck = reservations.find(r => r.id === reservationId);
    if (!targetForCheck || targetForCheck.status !== 'PENDING_HEAD') {
      pushUnauthorizedToast('เห็นชอบคำขอนี้ (คำขออาจถูกดำเนินการไปแล้ว หรือยังไม่ถึงขั้นตอนนี้)');
      return;
    }

    const nowIso = new Date().toISOString();
    const finalHeadName = headName || currentUser.name;
    const finalHeadPosition = headPosition || currentUser.position;

    setReservations(prev =>
      prev.map(item => {
        if (item.id === reservationId) {
          const updatedLogs = [
            ...item.approvalLogs,
            {
              id: `log-${Date.now()}`,
              stepName: 'หัวหน้ากลุ่มงานพิจารณาเห็นชอบ',
              actionBy: finalHeadName,
              actionRole: `${finalHeadPosition} (${currentUser.division})`,
              status: 'PENDING_ASSIGNMENT' as ReservationStatus,
              note: note || 'เห็นชอบตามเสนอ',
              timestamp: nowIso,
            },
          ];
          return {
            ...item,
            status: 'PENDING_ASSIGNMENT' as ReservationStatus,
            approverSignature: signature || item.approverSignature,
            headSignature: signature || item.headSignature,
            headName: finalHeadName,
            headPosition: finalHeadPosition,
            headApprovedAt: nowIso,
            approvalLogs: updatedLogs,
            updatedAt: nowIso,
          };
        }
        return item;
      })
    );

    const targetRes = reservations.find(r => r.id === reservationId);
    if (targetRes) {
      addNotificationAndToast(
        targetRes.requester.id,
        'หัวหน้ากลุ่มงานเห็นชอบคำขอใช้รถแล้ว',
        `คำขอ #${reservationId} ได้รับการเห็นชอบโดย ${currentUser.name} อยู่ระหว่างจัดสรรยานพาหนะ`,
        reservationId,
        'STATUS_CHANGE'
      );
      users
  .filter(u => u.role === 'ADMIN' || u.division === 'ฝ่ายบริหารงานทั่วไป' || u.id === 'u-8')
  .forEach(fleetHandler => {
    addNotificationAndToast(fleetHandler.id, 'จัดสรรยานพาหนะและพนักงานขับรถ',
          `คำขอ #${reservationId} ผ่านการเห็นชอบแล้ว โปรดระบุรถยนต์และคนขับ`,
          reservationId,
          'ASSIGNMENT'
        );
      });
    }
  };

  const assignVehicleAndDriver = (
    reservationId: string,
    vehicleId: string,
    driverId: string,
    note?: string,
    fuelBudget?: string,
    adminSignature?: string
  ) => {
    if (!canAssignVehicle) {
      pushUnauthorizedToast('จัดสรรยานพาหนะและพนักงานขับรถ');
      return;
    }

    const targetForCheck = reservations.find(r => r.id === reservationId);
    if (!targetForCheck || targetForCheck.status !== 'PENDING_ASSIGNMENT') {
      pushUnauthorizedToast('จัดสรรรถให้คำขอนี้ (คำขออาจถูกดำเนินการไปแล้ว หรือยังไม่ถึงขั้นตอนนี้)');
      return;
    }

    const nowIso = new Date().toISOString();
    const chosenVehicle = vehicles.find(v => v.id === vehicleId);
    const chosenDriver = drivers.find(d => d.id === driverId);

    setReservations(prev =>
      prev.map(item => {
        if (item.id === reservationId) {
          const fuelInfo = fuelBudget ? ` (หมวดค่าน้ำมัน: ${fuelBudget})` : '';
          const updatedLogs = [
            ...item.approvalLogs,
            {
              id: `log-${Date.now()}`,
              stepName: 'จัดสรรยานพาหนะและพนักงานขับรถ',
              actionBy: currentUser.name,
              actionRole: `${currentUser.position}`,
              status: 'PENDING_DIRECTOR' as ReservationStatus,
              note: note || `จัดสรรรถ ${chosenVehicle?.name} (${chosenVehicle?.licensePlate}) และ พนักงานขับรถ ${chosenDriver?.name}${fuelInfo}`,
              timestamp: nowIso,
            },
          ];
          return {
            ...item,
            vehicleId,
            driverId,
            fuelBudget: fuelBudget !== undefined ? fuelBudget : item.fuelBudget,
            adminSignature: adminSignature || item.adminSignature,
            adminName: currentUser.name,
            adminApprovedAt: nowIso,
            status: 'PENDING_DIRECTOR' as ReservationStatus,
            approvalLogs: updatedLogs,
            updatedAt: nowIso,
          };
        }
        return item;
      })
    );

    users.filter(u => u.role === 'DIRECTOR').forEach(dir => {
      addNotificationAndToast(
        dir.id,
        'รอการอนุมัติใช้รถยนต์ราชการ (ขั้นสุดท้าย)',
        `คำขอ #${reservationId} จัดสรรรถ ${chosenVehicle?.licensePlate} เรียบร้อย รอการอนุมัติจาก ผอ.`,
        reservationId,
        'APPROVAL'
      );
    });

    const targetRes = reservations.find(r => r.id === reservationId);
    if (targetRes) {
      addNotificationAndToast(
        targetRes.requester.id,
        'ระบุรถและพนักงานขับรถเรียบร้อย',
        `คำขอ #${reservationId} ได้จัดสรรรถ ${chosenVehicle?.licensePlate} แล้ว รอ ผอ. อนุมัติ`,
        reservationId,
        'ASSIGNMENT'
      );
    }
  };

  const approveByDirector = (
    reservationId: string,
    note?: string,
    directorSignature?: string,
    directorPosition?: string,
    directorName?: string
  ) => {
    if (!canApproveByDirector) {
      pushUnauthorizedToast('อนุมัติคำขอในฐานะผู้อำนวยการ');
      return;
    }

    const targetForCheck = reservations.find(r => r.id === reservationId);
    if (!targetForCheck || targetForCheck.status !== 'PENDING_DIRECTOR') {
      pushUnauthorizedToast('อนุมัติคำขอนี้ (คำขออาจถูกดำเนินการไปแล้ว หรือยังไม่ถึงขั้นตอนนี้)');
      return;
    }

    const nowIso = new Date().toISOString();
    let targetRes: Reservation | undefined;

    setReservations(prev =>
      prev.map(item => {
        if (item.id === reservationId) {
          targetRes = item;
          const nameToUse = directorName || currentUser.name;
          const posToUse = directorPosition || 'ผู้อำนวยการสำนักงานคุมประพฤติจังหวัดสกลนคร';
          const updatedLogs = [
            ...item.approvalLogs,
            {
              id: `log-${Date.now()}`,
              stepName: 'ผู้อำนวยการอนุมัติ',
              actionBy: `${nameToUse} (${posToUse})`,
              actionRole: posToUse,
              status: 'APPROVED' as ReservationStatus,
              note: note || 'อนุมัติให้ใช้รถยนต์ราชการตามเสนอ',
              timestamp: nowIso,
            },
          ];
          return {
            ...item,
            directorSignature: directorSignature || item.directorSignature,
            directorName: nameToUse,
            directorPosition: posToUse,
            directorApprovedAt: nowIso,
            status: 'APPROVED' as ReservationStatus,
            approvalLogs: updatedLogs,
            updatedAt: nowIso,
          };
        }
        return item;
      })
    );

    if (targetRes) {
      addNotificationAndToast(
        targetRes.requester.id,
        'คำขอใช้รถยนต์ได้รับการอนุมัติแล้ว! 🎉',
        `ผู้อำนวยการอนุมัติคำขอ #${reservationId} ไปยัง ${targetRes.destination} เรียบร้อยแล้ว`,
        reservationId,
        'APPROVAL'
      );

      if (targetRes.vehicleId) {
        setVehicles(prev =>
          prev.map(v => (v.id === targetRes?.vehicleId && v.status === 'AVAILABLE' ? { ...v, status: 'RESERVED' } : v))
        );
      }
    }
  };

  const rejectReservation = (reservationId: string, reason: string) => {
    const targetForCheck = reservations.find(r => r.id === reservationId);
    if (!targetForCheck) return;

    const authorizedToReject =
      isAdminUser ||
      (targetForCheck.status === 'PENDING_HEAD' && canApproveByHead) ||
      (targetForCheck.status === 'PENDING_ASSIGNMENT' && canAssignVehicle) ||
      (targetForCheck.status === 'PENDING_DIRECTOR' && canApproveByDirector);

    if (!authorizedToReject) {
      pushUnauthorizedToast('ปฏิเสธคำขอนี้');
      return;
    }

    const nowIso = new Date().toISOString();
    let targetRes: Reservation | undefined;

    setReservations(prev =>
      prev.map(item => {
        if (item.id === reservationId) {
          targetRes = item;
          const updatedLogs = [
            ...item.approvalLogs,
            {
              id: `log-${Date.now()}`,
              stepName: 'ไม่อนุมัติคำขอ',
              actionBy: currentUser.name,
              actionRole: currentUser.position,
              status: 'REJECTED' as ReservationStatus,
              note: reason,
              timestamp: nowIso,
            },
          ];
          return {
            ...item,
            status: 'REJECTED' as ReservationStatus,
            rejectionReason: reason,
            approvalLogs: updatedLogs,
            updatedAt: nowIso,
          };
        }
        return item;
      })
    );

    if (targetRes) {
      addNotificationAndToast(
        targetRes.requester.id,
        'คำขอใช้รถยนต์ไม่ผ่านการอนุมัติ',
        `คำขอ #${reservationId} ถูกปฏิเสธ: "${reason}"`,
        reservationId,
        'REJECTED'
      );
    }
  };

  // ★ แก้บั๊ก: เดิม startTrip ไม่เช็คสิทธิ์เลย ใครก็เรียกได้ ตอนนี้จำกัดเฉพาะ
  // พนักงานขับรถที่ถูกจัดสรรให้คำขอนี้จริงๆ หรือแอดมิน และต้องอยู่สถานะ APPROVED เท่านั้น
  const startTrip = (reservationId: string, startMileage: number, note?: string) => {
    const targetForCheck = reservations.find(r => r.id === reservationId);
    if (!targetForCheck || targetForCheck.status !== 'APPROVED') {
      pushUnauthorizedToast('บันทึกออกเดินทางสำหรับคำขอนี้ (คำขออาจยังไม่ได้รับอนุมัติ หรือเริ่มเดินทางไปแล้ว)');
      return;
    }

    const currentDriverObj = drivers.find(
  d => d.id === currentUser.id || d.name === currentUser.name || d.phone === currentUser.phone
);
const isDriverMatch = (r) =>
  r.driverId === currentUser.id ||
  (!!currentDriverObj && r.driverId === currentDriverObj.id) ||
  drivers.find(d => d.id === r.driverId)?.name === currentUser.name;
    const isAssignedDriver =
      targetForCheck.driverId === currentUser.id ||
      (currentDriverObj && targetForCheck.driverId === currentDriverObj.id) ||
      drivers.find(d => d.id === targetForCheck.driverId)?.name === currentUser.name;

    if (!isAdminUser && !isAssignedDriver) {
      pushUnauthorizedToast('บันทึกออกเดินทางสำหรับคำขอนี้ (ต้องเป็นพนักงานขับรถที่ถูกจัดสรรให้คำขอนี้เท่านั้น)');
      return;
    }

    const nowIso = new Date().toISOString();
    let targetRes: Reservation | undefined;

    setReservations(prev =>
      prev.map(item => {
        if (item.id === reservationId) {
          targetRes = item;
          const updatedLogs = [
            ...item.approvalLogs,
            {
              id: `log-${Date.now()}`,
              stepName: 'เริ่มออกเดินทางปฏิบัติราชการ',
              actionBy: currentUser.name,
              actionRole: currentUser.position,
              status: 'IN_PROGRESS' as ReservationStatus,
              note: note || `บันทึกเลขไมล์เริ่มต้น ${startMileage.toLocaleString()} กม.`,
              timestamp: nowIso,
            },
          ];
          return {
            ...item,
            status: 'IN_PROGRESS' as ReservationStatus,
            startMileage,
            approvalLogs: updatedLogs,
            updatedAt: nowIso,
          };
        }
        return item;
      })
    );

    if (targetRes && targetRes.vehicleId) {
      setVehicles(prev =>
        prev.map(v => (v.id === targetRes?.vehicleId ? { ...v, status: 'IN_USE', currentMileage: startMileage } : v))
      );
      if (targetRes.driverId) {
        setDrivers(prev =>
          prev.map(d => (d.id === targetRes?.driverId ? { ...d, status: 'ON_TRIP' } : d))
        );
      }

      addNotificationAndToast(
        targetRes.requester.id,
        'รถยนต์เริ่มออกเดินทางแล้ว',
        `คำขอ #${reservationId} บันทึกไมล์เริ่มต้น ${startMileage.toLocaleString()} กม.`,
        reservationId,
        'STATUS_CHANGE'
      );
    }
  };

  // ★ แก้บั๊ก: เดิม completeTrip ไม่เช็คสิทธิ์เลย ตอนนี้จำกัดเฉพาะพนักงานขับรถที่ถูกจัดสรร
  // ให้คำขอนี้จริงๆ หรือแอดมิน และต้องอยู่สถานะ IN_PROGRESS เท่านั้น
  const completeTrip = (
    reservationId: string,
    endMileage: number,
    fuelExpense: number,
    note?: string
  ) => {
    const targetForCheck = reservations.find(r => r.id === reservationId);
    if (!targetForCheck || targetForCheck.status !== 'IN_PROGRESS') {
      pushUnauthorizedToast('บันทึกเสร็จสิ้นภารกิจสำหรับคำขอนี้ (คำขออาจยังไม่ได้เริ่มเดินทาง หรือเสร็จสิ้นไปแล้ว)');
      return;
    }

  const currentDriverObj = drivers.find(
  d => d.id === currentUser.id || d.name === currentUser.name || d.phone === currentUser.phone
);
const isDriverMatch = (r) =>
  r.driverId === currentUser.id ||
  (!!currentDriverObj && r.driverId === currentDriverObj.id) ||
  drivers.find(d => d.id === r.driverId)?.name === currentUser.name;
    const isAssignedDriver =
      targetForCheck.driverId === currentUser.id ||
      (currentDriverObj && targetForCheck.driverId === currentDriverObj.id) ||
      drivers.find(d => d.id === targetForCheck.driverId)?.name === currentUser.name;

    if (!isAdminUser && !isAssignedDriver) {
      pushUnauthorizedToast('บันทึกเสร็จสิ้นภารกิจสำหรับคำขอนี้ (ต้องเป็นพนักงานขับรถที่ถูกจัดสรรให้คำขอนี้เท่านั้น)');
      return;
    }

    const nowIso = new Date().toISOString();
    let targetRes: Reservation | undefined;

    setReservations(prev =>
      prev.map(item => {
        if (item.id === reservationId) {
          targetRes = item;
          const distance = item.startMileage ? endMileage - item.startMileage : 0;
          const updatedLogs = [
            ...item.approvalLogs,
            {
              id: `log-${Date.now()}`,
              stepName: 'เสร็จสิ้นภารกิจ คืนรถยนต์',
              actionBy: currentUser.name,
              actionRole: currentUser.position,
              status: 'COMPLETED' as ReservationStatus,
              note: note || `เสร็จสิ้นภารกิจ เลขไมล์สิ้นสุด ${endMileage.toLocaleString()} กม. (รวมระยะทาง ${distance} กม., ค่าน้ำมัน ${fuelExpense} บาท)`,
              timestamp: nowIso,
            },
          ];
          return {
            ...item,
            status: 'COMPLETED' as ReservationStatus,
            endMileage,
            fuelExpense,
            approvalLogs: updatedLogs,
            updatedAt: nowIso,
          };
        }
        return item;
      })
    );

    if (targetRes && targetRes.vehicleId) {
      setVehicles(prev =>
        prev.map(v => (v.id === targetRes?.vehicleId ? { ...v, status: 'AVAILABLE', currentMileage: endMileage } : v))
      );
      if (targetRes.driverId) {
        setDrivers(prev =>
          prev.map(d => (d.id === targetRes?.driverId ? { ...d, status: 'AVAILABLE' } : d))
        );
      }

      addNotificationAndToast(
        targetRes.requester.id,
        'เสร็จสิ้นภารกิจ คืนรถยนต์เรียบร้อย',
        `คำขอ #${reservationId} คืนรถยนต์สำเร็จ บันทึกระยะทางและค่าน้ำมันเรียบร้อย`,
        reservationId,
        'STATUS_CHANGE'
      );
    }
  };

  // ★ แก้บั๊กหลัก: เดิม cancelReservation ไม่มีการเช็คสิทธิ์เลยแม้แต่นิดเดียว
  // (canUserCancelThisReservation() เดิมอยู่แค่ใน ReservationDetailModal.tsx เป็น UI-level เท่านั้น
  // ใครก็เรียก cancelReservation() ตรงๆ ผ่าน useApp() ยกเลิกคำขอใครก็ได้) ย้าย logic เดิมมาไว้ที่นี่แทน
  const cancelReservation = (reservationId: string, reason: string) => {
    const targetForCheck = reservations.find(r => r.id === reservationId);
    if (!targetForCheck) return;

    if (!canCancelReservation(targetForCheck)) {
      pushUnauthorizedToast('ยกเลิกคำขอนี้ (คำขออาจถูกดำเนินการไปแล้ว หรือไม่มีสิทธิ์ในขั้นตอนปัจจุบัน)');
      return;
    }

    const nowIso = new Date().toISOString();
    setReservations(prev =>
      prev.map(item => {
        if (item.id === reservationId) {
          const updatedLogs = [
            ...item.approvalLogs,
            {
              id: `log-${Date.now()}`,
              stepName: 'ยกเลิกคำขอใช้รถยนต์',
              actionBy: currentUser.name,
              actionRole: currentUser.position,
              status: 'CANCELLED' as ReservationStatus,
              note: reason,
              timestamp: nowIso,
            },
          ];
          return {
            ...item,
            status: 'CANCELLED' as ReservationStatus,
            rejectionReason: reason,
            approvalLogs: updatedLogs,
            updatedAt: nowIso,
          };
        }
        return item;
      })
    );
  };

  // ★ แก้บั๊ก: เดิม updateReservation ไม่เช็คสิทธิ์เลย เพิ่มเช็คตามสิทธิ์แก้ไขคำขอ
  // (หัวหน้ากลุ่ม/แอดมินแก้ได้ทุกสถานะ, ผู้ยื่นคำขอเองแก้ได้เฉพาะตอน PENDING_HEAD)
  const updateReservation = (reservationId: string, updatedData: Partial<Reservation>) => {
    const targetForCheck = reservations.find(r => r.id === reservationId);
    if (!targetForCheck) return;

    if (!canUpdateReservation(targetForCheck)) {
      pushUnauthorizedToast('แก้ไขรายละเอียดคำขอนี้');
      return;
    }

    const nowIso = new Date().toISOString();
    setReservations(prev =>
      prev.map(item => {
        if (item.id === reservationId) {
          const updatedLogs = [
            ...item.approvalLogs,
            {
              id: `log-${Date.now()}`,
              stepName: 'แก้ไขข้อมูลคำขอใช้รถยนต์',
              actionBy: currentUser.name,
              actionRole: currentUser.position,
              status: item.status,
              note: 'แก้ไขปรับปรุงรายละเอียดคำขอใช้รถยนต์เรียบร้อยแล้ว',
              timestamp: nowIso,
            },
          ];
          return {
            ...item,
            ...updatedData,
            approvalLogs: updatedLogs,
            updatedAt: nowIso,
          };
        }
        return item;
      })
    );
  };

  const markNotificationRead = (id: string) => {
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications(prev =>
      prev.map(n => (n.userId === currentUser.id ? { ...n, read: true } : n))
    );
  };

  // ★ แก้บั๊ก: เดิม updateVehicleStatus ไม่เช็คสิทธิ์เลย ทั้งที่ FleetManager.tsx ให้เฉพาะ
  // admin/director/fleet handler เห็นหน้านี้ ต้องกันไว้ที่ Context ด้วย
  const updateVehicleStatus = (vehicleId: string, status: Vehicle['status'], notes?: string) => {
    if (!canManageFleet) {
      pushUnauthorizedToast('เปลี่ยนสถานะรถยนต์');
      return;
    }
    setVehicles(prev =>
      prev.map(v => (v.id === vehicleId ? { ...v, status, notes: notes || v.notes } : v))
    );
  };

  // ★ แก้บั๊ก: เดิม updateDriverStatus ไม่เช็คสิทธิ์เลย
  const updateDriverStatus = (driverId: string, status: Driver['status']) => {
    if (!canManageFleet) {
      pushUnauthorizedToast('เปลี่ยนสถานะพนักงานขับรถ');
      return;
    }
    setDrivers(prev => prev.map(d => (d.id === driverId ? { ...d, status } : d)));
  };

  // ★ แก้บั๊ก: เดิม updateVehicle ไม่เช็คสิทธิ์เลย
  const updateVehicle = (vehicleId: string, updatedData: Partial<Vehicle>) => {
    if (!canManageFleet) {
      pushUnauthorizedToast('แก้ไขข้อมูลรถยนต์');
      return;
    }
    setVehicles(prev =>
      prev.map(v => (v.id === vehicleId ? { ...v, ...updatedData } : v))
    );
  };

  // ★ แก้บั๊ก: เดิม updateDriver ไม่เช็คสิทธิ์เลย
  const updateDriver = (driverId: string, updatedData: Partial<Driver>) => {
    if (!canManageFleet) {
      pushUnauthorizedToast('แก้ไขข้อมูลพนักงานขับรถ');
      return;
    }
    setDrivers(prev =>
      prev.map(d => (d.id === driverId ? { ...d, ...updatedData } : d))
    );
  };

  const resetToInitialData = () => {
    if (!isAdminUser) {
      pushUnauthorizedToast('รีเซ็ตข้อมูลระบบกลับสู่ค่าเริ่มต้น');
      return;
    }
    setVehicles(MOCK_VEHICLES);
    setDrivers(MOCK_DRIVERS);
    setReservations(INITIAL_RESERVATIONS);
    setNotifications(INITIAL_NOTIFICATIONS);
    localStorage.removeItem(`${LOCAL_STORAGE_KEY}_vehicles`);
    localStorage.removeItem(`${LOCAL_STORAGE_KEY}_drivers`);
    localStorage.removeItem(`${LOCAL_STORAGE_KEY}_reservations`);
    localStorage.removeItem(`${LOCAL_STORAGE_KEY}_notifs`);
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        users,
        reservations,
        vehicles,
        drivers,
        notifications,
        toasts,
        soundEnabled,
        selectedReservationId,
        isAuthenticated,
        authTransition,
        completeAuthTransition,
        avatarPresets,
        addAvatarPreset,
        removeAvatarPreset,
        switchUser,
        login,
        logout,
        registerUser,
        addUser,
        updateUser,
        deleteUser,
        setToasts,
        toggleSound,
        setSelectedReservationId,
        dismissToast,
        createReservation,
        approveByHead,
        assignVehicleAndDriver,
        approveByDirector,
        rejectReservation,
        startTrip,
        completeTrip,
        cancelReservation,
        updateReservation,
        markNotificationRead,
        markAllNotificationsRead,
        updateVehicleStatus,
        updateDriverStatus,
        updateVehicle,
        updateDriver,
        resetToInitialData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};