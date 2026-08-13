import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Vehicle, Driver, VehicleType, VehicleStatus, DriverStatus } from '../types';
import { Truck, Wrench, CheckCircle2, AlertTriangle, ShieldCheck, User, Users, Phone, Fuel, Gauge, Lock, ShieldAlert, Edit2, X, Save } from 'lucide-react';

export const FleetManager: React.FC = () => {
  const { currentUser, vehicles, drivers, updateVehicleStatus, updateDriverStatus, updateVehicle, updateDriver } = useApp();

  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);

  // Check if current user has admin / vehicle manager rights
  const isAdmin =
    currentUser.role === 'ADMIN' ||
    currentUser.role === 'DIRECTOR' ||
    currentUser.division === 'ฝ่ายบริหารงานทั่วไป' ||
    currentUser.id === 'u-8';

  if (!isAdmin) {
    return (
      <div className="p-8 max-w-2xl mx-auto my-12 rounded-3xl bg-white border border-slate-200 shadow-xl text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
          <Lock className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-bold border border-rose-200 inline-block">
            เฉพาะผู้ดูแลระบบ (Admin)
          </span>
          <h2 className="text-xl font-black text-slate-900">
            สงวนสิทธิ์การจัดการยานพาหนะและพนักงานขับรถ
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed max-w-md mx-auto">
            หน้าร้านการบริหารรถยนต์และพนักงานขับรถยนต์นี้ อนุญาตให้เฉพาะผู้ดูแลระบบ (Admin) และหัวหน้าฝ่ายบริหารงานทั่วไป เข้าถึงเพื่อจัดการและเปลี่ยนสถานะรถยนต์เท่านั้น
          </p>
        </div>

        <div className="pt-2 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left text-xs space-y-1 text-slate-600">
          <p className="font-bold text-slate-800">ผู้มีสิทธิ์ใช้งานหน้านี้:</p>
          <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-600">
            <li>หัวหน้าฝ่ายบริหารงานทั่วไป (เช่น นางสาวรัตนา สุขเจริญ)</li>
            <li>ผู้อำนวยการสำนักงานคุมประพฤติจังหวัดสกลนคร</li>
            <li>ผู้ดูแลระบบประจำสำนักงาน (Admin)</li>
          </ul>
        </div>
      </div>
    );
  }

  const getVehicleStatusBadge = (st: string) => {
    switch (st) {
      case 'AVAILABLE':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">พร้อมใช้งาน</span>;
      case 'IN_USE':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200 animate-pulse">กำลังปฏิบัติงาน</span>;
      case 'MAINTENANCE':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">ส่งซ่อมบำรุง</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">สำรองการจอง</span>;
    }
  };

  const getDriverStatusBadge = (st: string) => {
    switch (st) {
      case 'AVAILABLE':
        return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800">ปฏิบัติงานพร้อม</span>;
      case 'ON_TRIP':
        return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800 animate-pulse">ออกปฏิบัติงาน</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-700">ลากิจ/ลาป่วย</span>;
    }
  };

  const handleSaveVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVehicle) return;
    updateVehicle(editingVehicle.id, {
      name: editingVehicle.name,
      licensePlate: editingVehicle.licensePlate,
      type: editingVehicle.type,
      seatingCapacity: Number(editingVehicle.seatingCapacity) || 1,
      currentMileage: Number(editingVehicle.currentMileage) || 0,
      fuelType: editingVehicle.fuelType,
      status: editingVehicle.status,
      notes: editingVehicle.notes || '',
      image: editingVehicle.image,
    });
    setEditingVehicle(null);
  };

  const handleSaveDriver = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDriver) return;
    updateDriver(editingDriver.id, {
      name: editingDriver.name,
      phone: editingDriver.phone,
      licenseNo: editingDriver.licenseNo,
      status: editingDriver.status,
      avatar: editingDriver.avatar,
    });
    setEditingDriver(null);
  };

  return (
    <div className="space-y-8">
      
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-white text-slate-900 shadow-sm border border-slate-200 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
              สำนักงานคุมประพฤติจังหวัดสกลนคร
            </span>
            <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">การบริหารยานพาหนะและพนักงานขับรถยนต์</h2>
          </div>
        </div>

        <div className="text-right hidden sm:block">
          <div className="text-xs text-slate-600 font-medium">ยานพาหนะส่วนกลาง</div>
          <div className="text-lg font-bold text-amber-700">{vehicles.length} คัน</div>
        </div>
      </div>

      {/* Vehicles Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Truck className="w-5 h-5 text-blue-900" />
            รายการรถยนต์ราชการ
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {vehicles.map(v => (
            <div
              key={v.id}
              className="p-5 rounded-3xl bg-white border border-slate-200 shadow-md hover:shadow-lg transition space-y-4 relative"
            >
              <div className="flex items-start gap-4">
                <img
                  src={v.image}
                  alt={v.name}
                  className="w-28 h-20 rounded-2xl object-contain bg-slate-50 ring-2 ring-slate-200 p-1 shadow-xs shrink-0"
                  referrerPolicy="no-referrer"
                  onError={e => {
                    const fallbackId = v.image.includes('1l38rJI1LNh_6uP4yMLM0n4veHhKA06sX')
                      ? '1l38rJI1LNh_6uP4yMLM0n4veHhKA06sX'
                      : '1byqvwkR5K-TVh6ae3fNBqj-dw4MPl3IE';
                    (e.currentTarget as HTMLImageElement).src =
                      `https://drive.google.com/thumbnail?id=${fallbackId}&sz=w1000`;
                  }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-extrabold text-blue-900 bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-200">
                      {v.licensePlate}
                    </span>
                    <div className="flex items-center gap-2">
                      {getVehicleStatusBadge(v.status)}
                      <button
                        onClick={() => setEditingVehicle({ ...v })}
                        className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 transition flex items-center gap-1 text-xs font-bold"
                        title="แก้ไขข้อมูลรถยนต์"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">แก้ไข</span>
                      </button>
                    </div>
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 truncate">{v.name}</h4>
                  
                  <div className="text-xs text-slate-500 mt-1 flex flex-wrap gap-3">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" /> {v.seatingCapacity} ที่นั่ง
                    </span>
                    <span className="flex items-center gap-1">
                      <Fuel className="w-3.5 h-3.5 text-slate-400" /> {v.fuelType}
                    </span>
                  </div>

                  <div className="text-xs text-slate-700 font-semibold mt-2 flex items-center gap-1">
                    <Gauge className="w-3.5 h-3.5 text-blue-600" />
                    เลขไมล์ปัจจุบัน: <strong>{v.currentMileage.toLocaleString()} กม.</strong>
                  </div>
                </div>
              </div>

              {v.notes && (
                <div className="p-3 rounded-xl bg-slate-50 text-slate-600 text-xs border border-slate-100">
                  {v.notes}
                </div>
              )}

              {/* Status Update Quick Action */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-400">เปลี่ยนสถานะรถ:</span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => updateVehicleStatus(v.id, 'AVAILABLE', 'พร้อมใช้งานปกติ')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                      v.status === 'AVAILABLE'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    พร้อมใช้งาน
                  </button>
                  <button
                    onClick={() => updateVehicleStatus(v.id, 'MAINTENANCE', 'ส่งซ่อมบำรุงประจำระยะ')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                      v.status === 'MAINTENANCE'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    ส่งซ่อมบำรุง
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Drivers List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <User className="w-5 h-5 text-blue-900" />
            พนักงานขับรถยนต์ประจำสำนักงาน
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {drivers.map(d => (
            <div
              key={d.id}
              className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs hover:shadow-md transition space-y-3 relative"
            >
              <div className="flex items-center gap-3">
                <img
                  src={d.avatar}
                  alt={d.name}
                  className="w-11 h-11 rounded-full object-cover ring-2 ring-slate-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-900 truncate">{d.name}</h4>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    {getDriverStatusBadge(d.status)}
                    <button
                      onClick={() => setEditingDriver({ ...d })}
                      className="p-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 transition flex items-center gap-1 text-[11px] font-bold"
                      title="แก้ไขข้อมูลพนักงานขับรถ"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>แก้ไข</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-600 space-y-1 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <div className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{d.phone}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Edit Vehicle Modal */}
      {editingVehicle && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 border border-slate-200 shadow-2xl my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">แก้ไขข้อมูลรถยนต์</h3>
                  <p className="text-xs text-slate-500">ทะเบียน {editingVehicle.licensePlate}</p>
                </div>
              </div>
              <button
                onClick={() => setEditingVehicle(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveVehicle} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">ชื่อรถ / ยี่ห้อรุ่น</label>
                <input
                  type="text"
                  required
                  value={editingVehicle.name}
                  onChange={e => setEditingVehicle({ ...editingVehicle, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs text-slate-800 font-medium bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">หมายเลขทะเบียน</label>
                  <input
                    type="text"
                    required
                    value={editingVehicle.licensePlate}
                    onChange={e => setEditingVehicle({ ...editingVehicle, licensePlate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs text-slate-800 font-medium bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">ประเภทรถ</label>
                  <select
                    value={editingVehicle.type}
                    onChange={e => setEditingVehicle({ ...editingVehicle, type: e.target.value as VehicleType })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs text-slate-800 font-medium bg-white"
                  >
                    <option value="VAN">รถตู้ (VAN)</option>
                    <option value="PICKUP_4WD">รถกระบะ 4WD (PICKUP_4WD)</option>
                    <option value="SEDAN">รถเก๋ง (SEDAN)</option>
                    <option value="SUV">รถ SUV / อเนกประสงค์ (SUV)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">จำนวนที่นั่ง</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={editingVehicle.seatingCapacity}
                    onChange={e => setEditingVehicle({ ...editingVehicle, seatingCapacity: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs text-slate-800 font-medium bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">ประเภทน้ำมัน</label>
                  <input
                    type="text"
                    required
                    value={editingVehicle.fuelType}
                    onChange={e => setEditingVehicle({ ...editingVehicle, fuelType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs text-slate-800 font-medium bg-white"
                    placeholder="เช่น ดีเซล B7, แก๊สโซฮอล์ 95"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">เลขไมล์ปัจจุบัน (กม.)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editingVehicle.currentMileage}
                    onChange={e => setEditingVehicle({ ...editingVehicle, currentMileage: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs text-slate-800 font-medium bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">สถานะรถ</label>
                  <select
                    value={editingVehicle.status}
                    onChange={e => setEditingVehicle({ ...editingVehicle, status: e.target.value as VehicleStatus })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs text-slate-800 font-medium bg-white"
                  >
                    <option value="AVAILABLE">พร้อมใช้งาน (AVAILABLE)</option>
                    <option value="IN_USE">กำลังปฏิบัติงาน (IN_USE)</option>
                    <option value="MAINTENANCE">ส่งซ่อมบำรุง (MAINTENANCE)</option>
                    <option value="RESERVED">สำรองการจอง (RESERVED)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">URL รูปภาพรถยนต์</label>
                <input
                  type="text"
                  value={editingVehicle.image}
                  onChange={e => setEditingVehicle({ ...editingVehicle, image: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs text-slate-800 font-medium bg-white"
                  placeholder="https://..."
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">หมายเหตุเพิ่มเติม</label>
                <textarea
                  rows={2}
                  value={editingVehicle.notes || ''}
                  onChange={e => setEditingVehicle({ ...editingVehicle, notes: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs text-slate-800 font-medium bg-white resize-none"
                  placeholder="รายละเอียดเพิ่มเติมหรือสถานะเครื่องยนต์"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingVehicle(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold transition"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold transition flex items-center gap-1.5 shadow-sm"
                >
                  <Save className="w-4 h-4" />
                  <span>บันทึกการแก้ไข</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Driver Modal */}
      {editingDriver && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-5 border border-slate-200 shadow-2xl my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">แก้ไขข้อมูลพนักงานขับรถ</h3>
                  <p className="text-xs text-slate-500">{editingDriver.name}</p>
                </div>
              </div>
              <button
                onClick={() => setEditingDriver(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDriver} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">ชื่อ-นามสกุล</label>
                <input
                  type="text"
                  required
                  value={editingDriver.name}
                  onChange={e => setEditingDriver({ ...editingDriver, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs text-slate-800 font-medium bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">เบอร์โทรศัพท์</label>
                <input
                  type="text"
                  required
                  value={editingDriver.phone}
                  onChange={e => setEditingDriver({ ...editingDriver, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs text-slate-800 font-medium bg-white"
                  placeholder="เช่น 081-234-5678"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">สถานะการปฏิบัติงาน</label>
                <select
                  value={editingDriver.status}
                  onChange={e => setEditingDriver({ ...editingDriver, status: e.target.value as DriverStatus })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs text-slate-800 font-medium bg-white"
                >
                  <option value="AVAILABLE">ปฏิบัติงานพร้อม (AVAILABLE)</option>
                  <option value="ON_TRIP">ออกปฏิบัติงาน (ON_TRIP)</option>
                  <option value="LEAVE">ลากิจ/ลาป่วย (LEAVE)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">URL รูปโปรไฟล์ (Avatar)</label>
                <input
                  type="text"
                  value={editingDriver.avatar}
                  onChange={e => setEditingDriver({ ...editingDriver, avatar: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs text-slate-800 font-medium bg-white"
                  placeholder="https://..."
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingDriver(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold transition"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold transition flex items-center gap-1.5 shadow-sm"
                >
                  <Save className="w-4 h-4" />
                  <span>บันทึกการแก้ไข</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

