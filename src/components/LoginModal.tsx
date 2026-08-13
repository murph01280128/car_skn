import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  X,
  UserCheck,
  Shield,
  Building2,
  Lock,
  User as UserIcon,
  Check,
  ArrowRight,
  Sparkles,
  HelpCircle,
  Eye,
  EyeOff,
  Briefcase,
  Users,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { UserRole } from '../types';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose }) => {
  const { currentUser, users, switchUser, registerUser, avatarPresets = [] } = useApp();

  const [mode, setMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Login form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginNotice, setLoginNotice] = useState('');

  // Register form state
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regPosition, setRegPosition] = useState('');
  const [regDepartment, setRegDepartment] = useState('กลุ่มยุทธศาสตร์ฯ');
  const [regRole, setRegRole] = useState<UserRole>('STAFF');
  const [regAvatar, setRegAvatar] = useState('');
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');

  if (!isOpen) return null;

  const departmentsList = [
    'กลุ่มยุทธศาสตร์ฯ',
    'กลุ่มคุมประพฤติพื้นที่ 1',
    'กลุ่มคุมประพฤติพื้นที่ 2',
    'กลุ่มคุมประพฤติพื้นที่ 3',
    'ฝ่ายบริหารงานทั่วไป'
  ];

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!loginUsername.trim()) {
      setLoginError('กรุณาระบุชื่อผู้ใช้ หรือเลือกบัญชีตัวอย่าง');
      return;
    }

    // Find matching user by username, email, or name substring
const term = loginUsername.trim().toLowerCase();
const found = users.find(
  u =>
    u.username?.toLowerCase() === term ||
    u.email.toLowerCase() === term
);

if (!found) {
  setLoginError('ไม่พบบัญชีผู้ใช้...');
  return;
}

if (found.password) {
  if (!loginPassword.trim() || loginPassword !== found.password) {
    setLoginError('รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
    return;
  }
}

login(found.id); // หรือ switchUser(found.id) ใน LoginModal
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setRegSuccess('');

    if (!regUsername.trim()) {
      setRegError('กรุณากรอกชื่อผู้ใช้');
      return;
    }
    if (!regPassword.trim()) {
      setRegError('กรุณากรอกรหัสผ่าน');
      return;
    }
    if (!regFullName.trim()) {
      setRegError('กรุณากรอกชื่อ-นามสกุล');
      return;
    }
    if (!regPosition.trim()) {
      setRegError('กรุณากรอกตำแหน่ง');
      return;
    }

    // Check duplicate username
    const exists = users.some(u => u.username?.toLowerCase() === regUsername.trim().toLowerCase());
    if (exists) {
      setRegError('ชื่อผู้ใช้นี้มีในระบบแล้ว กรุณาใช้ชื่อผู้ใช้อื่น');
      return;
    }

    const isHead = regRole === 'HEAD';

    const newAcc = registerUser({
      name: regFullName.trim(),
      position: regPosition.trim(),
      division: regDepartment,
      role: regRole,
      email: `${regUsername.trim().toLowerCase()}@probation.go.th`,
      phone: '042-711-XXX',
      username: regUsername.trim(),
      password: regPassword.trim(),
      isHeadOfDivision: isHead,
      avatar: regAvatar || undefined
    });

    setLoginUsername(regUsername.trim());
    setLoginPassword('');
    setLoginError('');
    setLoginNotice(`ลงทะเบียนสำเร็จเรียบร้อย! คุณ ${newAcc.name} กรุณากรอกรหัสผ่านอีกครั้งเพื่อเข้าสู่ระบบ`);
    setRegUsername('');
    setRegPassword('');
    setRegFullName('');
    setRegPosition('');
    setRegAvatar('');
    setRegError('');
    setRegSuccess('');
    setMode('LOGIN');
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      {/* Background image overlay using the provided Sakon Nakhon painting art */}
      <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-0" onClick={onClose} />
      
      {/* Container with Google Drive Image Background */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        className="relative z-10 w-full max-w-4xl min-h-[620px] rounded-3xl shadow-2xl overflow-hidden border border-white/40 flex flex-col items-center justify-between p-6 sm:p-10 my-auto bg-cover bg-center"
        style={{
          backgroundImage: `linear-gradient(to bottom, rgba(15, 23, 42, 0.35), rgba(15, 23, 42, 0.5)), url('https://lh3.googleusercontent.com/d/1fiCY9eULmpOQnLXNA-jHH6_n615WgXaa')`,
        }}
      >
        {/* Fallback image handler */}
        <img
          src="https://lh3.googleusercontent.com/d/1fiCY9eULmpOQnLXNA-jHH6_n615WgXaa"
          alt="bg-fallback"
          className="hidden"
          onError={e => {
            const parent = e.currentTarget.parentElement;
            if (parent) {
              parent.style.backgroundImage = `linear-gradient(to bottom, rgba(15, 23, 42, 0.35), rgba(15, 23, 42, 0.5)), url('https://drive.google.com/thumbnail?id=1fiCY9eULmpOQnLXNA-jHH6_n615WgXaa&sz=w2000')`;
            }
          }}
        />

        {/* Top Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2.5 rounded-full bg-slate-900/60 hover:bg-slate-900/80 text-white transition cursor-pointer border border-white/20 z-20"
          title="ปิดหน้าต่าง"
        >
          <X className="w-5 h-5" />
        </button>

        {/* TOP BRANDING HEADER WITH 2 CIRCULAR LOGOS */}
        <div className="flex flex-col items-center text-center space-y-2 mb-6">
          <div className="flex items-center gap-3">
            {/* Logo 1: Garuda Emblem */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white shadow-xl p-1.5 border-2 border-white/80 flex items-center justify-center shrink-0">
              <img
                src="https://lh3.googleusercontent.com/d/1byqvwkR5K-TVh6ae3fNBqj-dw4MPl3IE"
                alt="ตราครุฑ"
                className="w-12 h-12 sm:w-14 sm:h-14 object-contain"
                referrerPolicy="no-referrer"
                onError={e => {
                  (e.currentTarget as HTMLImageElement).src =
                    'https://drive.google.com/thumbnail?id=1byqvwkR5K-TVh6ae3fNBqj-dw4MPl3IE&sz=w1000';
                }}
              />
            </div>

            {/* Logo 2: Department Emblem */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white shadow-xl p-1.5 border-2 border-white/80 flex items-center justify-center shrink-0">
              <img
                src="https://lh3.googleusercontent.com/d/1l38rJI1LNh_6uP4yMLM0n4veHhKA06sX"
                alt="ตราสำนักงานคุมประพฤติ"
                className="w-12 h-12 sm:w-14 sm:h-14 object-contain"
                referrerPolicy="no-referrer"
                onError={e => {
                  (e.currentTarget as HTMLImageElement).src =
                    'https://drive.google.com/thumbnail?id=1l38rJI1LNh_6uP4yMLM0n4veHhKA06sX&sz=w1000';
                }}
              />
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-white drop-shadow-md tracking-tight mt-2">
            ระบบการขอใช้รถยนต์
          </h1>
          <p className="text-sm sm:text-base font-bold text-white/95 drop-shadow-sm">
            สำนักงานคุมประพฤติจังหวัดสกลนคร
          </p>
        </div>

        {/* SPLIT LOGIN / REGISTER CARD BOX */}
        <div className="w-full max-w-3xl bg-white/95 backdrop-blur-md rounded-3xl shadow-2xl border border-white/80 overflow-hidden min-h-[420px] flex flex-col md:flex-row transition-all duration-300">
          
          <AnimatePresence mode="wait">
            {mode === 'LOGIN' ? (
              /* ================= MODE 1: LOGIN ================= */
              <motion.div
                key="login-panel"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.25 }}
                className="w-full flex flex-col md:flex-row"
              >
                {/* Left Panel: White Form */}
                <div className="w-full md:w-1/2 p-6 sm:p-8 flex flex-col justify-center space-y-4">
                  <div className="text-center md:text-left mb-1">
                    <h2 className="text-2xl font-black text-blue-950">
                      เข้าสู่ระบบ
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      ระบุชื่อผู้ใช้และรหัสผ่านเข้าใช้งานระบบ
                    </p>
                  </div>

                  <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                    <div>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        <input
                          type="text"
                          value={loginUsername}
                          onChange={e => setLoginUsername(e.target.value)}
                          placeholder="ชื่อผู้ใช้ / อีเมล"
                          className="w-full pl-10 pr-3 py-2.5 bg-slate-100 text-slate-900 rounded-full border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white font-medium transition"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={loginPassword}
                          onChange={e => setLoginPassword(e.target.value)}
                          placeholder="รหัสผ่าน"
                          className="w-full pl-10 pr-10 py-2.5 bg-slate-100 text-slate-900 rounded-full border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white font-medium transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-600 px-1">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={e => setRememberMe(e.target.checked)}
                          className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                        />
                        <span>จดจำฉัน</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => alert('หากลืมรหัสผ่าน กรุณาติดต่อฝ่ายบริหารงานทั่วไป เพื่อขอรีเซ็ตรหัสผ่าน')}
                        className="text-blue-700 hover:underline font-bold cursor-pointer"
                      >
                        ลืมรหัสผ่าน?
                      </button>
                    </div>

                    {loginNotice && (
                      <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded-xl flex items-start gap-2 text-[11px] font-bold text-emerald-800">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{loginNotice}</span>
                      </div>
                    )}

                    {loginError && (
                      <p className="text-[11px] text-rose-600 font-bold bg-rose-50 p-2 rounded-xl border border-rose-200">
                        {loginError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="w-full py-2.5 px-6 rounded-full bg-gradient-to-r from-blue-700 to-indigo-800 hover:from-blue-800 hover:to-indigo-900 text-white font-black text-xs shadow-md transition cursor-pointer active:scale-98"
                    >
                      เข้าสู่ระบบ
                    </button>
                  </form>
                </div>

                {/* Right Panel: Blue Gradient Welcome Overlay */}
                <div className="w-full md:w-1/2 bg-gradient-to-br from-blue-600 via-indigo-700 to-blue-900 text-white p-6 sm:p-8 flex flex-col items-center justify-center text-center space-y-4">
                  <h3 className="text-2xl font-black tracking-tight">
                    ยินดีต้อนรับ
                  </h3>
                  <div className="space-y-2 text-xs text-blue-100 font-medium leading-relaxed max-w-xs">
                    <p className="font-bold text-white text-sm">
                      เข้าสู่ระบบการขอใช้รถยนต์
                      <br />
                      สำนักงานคุมประพฤติจังหวัดสกลนคร
                    </p>
                    <p className="opacity-90 pt-2">
                      กรณีไม่มีบัญชีผู้เข้าใช้ระบบ
                      <br />
                      กรุณาดำเนินการลงทะเบียนก่อนเข้าสู่ระบบ
                    </p>
                  </div>

                  <button
                    onClick={() => setMode('REGISTER')}
                    className="mt-4 px-8 py-2.5 rounded-full border-2 border-white text-white font-extrabold text-xs hover:bg-white hover:text-blue-900 shadow-md transition cursor-pointer active:scale-98"
                  >
                    ลงทะเบียน
                  </button>
                </div>
              </motion.div>
            ) : (
              /* ================= MODE 2: REGISTER ================= */
              <motion.div
                key="register-panel"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
                className="w-full flex flex-col md:flex-row"
              >
                {/* Left Panel: Blue Gradient Overlay */}
                <div className="w-full md:w-1/2 bg-gradient-to-br from-blue-600 via-indigo-700 to-blue-900 text-white p-6 sm:p-8 flex flex-col items-center justify-center text-center space-y-4 order-2 md:order-1">
                  <h3 className="text-2xl font-black tracking-tight">
                    ยินดีต้อนรับ
                  </h3>
                  <div className="space-y-2 text-xs text-blue-100 font-medium leading-relaxed max-w-xs">
                    <p className="font-bold text-white text-sm">
                      เข้าสู่ระบบการขอใช้รถยนต์
                      <br />
                      สำนักงานคุมประพฤติจังหวัดสกลนคร
                    </p>
                    <p className="opacity-90 pt-2">
                      กรณีมีบัญชีผู้เข้าใช้ระบบแล้ว
                      <br />
                      กรุณาดำเนินการเข้าสู่ระบบ
                    </p>
                  </div>

                  <button
                    onClick={() => setMode('LOGIN')}
                    className="mt-4 px-8 py-2.5 rounded-full border-2 border-white text-white font-extrabold text-xs hover:bg-white hover:text-blue-900 shadow-md transition cursor-pointer active:scale-98"
                  >
                    เข้าสู่ระบบ
                  </button>
                </div>

                {/* Right Panel: White Form */}
                <div className="w-full md:w-1/2 p-6 sm:p-8 flex flex-col justify-center space-y-3 order-1 md:order-2">
                  <div className="text-center md:text-left">
                    <h2 className="text-2xl font-black text-blue-950">
                      ลงทะเบียน
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      กรอกข้อมูลเพื่อสร้างบัญชีผู้เข้าใช้งานใหม่
                    </p>
                  </div>

                  <form onSubmit={handleRegisterSubmit} className="space-y-2.5">
                    <div>
                      <input
                        type="text"
                        value={regUsername}
                        onChange={e => setRegUsername(e.target.value)}
                        placeholder="ชื่อผู้ใช้ (Username)"
                        className="w-full px-4 py-2 bg-slate-100 text-slate-900 rounded-full border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white font-medium"
                      />
                    </div>

                    <div>
                      <input
                        type="password"
                        value={regPassword}
                        onChange={e => setRegPassword(e.target.value)}
                        placeholder="รหัสผ่าน (Password)"
                        className="w-full px-4 py-2 bg-slate-100 text-slate-900 rounded-full border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white font-medium"
                      />
                    </div>

                    <div>
                      <input
                        type="text"
                        value={regFullName}
                        onChange={e => setRegFullName(e.target.value)}
                        placeholder="ชื่อ-สกุล (เช่น นายสมชาย ใจดี)"
                        className="w-full px-4 py-2 bg-slate-100 text-slate-900 rounded-full border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white font-medium"
                      />
                    </div>

                    <div>
                      <input
                        type="text"
                        value={regPosition}
                        onChange={e => setRegPosition(e.target.value)}
                        placeholder="ตำแหน่ง (เช่น นักคุมประพฤติชำนาญการ)"
                        className="w-full px-4 py-2 bg-slate-100 text-slate-900 rounded-full border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white font-medium"
                      />
                    </div>

                    <div>
                      <select
                        value={regDepartment}
                        onChange={e => setRegDepartment(e.target.value)}
                        className="w-full px-4 py-2 bg-slate-100 text-slate-900 rounded-full border border-slate-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
                      >
                        {departmentsList.map(dept => (
                          <option key={dept} value={dept}>{dept}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <select
                        value={regRole}
                        onChange={e => setRegRole(e.target.value as UserRole)}
                        className="w-full px-4 py-2 bg-slate-100 text-slate-900 rounded-full border border-slate-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
                      >
                        <option value="STAFF">เจ้าหน้าที่สำนักงาน</option>
                        <option value="DRIVER">พนักงานขับรถยนต์</option>
                      </select>
                    </div>

                    {/* Avatar Preset Picker (จากคลังรูปที่แอดมินเพิ่มไว้) */}
                    {avatarPresets.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center gap-2 px-1">
                          <img
                            src={regAvatar || avatarPresets[0]}
                            alt="ตัวอย่างรูปโปรไฟล์"
                            className="w-9 h-9 rounded-full object-cover border-2 border-blue-400 shrink-0 bg-slate-100"
                            onError={e => {
                              (e.currentTarget as HTMLImageElement).src =
                                'https://images.unsplash.com/photo-1534528741775?auto=format&fit=crop&q=80&w=250';
                            }}
                          />
                          <span className="text-[11px] font-semibold text-slate-600">
                            เลือกรูปโปรไฟล์ (ไม่บังคับ)
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto p-2 bg-slate-100 rounded-2xl border border-slate-200">
                          {avatarPresets.map((url, idx) => (
                            <button
                              key={url + idx}
                              type="button"
                              onClick={() => setRegAvatar(prev => (prev === url ? '' : url))}
                              className={`w-9 h-9 rounded-full overflow-hidden border-2 transition cursor-pointer shrink-0 ${
                                regAvatar === url
                                  ? 'border-blue-600 ring-2 ring-blue-300 scale-105'
                                  : 'border-slate-200 hover:border-blue-400 opacity-80 hover:opacity-100'
                              }`}
                              title="เลือกรูปนี้"
                            >
                              <img
                                src={url}
                                alt={`ตัวเลือกที่ ${idx + 1}`}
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

                    {regError && (
                      <p className="text-[11px] text-rose-600 font-bold bg-rose-50 p-2 rounded-xl border border-rose-200">
                        {regError}
                      </p>
                    )}

                    {regSuccess && (
                      <p className="text-[11px] text-emerald-700 font-bold bg-emerald-50 p-2 rounded-xl border border-emerald-200">
                        {regSuccess}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="w-full py-2.5 px-6 rounded-full bg-gradient-to-r from-blue-700 to-indigo-800 hover:from-blue-800 hover:to-indigo-900 text-white font-black text-xs shadow-md transition cursor-pointer active:scale-98"
                    >
                      ลงทะเบียน
                    </button>
                  </form>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>

        {/* Footer Current Login Info */}
        <div className="mt-4 text-xs text-white/90 font-medium flex items-center gap-2 drop-shadow-md">
          <UserCheck className="w-4 h-4 text-amber-300" />
          <span>บัญชีที่กำลังใช้งานปัจจุบัน: <strong>{currentUser.name}</strong> ({currentUser.position})</span>
        </div>

      </motion.div>
    </div>
  );
};