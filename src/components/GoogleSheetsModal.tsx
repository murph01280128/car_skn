import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  FileSpreadsheet,
  Download,
  CheckCircle2,
  Copy,
  ExternalLink,
  HelpCircle,
  Database,
  X,
  Share2,
  RefreshCw,
  Send
} from 'lucide-react';

interface GoogleSheetsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GoogleSheetsModal: React.FC<GoogleSheetsModalProps> = ({ isOpen, onClose }) => {
  const { reservations, vehicles, drivers, users } = useApp();

  const [webhookUrl, setWebhookUrl] = useState<string>(() => {
    return localStorage.getItem('car_app_google_sheets_webhook') || '';
  });
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [copiedScript, setCopiedScript] = useState(false);

  if (!isOpen) return null;

  // Sample Google Apps Script template for automated Google Sheets sync
  const appsScriptCode = `function doGet(e) {
  return ContentService.createTextOutput("Google Sheets Web App is Active! (ระบบพร้อมรับข้อมูลเรียบร้อยแล้ว)")
    .setMimeType(ContentService.MimeType.TEXT);
}

function doPost(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var data = JSON.parse(e.postData.contents);
  
  // กรณีซิงค์รายชื่อผู้ใช้งาน
  if (data && data.type === 'USERS_SYNC') {
    var userSheet = ss.getSheetByName("รายชื่อผู้ใช้งาน") || ss.insertSheet("รายชื่อผู้ใช้งาน");
    if (userSheet.getLastRow() === 0) {
      userSheet.appendRow(["รหัสผู้ใช้", "ชื่อ-นามสกุล", "ตำแหน่ง", "กลุ่มงาน/ฝ่าย", "บทบาทสิทธิ์", "อีเมล", "เบอร์โทรศัพท์"]);
    }
    data.users.forEach(function(u) {
      userSheet.appendRow([u.id, u.name, u.position, u.division, u.role, u.email, u.phone]);
    });
    return ContentService.createTextOutput(JSON.stringify({ status: "success" })).setMimeType(ContentService.MimeType.JSON);
  }

  // กรณีซิงค์คำขอใช้รถยนต์
  var sheet = ss.getActiveSheet();
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "เลขที่คำขอ", "สถานะ", "ผู้ขอใช้รถ", "ฝ่าย/กลุ่มงาน", 
      "วัตถุประสงค์", "สถานที่ราชการ", "วันที่เดินทางไป", "เวลาเดินทางไป",
      "วันที่เดินทางกลับ", "เวลาเดินทางกลับ", "รถยนต์ที่จัดสรร", "พนักงานขับรถ", "หมวดค่าน้ำมัน"
    ]);
  }
  
  if (Array.isArray(data)) {
    data.forEach(function(r) {
      sheet.appendRow([
        r.id, r.status, r.applicantName || (r.requester ? r.requester.name : ""), r.department || (r.requester ? r.requester.division : ""),
        r.purpose, r.destination, r.startDate, r.startTime,
        r.endDate, r.endTime, r.vehicleName, r.driverName, r.fuelBudget
      ]);
    });
  } else {
    sheet.appendRow([
      data.id, data.status, data.applicantName || (data.requester ? data.requester.name : ""), data.department || (data.requester ? data.requester.division : ""),
      data.purpose, data.destination, data.startDate, data.startTime,
      data.endDate, data.endTime, data.vehicleName, data.driverName, data.fuelBudget
    ]);
  }
  
  return ContentService.createTextOutput(JSON.stringify({ status: "success" }))
    .setMimeType(ContentService.MimeType.JSON);
}`;

  const handleCopyScript = () => {
    navigator.clipboard.writeText(appsScriptCode);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2500);
  };

  const handleSaveWebhook = () => {
    localStorage.setItem('car_app_google_sheets_webhook', webhookUrl.trim());
    setSyncStatus('idle');
  };

  const handleExportCSV = () => {
    const headers = [
      'เลขที่คำขอ',
      'สถานะ',
      'ผู้ขอใช้รถ',
      'ตำแหน่ง',
      'ฝ่าย/กลุ่มงาน',
      'วัตถุประสงค์',
      'สถานที่ราชการ',
      'วันเดินทางไป',
      'เวลาเดินทางไป',
      'วันเดินทางกลับ',
      'เวลาเดินทางกลับ',
      'รถยนต์ที่จัดสรร',
      'ทะเบียนรถ',
      'พนักงานขับรถ',
      'เบอร์โทรคนขับ',
      'หมวดค่าน้ำมัน',
      'วันที่บันทึก'
    ];

    const rows = reservations.map(r => {
      const v = vehicles.find(veh => veh.id === r.vehicleId);
      const d = drivers.find(drv => drv.id === r.driverId);

      const applicantName = r.requester?.name || (r as any).applicantName || '';
      const applicantPosition = r.requester?.position || (r as any).applicantPosition || '';
      const department = r.requester?.division || (r as any).department || '';

      return [
        `"${r.id || ''}"`,
        `"${r.status || ''}"`,
        `"${applicantName}"`,
        `"${applicantPosition}"`,
        `"${department}"`,
        `"${(r.purpose || '').replace(/"/g, '""')}"`,
        `"${(r.destination || '').replace(/"/g, '""')}"`,
        `"${r.startDate || ''}"`,
        `"${r.startTime || ''}"`,
        `"${r.endDate || ''}"`,
        `"${r.endTime || ''}"`,
        `"${v?.name || ''}"`,
        `"${v?.licensePlate || ''}"`,
        `"${d?.name || ''}"`,
        `"${d?.phone || ''}"`,
        `"${r.fuelBudget || ''}"`,
        `"${r.createdAt || ''}"`
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `รายการขอใช้รถยนต์ราชการ_GoogleSheets_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportUsersCSV = () => {
    const headers = ['รหัสผู้ใช้', 'ชื่อ-นามสกุล', 'ตำแหน่ง', 'กลุ่มงาน/ฝ่าย', 'บทบาทสิทธิ์', 'เบอร์โทรศัพท์'];
    const rows = users.map(u => [
      `"${u.id}"`,
      `"${u.name}"`,
      `"${u.position}"`,
      `"${u.division}"`,
      `"${u.role}"`,
      `"${u.phone || ''}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `รายชื่อผู้ลงทะเบียนใช้งาน_GoogleSheets_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSyncToWebhook = async () => {
    if (!webhookUrl.trim()) {
      alert('กรุณาใส่ Google Apps Script Web App URL ก่อนทำการซิงค์');
      return;
    }

    setIsSyncing(true);
    setSyncStatus('idle');

    try {
      const payload = reservations.map(r => {
        const v = vehicles.find(veh => veh.id === r.vehicleId);
        const d = drivers.find(drv => drv.id === r.driverId);
        return {
          id: r.id,
          status: r.status,
          applicantName: r.requester?.name || (r as any).applicantName || '-',
          department: r.requester?.division || (r as any).department || '-',
          purpose: r.purpose,
          destination: r.destination,
          startDate: r.startDate,
          startTime: r.startTime,
          endDate: r.endDate,
          endTime: r.endTime,
          vehicleName: v ? `${v.name} (${v.licensePlate})` : '-',
          driverName: d ? `${d.name} (${d.phone})` : '-',
          fuelBudget: r.fuelBudget || '-'
        };
      });

      await fetch(webhookUrl.trim(), {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      setSyncStatus('success');
      localStorage.setItem('car_app_google_sheets_webhook', webhookUrl.trim());
    } catch (err) {
      console.error(err);
      setSyncStatus('error');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-xs animate-fadeIn overflow-y-auto">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl border border-slate-200 my-8 space-y-6 relative">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold shrink-0">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <span>การจัดเก็บข้อมูล & Google Sheets</span>
              </h3>
              <p className="text-xs text-slate-500">
                รายละเอียดแหล่งจัดเก็บข้อมูลและการเชื่อมต่อไปยัง Google Sheets
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-2 rounded-xl hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Data Storage Explanation Card */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
            <Database className="w-4 h-4 text-blue-600" />
            <span>1. ข้อมูลปัจจุบันถูกเก็บไว้ที่ไหน?</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            ปัจจุบันข้อมูลคำขอใช้รถยนต์ ลายมือชื่อ ประวัติการอนุมัติ และข้อมูลยานพาหนะ ถูกบันทึกและจัดเก็บบนระบบฐานข้อมูลของแอปพลิเคชัน (<strong>Local Storage / System Memory</strong>) ในเครื่อง/บราวเซอร์ของท่านโดยตรงโดยอัตโนมัติ ไม่ต้องกังวลเรื่องข้อมูลสูญหายเมื่อปิดหน้าต่าง
          </p>
        </div>

        {/* Export to Google Sheets Option */}
        <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-950 font-extrabold text-sm">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>2. ส่งออกข้อมูลไปยัง Google Sheets (วิธีที่ง่ายที่สุด)</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-300">
              แนะนำ
            </span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            ท่านสามารถดาวน์โหลดไฟล์ข้อมูลรายการขอใช้รถยนต์และรายชื่อผู้ลงทะเบียนใช้งานทั้งหมดในรูปแบบ UTF-8 CSV แล้วนำไปนำเข้า (Import) หรือเปิดบน <strong>Google Sheets / Microsoft Excel</strong> ได้ทันที
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              onClick={handleExportCSV}
              className="py-3 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white font-extrabold text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>ดาวน์โหลดข้อมูลขอใช้รถ (CSV)</span>
            </button>
            <button
              onClick={handleExportUsersCSV}
              className="py-3 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-98 text-white font-extrabold text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>ดาวน์โหลดรายชื่อผู้ลงทะเบียน (CSV)</span>
            </button>
          </div>
        </div>

        {/* Realtime Webhook / Google Apps Script Sync */}
        <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-blue-950 font-extrabold text-sm">
              <Share2 className="w-4 h-4 text-blue-600" />
              <span>3. เชื่อมต่อซิงค์อัตโนมัติกับ Google Sheets (Google Apps Script)</span>
            </div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            หากต้องการให้ข้อมูลการจองรถวิ่งตรงไปเพิ่มแถวใหม่ใน Google Sheets ของท่านแบบ Real-time:
          </p>

          <ol className="list-decimal list-inside text-xs text-slate-700 space-y-1.5 pl-1">
            <li>เปิด <strong>Google Sheets</strong> ของท่าน แล้วไปที่ <strong>Extensions (ส่วนขยาย) &gt; Apps Script</strong></li>
            <li>วางโค้ด Apps Script ด้านล่างนี้ แล้วกด Deploy เป็น Web App (Anyone/ทุกคน)</li>
            <li>คัดลอก Web App URL มาวางในช่องด้านล่าง แล้วกดบันทึก</li>
          </ol>

          {/* Copyable Script Block */}
          <div className="relative bg-slate-900 rounded-xl p-3 text-slate-200 font-mono text-[11px] overflow-x-auto max-h-32 my-2 border border-slate-700">
            <button
              onClick={handleCopyScript}
              className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white text-[10px] font-sans font-bold flex items-center gap-1 transition cursor-pointer"
            >
              {copiedScript ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedScript ? 'คัดลอกแล้ว!' : 'คัดลอกโค้ด Script'}</span>
            </button>
            <pre className="pr-20 whitespace-pre">{appsScriptCode}</pre>
          </div>

          {/* Webhook Input Field */}
          <div className="space-y-2 pt-1">
            <label className="block text-xs font-bold text-slate-800">
              วาง Google Apps Script Web App URL ของท่าน:
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={webhookUrl}
                onChange={e => setWebhookUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                className="flex-1 px-3.5 py-2.5 bg-white text-slate-900 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
              />
              <button
                onClick={handleSaveWebhook}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition cursor-pointer shrink-0"
              >
                บันทึก URL
              </button>
            </div>
          </div>

          {/* Sync Button */}
          {webhookUrl && (
            <div className="pt-2">
              <button
                onClick={handleSyncToWebhook}
                disabled={isSyncing}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSyncing ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>{isSyncing ? 'กำลังส่งข้อมูลไปยัง Google Sheets...' : 'ซิงค์ข้อมูลคำขอทั้งหมดไปยัง Google Sheets เดี๋ยวนี้'}</span>
              </button>

              {syncStatus === 'success' && (
                <p className="text-xs text-emerald-600 font-bold mt-2 flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  ส่งข้อมูลไปยัง Google Sheets เรียบร้อยแล้ว!
                </p>
              )}
              {syncStatus === 'error' && (
                <p className="text-xs text-rose-600 font-bold mt-2 text-center">
                  เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาตรวจสอบ Web App URL ของท่าน
                </p>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex justify-end pt-2 border-t border-slate-200">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition cursor-pointer"
          >
            ปิดหน้าต่าง
          </button>
        </div>

      </div>
    </div>
  );
};
