import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  UserCheck,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  Sparkles,
  ShieldCheck,
  Building2,
  Check,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { UserRole } from '../types';

export const LoginScreen: React.FC = () => {
  const { users, switchUser, registerUser, login, avatarPresets = [] } = useApp();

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
      setLoginError('กรุณาระบุชื่อผู้ใช้ หรือเลือกบัญชีทดสอบระบบด้านล่าง');
      return;
    }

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
    <div className="fixed inset-0 z-[200] w-screen h-screen overflow-y-auto bg-slate-900 flex flex-col items-center justify-center p-4 sm:p-8">
      {/* Background Painting Art Image */}
      <div
        className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `linear-gradient(to bottom, rgba(15, 23, 42, 0.3), rgba(15, 23, 42, 0.45)), url('https://lh3.googleusercontent.com/d/1fiCY9eULmpOQnLXNA-jHH6_n615WgXaa')`
        }}
      />

      <div className="relative z-10 w-full max-w-4xl flex flex-col items-center justify-center my-auto py-6">
        {/* TOP BRANDING HEADER WITH 2 CIRCULAR LOGOS */}
        <div className="flex flex-col items-center text-center space-y-2 mb-6">
          <div className="flex items-center gap-4">
            {/* Logo 1: Garuda Emblem */}
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white shadow-2xl p-2 border-2 border-white/90 flex items-center justify-center shrink-0 ring-4 ring-black/10">
              <img
                src="https://lh3.googleusercontent.com/d/1byqvwkR5K-TVh6ae3fNBqj-dw4MPl3IE"
                alt="ตราครุฑ"
                className="w-16 h-16 sm:w-18 sm:h-18 object-contain"
                referrerPolicy="no-referrer"
                onError={e => {
                  (e.currentTarget as HTMLImageElement).src =
                    'https://drive.google.com/thumbnail?id=1byqvwkR5K-TVh6ae3fNBqj-dw4MPl3IE&sz=w1000';
                }}
              />
            </div>

            {/* Logo 2: Department Emblem */}
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white shadow-2xl p-2 border-2 border-white/90 flex items-center justify-center shrink-0 ring-4 ring-black/10">
              <img
                src="https://lh3.googleusercontent.com/d/1l38rJI1LNh_6uP4yMLM0n4veHhKA06sX"
                alt="ตราสำนักงานคุมประพฤติ"
                className="w-16 h-16 sm:w-18 sm:h-18 object-contain"
                referrerPolicy="no-referrer"
                onError={e => {
                  (e.currentTarget as HTMLImageElement).src =
                    'https://drive.google.com/thumbnail?id=1l38rJI1LNh_6uP4yMLM0n4veHhKA06sX&sz=w1000';
                }}
              />
            </div>
          </div>
        </div>

        {/* CENTERED SPLIT LOGIN / REGISTER CARD BOX */}
        <div className="w-full bg-white/95 backdrop-blur-md rounded-3xl shadow-2xl border border-white/80 overflow-hidden min-h-[440px] flex flex-col md:flex-row transition-all duration-300">
          <AnimatePresence mode="wait">
            {mode === 'LOGIN' ? (
              /* ================= MODE 1: LOGIN ================= */
              <motion.div
                key="login-panel"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.25 }}
                className="w-full flex flex-col md:flex-row"
              >
                {/* Left Panel: Form */}
                <div className="w-full md:w-1/2 p-6 sm:p-10 flex flex-col justify-center space-y-4">
                  <div className="text-center md:text-left">
                    <h2 className="text-2xl sm:text-3xl font-black text-blue-950">
                      เข้าสู่ระบบ
                    </h2>
                    <p className="text-xs text-slate-500 mt-1 font-medium">
                      กรุณาระบุชื่อผู้ใช้และรหัสผ่านเพื่อเข้าใช้งานระบบ
                    </p>
                  </div>

                  <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                    <div>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
                        <input
                          type="text"
                          value={loginUsername}
                          onChange={e => setLoginUsername(e.target.value)}
                          placeholder="ชื่อผู้ใช้ / อีเมล"
                          className="w-full pl-11 pr-4 py-3 bg-slate-100 text-slate-900 rounded-full border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white font-medium transition"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={loginPassword}
                          onChange={e => setLoginPassword(e.target.value)}
                          placeholder="รหัสผ่าน"
                          className="w-full pl-11 pr-11 py-3 bg-slate-100 text-slate-900 rounded-full border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white font-medium transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-600 px-1">
                      <label className="flex items-center gap-1.5 cursor-pointer select-none">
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
                        onClick={() => alert('หากลืมรหัสผ่าน กรุณาติดต่อฝ่ายบริหารงานทั่วไป สำนักงานคุมประพฤติจังหวัดสกลนคร')}
                        className="text-blue-700 hover:underline font-bold cursor-pointer"
                      >
                        ลืมรหัสผ่าน?
                      </button>
                    </div>

                    {loginNotice && (
                      <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-2xl flex items-start gap-2.5 text-xs font-bold text-emerald-800">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{loginNotice}</span>
                      </div>
                    )}

                    {loginError && (
                      <p className="text-[11px] text-rose-600 font-bold bg-rose-50 p-2.5 rounded-xl border border-rose-200">
                        {loginError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="w-full py-3 px-6 rounded-full bg-gradient-to-r from-blue-700 to-indigo-800 hover:from-blue-800 hover:to-indigo-900 text-white font-black text-xs sm:text-sm shadow-md hover:shadow-lg transition cursor-pointer active:scale-98"
                    >
                      เข้าสู่ระบบ
                    </button>
                  </form>
                </div>

                {/* Right Panel: Blue Gradient Overlay */}
                <div className="w-full md:w-1/2 bg-gradient-to-br from-blue-600 via-indigo-700 to-blue-900 text-white p-6 sm:p-10 flex flex-col items-center justify-center text-center space-y-4">
                  <h3 className="text-2xl sm:text-3xl font-black tracking-tight">
                    ยินดีต้อนรับ
                  </h3>
                  <div className="space-y-2 text-xs sm:text-sm text-blue-100 font-medium leading-relaxed max-w-xs">
                    <p className="font-bold text-white text-sm sm:text-base">
                      เข้าสู่ระบบการขอใช้รถยนต์
                      <br />
                      สำนักงานคุมประพฤติจังหวัดสกลนคร
                    </p>
                    <p className="opacity-90 pt-2 text-xs">
                      กรณีไม่มีบัญชีผู้เข้าใช้ระบบ
                      <br />
                      กรุณาดำเนินการลงทะเบียนก่อนเข้าสู่ระบบ
                    </p>
                  </div>

                  <button
                    onClick={() => setMode('REGISTER')}
                    className="mt-4 px-8 py-2.5 rounded-full border-2 border-white text-white font-extrabold text-xs sm:text-sm hover:bg-white hover:text-blue-900 shadow-md transition cursor-pointer active:scale-98"
                  >
                    ลงทะเบียน
                  </button>
                </div>
              </motion.div>
            ) : (
              /* ================= MODE 2: REGISTER ================= */
              <motion.div
                key="register-panel"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.25 }}
                className="w-full flex flex-col md:flex-row"
              >
                {/* Left Panel: Blue Gradient Overlay */}
                <div className="w-full md:w-1/2 bg-gradient-to-br from-blue-600 via-indigo-700 to-blue-900 text-white p-6 sm:p-10 flex flex-col items-center justify-center text-center space-y-4 order-2 md:order-1">
                  <h3 className="text-2xl sm:text-3xl font-black tracking-tight">
                    ยินดีต้อนรับ
                  </h3>
                  <div className="space-y-2 text-xs sm:text-sm text-blue-100 font-medium leading-relaxed max-w-xs">
                    <p className="font-bold text-white text-sm sm:text-base">
                      เข้าสู่ระบบการขอใช้รถยนต์
                      <br />
                      สำนักงานคุมประพฤติจังหวัดสกลนคร
                    </p>
                    <p className="opacity-90 pt-2 text-xs">
                      กรณีมีบัญชีผู้เข้าใช้ระบบอยู่แล้ว
                      <br />
                      กรุณาดำเนินการเข้าสู่ระบบ
                    </p>
                  </div>

                  <button
                    onClick={() => setMode('LOGIN')}
                    className="mt-4 px-8 py-2.5 rounded-full border-2 border-white text-white font-extrabold text-xs sm:text-sm hover:bg-white hover:text-blue-900 shadow-md transition cursor-pointer active:scale-98"
                  >
                    เข้าสู่ระบบ
                  </button>
                </div>

                {/* Right Panel: Form */}
                <div className="w-full md:w-1/2 p-6 sm:p-10 flex flex-col justify-center space-y-3 order-1 md:order-2">
                  <div className="text-center md:text-left">
                    <h2 className="text-2xl sm:text-3xl font-black text-blue-950">
                      ลงทะเบียน
                    </h2>
                    <p className="text-xs text-slate-500 mt-1 font-medium">
                      กรอกข้อมูลเจ้าหน้าที่เพื่อสร้างบัญชีใหม่
                    </p>
                  </div>

                  <form onSubmit={handleRegisterSubmit} className="space-y-2.5">
                    <div>
                      <input
                        type="text"
                        value={regUsername}
                        onChange={e => setRegUsername(e.target.value)}
                        placeholder="ชื่อผู้ใช้ (Username)"
                        className="w-full px-4 py-2.5 bg-slate-100 text-slate-900 rounded-full border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white font-medium"
                      />
                    </div>

                    <div>
                      <input
                        type="password"
                        value={regPassword}
                        onChange={e => setRegPassword(e.target.value)}
                        placeholder="รหัสผ่าน (Password)"
                        className="w-full px-4 py-2.5 bg-slate-100 text-slate-900 rounded-full border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white font-medium"
                      />
                    </div>

                    <div>
                      <input
                        type="text"
                        value={regFullName}
                        onChange={e => setRegFullName(e.target.value)}
                        placeholder="ชื่อ-สกุล (เช่น นายสมชาย ใจดี)"
                        className="w-full px-4 py-2.5 bg-slate-100 text-slate-900 rounded-full border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white font-medium"
                      />
                    </div>

                    <div>
                      <input
                        type="text"
                        value={regPosition}
                        onChange={e => setRegPosition(e.target.value)}
                        placeholder="ตำแหน่ง (เช่น นักคุมประพฤติชำนาญการ)"
                        className="w-full px-4 py-2.5 bg-slate-100 text-slate-900 rounded-full border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white font-medium"
                      />
                    </div>

                    <div>
                      <select
                        value={regDepartment}
                        onChange={e => setRegDepartment(e.target.value)}
                        className="w-full px-4 py-2.5 bg-slate-100 text-slate-900 rounded-full border border-slate-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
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
                        className="w-full px-4 py-2.5 bg-slate-100 text-slate-900 rounded-full border border-slate-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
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
                      className="w-full py-2.5 px-6 rounded-full bg-gradient-to-r from-blue-700 to-indigo-800 hover:from-blue-800 hover:to-indigo-900 text-white font-black text-xs sm:text-sm shadow-md transition cursor-pointer active:scale-98"
                    >
                      ลงทะเบียน
                    </button>
                  </form>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* System copyright footer */}
        <p className="mt-4 text-xs text-white/90 font-bold drop-shadow-md text-center">
          ระบบการขอใช้รถยนต์ สำนักงานคุมประพฤติจังหวัดสกลนคร
        </p>
      </div>
    </div>
  );
};