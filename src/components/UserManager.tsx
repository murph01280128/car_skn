import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { User, UserRole } from '../types';
import {
  Users,
  UserPlus,
  ShieldCheck,
  Search,
  Filter,
  Edit,
  Trash2,
  Download,
  FileSpreadsheet,
  X,
  Building2,
  Phone,
  UserCheck,
  CheckCircle2,
  RefreshCw,
  Send,
  Lock,
  Plus,
  Image as ImageIcon,
  Info
} from 'lucide-react';

export const UserManager: React.FC = () => {
  const {
    users,
    currentUser,
    addUser,
    updateUser,
    deleteUser,
    setToasts,
    avatarPresets = [],
    addAvatarPreset,
    removeAvatarPreset,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [divisionFilter, setDivisionFilter] = useState<string>('ALL');

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);

  // New/Edit User Form State
  const [formData, setFormData] = useState({
    name: '',
    position: '',
    division: 'กลุ่มยุทธศาสตร์ฯ',
    role: 'STAFF' as UserRole,
    email: '',
    phone: '',
    username: '',
        avatar: '', 
  });

  // Sync / Export states
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'success' | 'error'>('idle');

  // Avatar Preset Gallery management (สำหรับให้ผู้ใช้เลือกตอนลงทะเบียนบัญชีใหม่)
  const [newPresetUrl, setNewPresetUrl] = useState('');

  const divisionsList = [
    'กลุ่มยุทธศาสตร์ฯ',
    'กลุ่มคุมประพฤติพื้นที่ 1',
    'กลุ่มคุมประพฤติพื้นที่ 2',
    'กลุ่มคุมประพฤติพื้นที่ 3',
    'ฝ่ายบริหารงานทั่วไป',
    'ผู้อำนวยการสำนักงานฯ',
  ];

  const rolesMap: Record<UserRole, { label: string; bg: string; text: string }> = {
    STAFF: { label: 'เจ้าหน้าที่สำนักงาน', bg: 'bg-slate-100', text: 'text-slate-700' },
    HEAD: { label: 'หัวหน้ากลุ่มงาน', bg: 'bg-amber-100', text: 'text-amber-800' },
    DIRECTOR: { label: 'ผู้อำนวยการ', bg: 'bg-purple-100', text: 'text-purple-800' },
    DRIVER: { label: 'พนักงานขับรถ', bg: 'bg-blue-100', text: 'text-blue-800' },
    ADMIN: { label: 'ผู้ดูแลระบบ (Admin)', bg: 'bg-rose-100', text: 'text-rose-800' },
  };

  const filteredUsers = users.filter(u => {
    const matchSearch =
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.position.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.division.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.phone && u.phone.includes(searchTerm));

    if (!matchSearch) return false;
    if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
    if (divisionFilter !== 'ALL' && u.division !== divisionFilter) return false;

    return true;
  });

  const handleOpenAddModal = () => {
    setFormData({
      name: '',
      position: 'พนักงานคุมประพฤติ',
      division: 'กลุ่มยุทธศาสตร์ฯ',
      role: 'STAFF',
      email: '',
      phone: '',
      username: '',
            avatar: '', 
    });
    setEditingUser(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (user: User) => {
    setEditingUser(user);
    setFormData({
      name: user.name,
      position: user.position,
      division: user.division,
      role: user.role,
      email: user.email || '',
      phone: user.phone || '',
      username: user.username || '',
            avatar: user.avatar || '',
    });
    setIsAddModalOpen(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert('กรุณากรอกชื่อ-นามสกุล');
      return;
    }

    const trimmedUsername = formData.username.trim();
    if (trimmedUsername) {
      const duplicate = users.some(
        u =>
          u.username?.toLowerCase() === trimmedUsername.toLowerCase() &&
          (!editingUser || u.id !== editingUser.id)
      );
      if (duplicate) {
        alert('ชื่อผู้ใช้นี้มีในระบบแล้ว กรุณาใช้ชื่อผู้ใช้อื่น');
        return;
      }
    }

    const defaultAvatar =
      formData.avatar.trim() ||
      `https://images.unsplash.com/photo-${1534528741775 + Math.floor(Math.random() * 1000)}?auto=format&fit=crop&q=80&w=250`;

    if (editingUser) {
      updateUser(editingUser.id, {
        name: formData.name.trim(),
        position: formData.position.trim(),
        division: formData.division,
        role: formData.role,
        email: editingUser.email || '-',
        phone: formData.phone.trim(),
        username: formData.username.trim(),
        avatar: defaultAvatar,
      });
    } else {
      addUser({
        name: formData.name.trim(),
        position: formData.position.trim(),
        division: formData.division,
        role: formData.role,
        email: '-',
        phone: formData.phone.trim(),
        username: formData.username.trim(),
        avatar: defaultAvatar,
      });
    }

    setIsAddModalOpen(false);
    setEditingUser(null);
  };

  const handleAddAvatarPreset = () => {
    if (!newPresetUrl.trim()) return;
    addAvatarPreset(newPresetUrl.trim());
    setNewPresetUrl('');
  };

  const handleDeleteConfirm = () => {
    if (!deletingUser) return;
    if (deletingUser.id === currentUser.id) {
      alert('ท่านไม่สามารถลบบัญชีผู้ใช้งานของตนเองที่กำลังเข้าสู่ระบบอยู่ได้');
      setDeletingUser(null);
      return;
    }
    deleteUser(deletingUser.id);
    setDeletingUser(null);
  };

  // Export Users List to CSV
  const handleExportUsersCSV = () => {
    const headers = ['รหัสผู้ใช้', 'ชื่อ-นามสกุล', 'ตำแหน่ง', 'กลุ่มงาน/ฝ่าย', 'บทบาท', 'เบอร์โทรศัพท์'];
    const rows = users.map(u => [
      `"${u.id}"`,
      `"${u.name}"`,
      `"${u.position}"`,
      `"${u.division}"`,
      `"${rolesMap[u.role]?.label || u.role}"`,
      `"${u.phone || '-'}"`,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `รายชื่อผู้ใช้งาน_สำนักงานคุมประพฤติ_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Sync Users to Webhook if available
  const handleSyncUsersToWebhook = async () => {
    const webhookUrl = localStorage.getItem('car_app_google_sheets_webhook') || '';
    if (!webhookUrl) {
      alert('ยังไม่ได้ระบุ Google Apps Script Web App URL กรุณาไปที่เมนู "Google Sheets & จัดเก็บ" เพื่อตั้งค่า URL');
      return;
    }

    setIsSyncing(true);
    setSyncStatus('idle');

    try {
      const payload = {
        type: 'USERS_SYNC',
        users: users.map(u => ({
          id: u.id,
          name: u.name,
          position: u.position,
          division: u.division,
          role: rolesMap[u.role]?.label || u.role,
          email: u.email || '-',
          phone: u.phone || '-',
        })),
      };

      await fetch(webhookUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      setSyncStatus('success');
      setTimeout(() => setSyncStatus('idle'), 4000);
    } catch (err) {
      console.error(err);
      setSyncStatus('error');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-bold border border-white/15 backdrop-blur-md">
            <ShieldCheck className="w-4 h-4" />
            <span>ระบบบริหารจัดการผู้ใช้งาน (Admin Panel)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            จัดการรายชื่อผู้ลงทะเบียน & สิทธิ์ใช้งาน
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm max-w-xl">
            ตรวจสอบ เพิ่ม แก้ไข และส่งออกข้อมูลรายชื่อข้าราชการ พนักงานคุมประพฤติ และผู้ขอใช้งานระบบ
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <button
            onClick={handleExportUsersCSV}
            className="flex-1 md:flex-none px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-extrabold text-xs flex items-center justify-center gap-2 transition shadow-md cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>ส่งออก CSV (เข้า Google Sheets)</span>
          </button>

          <button
            onClick={handleSyncUsersToWebhook}
            disabled={isSyncing}
            className="flex-1 md:flex-none px-4 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-extrabold text-xs flex items-center justify-center gap-2 transition shadow-md cursor-pointer disabled:opacity-50"
          >
            {isSyncing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />}
            <span>ซิงค์ลง Google Sheets</span>
          </button>

          <button
            onClick={handleOpenAddModal}
            className="w-full md:w-auto px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-black text-xs flex items-center justify-center gap-2 transition shadow-lg cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>เพิ่มผู้ใช้งานใหม่</span>
          </button>
        </div>
      </div>

      {syncStatus === 'success' && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          <span>ส่งข้อมูลรายชื่อผู้ลงทะเบียนไปยัง Google Sheets Web App เรียบร้อยแล้ว!</span>
        </div>
      )}

      {/* Stats Quick Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-black">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-500">ผู้ใช้งานทั้งหมด</div>
            <div className="text-lg font-black text-slate-900">{users.length} คน</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-black">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-500">เจ้าหน้าที่ทั่วไป</div>
            <div className="text-lg font-black text-slate-900">
              {users.filter(u => u.role === 'STAFF').length} คน
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-black">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-amber-800">หัวหน้ากลุ่มงาน</div>
            <div className="text-lg font-black text-slate-900">
              {users.filter(u => u.role === 'HEAD').length} คน
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-black">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-blue-800">พนักงานขับรถ</div>
            <div className="text-lg font-black text-slate-900">
              {users.filter(u => u.role === 'DRIVER').length} คน
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center gap-3 col-span-2 sm:col-span-1">
          <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center font-black">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-purple-800">ผู้อำนวยการ/แอดมิน</div>
            <div className="text-lg font-black text-slate-900">
              {users.filter(u => u.role === 'DIRECTOR' || u.role === 'ADMIN').length} คน
            </div>
          </div>
        </div>
      </div>

      {/* Avatar Preset Gallery Management (คลังรูปโปรไฟล์สำหรับผู้ลงทะเบียนใหม่) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-amber-600" />
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                คลังรูปโปรไฟล์สำหรับผู้ลงทะเบียนใหม่ ({avatarPresets.length} รูป)
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                ผู้ใช้ที่ลงทะเบียนบัญชีเองจะเลือกได้เฉพาะรูปจากคลังนี้เท่านั้น มีแต่แอดมินที่เพิ่ม/ลบรูปในคลังได้
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Add new preset URL */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <input
              type="text"
              value={newPresetUrl}
              onChange={e => setNewPresetUrl(e.target.value)}
              placeholder="วาง URL รูปภาพที่ต้องการเพิ่มเข้าคลัง (เช่น จาก Google Drive หรือ Unsplash)"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 font-medium text-slate-900 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddAvatarPreset}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-black text-xs flex items-center justify-center gap-2 transition shadow-md cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มรูปเข้าคลัง</span>
            </button>
          </div>

          {/* Preset thumbnails grid */}
          {avatarPresets.length === 0 ? (
            <div className="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-2xl border border-slate-200">
              ยังไม่มีรูปในคลัง กรุณาเพิ่มรูปอย่างน้อย 1 รูป เพื่อให้ผู้ใช้เลือกตอนลงทะเบียน
            </div>
          ) : (
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
              {avatarPresets.map((url, idx) => (
                <div key={url + idx} className="relative group">
                  <img
                    src={url}
                    alt={`รูปโปรไฟล์ตัวอย่างที่ ${idx + 1}`}
                    className="w-full aspect-square rounded-2xl object-cover border border-slate-200 bg-slate-100"
                    onError={e => {
                      (e.currentTarget as HTMLImageElement).src =
                        'https://images.unsplash.com/photo-1534528741775?auto=format&fit=crop&q=80&w=250';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => removeAvatarPreset(url)}
                    className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition cursor-pointer"
                    title="ลบรูปนี้ออกจากคลัง"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-start gap-2 text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
            <Info className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
            <span>
              การลบรูปออกจากคลังจะไม่กระทบรูปโปรไฟล์ของผู้ใช้ที่เลือกไปแล้วก่อนหน้านี้
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="ค้นหาชื่อ, ตำแหน่ง, กลุ่มงาน หรือเบอร์โทรศัพท์..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">ทุกบทบาทสิทธิ์ (All Roles)</option>
              <option value="STAFF">เจ้าหน้าที่ทั่วไป (STAFF)</option>
              <option value="HEAD">หัวหน้ากลุ่มงาน (HEAD)</option>
              <option value="DRIVER">พนักงานขับรถ (DRIVER)</option>
              <option value="DIRECTOR">ผู้อำนวยการ (DIRECTOR)</option>
              <option value="ADMIN">ผู้ดูแลระบบ (ADMIN)</option>
            </select>

            <select
              value={divisionFilter}
              onChange={e => setDivisionFilter(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">ทุกกลุ่มงาน/ฝ่าย</option>
              {divisionsList.map(d => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Users Table / Grid */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-600" />
            <h3 className="text-sm font-extrabold text-slate-900">
              รายชื่อผู้ใช้งานทั้งหมดในระบบ ({filteredUsers.length} จาก {users.length} คน)
            </h3>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-100/80 text-slate-800 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">ผู้ใช้งาน</th>
                <th className="py-3.5 px-4">ตำแหน่ง</th>
                <th className="py-3.5 px-4">กลุ่มงาน / ฝ่าย</th>
                <th className="py-3.5 px-4">บทบาทสิทธิ์</th>
                <th className="py-3.5 px-4">การติดต่อ</th>
                <th className="py-3.5 px-4 text-center">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 font-bold">
                    ไม่พบข้อมูลผู้ใช้งานที่ตรงตามเงื่อนไขค้นหา
                  </td>
                </tr>
              ) : (
                filteredUsers.map(user => {
                  const roleBadge = rolesMap[user.role] || rolesMap.STAFF;
                  const isCurrent = user.id === currentUser.id;

                  return (
                    <tr key={user.id} className="hover:bg-amber-50/40 transition">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={user.avatar}
                            alt={user.name}
                            className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <div className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                              <span>{user.name}</span>
                              {isCurrent && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                  ท่าน
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400">ID: {user.id}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-slate-800">
                        {user.position}
                      </td>

                      <td className="py-3.5 px-4 text-slate-700">
                        <div className="flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          <span>{user.division}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-black ${roleBadge.bg} ${roleBadge.text}`}>
                          {roleBadge.label}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-slate-600 text-[11px]">
                        {user.phone ? (
                          <div className="flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{user.phone}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenEditModal(user)}
                            className="p-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs transition cursor-pointer"
                            title="แก้ไขข้อมูลผู้ใช้"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => setDeletingUser(user)}
                            disabled={isCurrent}
                            className="p-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold text-xs transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            title={isCurrent ? 'ไม่สามารถลบตัวเองได้' : 'ลบผู้ใช้'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Add/Edit User */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-200 relative space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                  {editingUser ? <Edit className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {editingUser ? 'แก้ไขข้อมูลผู้ใช้งาน' : 'เพิ่มผู้ใช้งานใหม่'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    กรอกข้อมูลบุคลากรเพื่อลงทะเบียนใช้งานในระบบ
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-2 rounded-xl hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  ชื่อ-นามสกุล <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="เช่น นายสมชาย ใจดี"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">ตำแหน่ง</label>
                  <input
                    type="text"
                    required
                    value={formData.position}
                    onChange={e => setFormData({ ...formData, position: e.target.value })}
                    placeholder="เช่น พนักงานคุมประพฤติชำนาญการ"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-medium text-slate-900 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">กลุ่มงาน / ฝ่าย</label>
                  <select
                    value={formData.division}
                    onChange={e => setFormData({ ...formData, division: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold text-slate-900 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  >
                    {divisionsList.map(d => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  บทบาทสิทธิ์อนุมัติ (Role)
                </label>
                <select
                  value={formData.role}
                  onChange={e => setFormData({ ...formData, role: e.target.value as UserRole })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-extrabold text-slate-900 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none bg-amber-50"
                >
                  <option value="STAFF">เจ้าหน้าที่สำนักงาน</option>
                  <option value="HEAD">หัวหน้ากลุ่มงาน / ฝ่าย</option>
                  <option value="DRIVER">พนักงานขับรถ</option>
                  <option value="DIRECTOR">ผู้อำนวยการ</option>
                  <option value="ADMIN">ผู้ดูแลระบบ</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">เบอร์โทรศัพท์</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="08X-XXX-XXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-medium text-slate-900 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              {/* Avatar Section */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="block font-bold text-slate-800">
                  รูปโปรไฟล์ (อวตาร์)
                </label>
                <div className="flex items-center gap-3">
                  <img
                    src={formData.avatar || 'https://images.unsplash.com/photo-1534528741775?auto=format&fit=crop&q=80&w=250'}
                    alt="ตัวอย่างรูปโปรไฟล์"
                    className="w-12 h-12 rounded-full object-cover border-2 border-amber-400 shrink-0 bg-slate-100 shadow-sm"
                    onError={e => {
                      (e.currentTarget as HTMLImageElement).src =
                        'https://images.unsplash.com/photo-1534528741775?auto=format&fit=crop&q=80&w=250';
                    }}
                  />
                  <div className="flex-1 space-y-1">
                    <input
                      type="text"
                      value={formData.avatar}
                      onChange={e => setFormData({ ...formData, avatar: e.target.value })}
                      placeholder="วาง URL รูปภาพ (เช่น จาก Google Drive หรือ Unsplash)"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-medium text-slate-900 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-slate-400">
                      ระบุ URL รูปภาพ หรือเลือกรูปตัวอย่างจากคลังด้านล่าง
                    </p>
                  </div>
                </div>

                {/* Preset Selector */}
                {avatarPresets && avatarPresets.length > 0 && (
                  <div className="pt-1">
                    <span className="text-[11px] font-semibold text-slate-600 block mb-1.5">
                      หรือคลิกเลือกรูปโปรไฟล์จากคลัง:
                    </span>
                    <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto p-2 bg-slate-50 rounded-xl border border-slate-200">
                      {avatarPresets.map((url, idx) => (
                        <button
                          key={url + idx}
                          type="button"
                          onClick={() => setFormData({ ...formData, avatar: url })}
                          className={`w-9 h-9 rounded-full overflow-hidden border-2 transition cursor-pointer shrink-0 ${
                            formData.avatar === url
                              ? 'border-amber-500 ring-2 ring-amber-300 scale-105'
                              : 'border-slate-200 hover:border-amber-400 opacity-80 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={url}
                            alt={`Preset ${idx + 1}`}
                            className="w-full h-full object-cover"
                            onError={e => {
                              (e.currentTarget as HTMLImageElement).src =
                                'https://images.unsplash.com/photo-1534528741775?auto=format&fit=crop&q=80&w=250';
                            }}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black cursor-pointer shadow-md"
                >
                  {editingUser ? 'บันทึกการแก้ไข' : 'เพิ่มผู้ใช้ใหม่'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Delete Confirm */}
      {deletingUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 mx-auto flex items-center justify-center font-bold">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                ยืนยันการลบผู้ใช้?
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                ท่านกำลังจะลบ <strong>{deletingUser.name}</strong> ({deletingUser.position}) ออกจากระบบ
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setDeletingUser(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs cursor-pointer shadow-md"
              >
                ยืนยันลบ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};