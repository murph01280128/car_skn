import React, { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { Reservation } from '../types';
import { Printer, ArrowLeft, CheckCircle2, FileText, Download, Loader2 } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import pdfCarImg from '../assets/images/pdf_download_car_1785992242392.jpg';

interface OfficialDocumentViewProps {
  initialReservation?: Reservation | null;
  onBack?: () => void;
}

export const OfficialDocumentView: React.FC<OfficialDocumentViewProps> = ({
  initialReservation,
  onBack,
}) => {
  const { reservations, vehicles, drivers } = useApp();
  const documentRef = useRef<HTMLDivElement>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);

  // Filter reservations that have been assigned or approved (PENDING_DIRECTOR, APPROVED, IN_PROGRESS, COMPLETED)
  const approvedReservations = reservations.filter(r =>
    ['APPROVED', 'IN_PROGRESS', 'COMPLETED', 'PENDING_DIRECTOR'].includes(r.status) ||
    (initialReservation && initialReservation.id === r.id)
  );

  const [selectedResId, setSelectedResId] = useState<string>(() => {
    if (initialReservation) {
      return initialReservation.id;
    }
    return approvedReservations[0]?.id || '';
  });

  if (approvedReservations.length === 0) {
    return (
      <div className="space-y-6">
        {/* Top Controller Bar */}
        <div className="p-4 rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3">
            {onBack && (
              <button
                onClick={onBack}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-600" />
                พิมพ์ใบขออนุญาตใช้รถยนต์ราชการ
              </h3>
              <p className="text-xs text-slate-600">
                สำนักงานคุมประพฤติจังหวัดสกลนคร
              </p>
            </div>
          </div>
        </div>

        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">ไม่พบรายการที่อนุมัติ</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            ระบบสามารถแสดงและพิมพ์ใบขอใช้รถยนต์ได้เฉพาะรายการที่ผ่านการอนุมัติครบถ้วนทุกขั้นตอนแล้วเท่านั้น
          </p>
        </div>
      </div>
    );
  }

  const res = approvedReservations.find(r => r.id === selectedResId) || approvedReservations[0];

  const veh = vehicles.find(v => v.id === res.vehicleId);
  const drv = drivers.find(d => d.id === res.driverId);

  const handlePrint = () => {
    window.print();
  };

  const oklchToRgb = (colorStr: string): string => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const ctx = canvas.getContext('2d');
      if (!ctx) return 'rgb(0, 0, 0)';
      ctx.fillStyle = '#000000';
      ctx.fillStyle = colorStr;
      return ctx.fillStyle || 'rgb(0, 0, 0)';
    } catch {
      return 'rgb(0, 0, 0)';
    }
  };

  const replaceOklchAll = (str: string): string => {
    if (!str || typeof str !== 'string' || !str.includes('oklch')) return str;
    return str.replace(/oklch\s*\([^)]+\)/gi, (match) => oklchToRgb(match));
  };

  const handleDownloadPdf = async () => {
    if (!documentRef.current) return;
    setIsGeneratingPdf(true);
    setShowDownloadModal(true);
    setDownloadProgress(0);
    setDownloadSuccess(false);

    let currentProgress = 5;
    setDownloadProgress(5);

    const timer = setInterval(() => {
      currentProgress += Math.floor(Math.random() * 6) + 3; // +3 to +8
      if (currentProgress >= 88) {
        currentProgress = 88;
        clearInterval(timer);
      }
      setDownloadProgress(currentProgress);
    }, 90);

    try {
      const element = documentRef.current;

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        onclone: (clonedDoc, clonedElement) => {
          // Fix html2canvas error: "Attempting to parse an unsupported color function oklch"
          // 1. Clear adoptedStyleSheets if supported
          try {
            if ('adoptedStyleSheets' in clonedDoc) {
              (clonedDoc as unknown as { adoptedStyleSheets: unknown[] }).adoptedStyleSheets = [];
            }
          } catch (e) {
            console.warn(e);
          }

          // 2. Sanitize all <style> tags in clonedDoc
          const styleTags = Array.from(clonedDoc.getElementsByTagName('style'));
          styleTags.forEach((style) => {
            if (style.textContent && style.textContent.includes('oklch')) {
              style.textContent = replaceOklchAll(style.textContent);
            }
          });

          // 3. Convert all inline and computed styles for all elements in clonedDoc
          if (clonedElement && element) {
            const origElements = Array.from(element.querySelectorAll('*'));
            const clonedElements = Array.from(clonedElement.querySelectorAll('*'));

            const origRootStyle = window.getComputedStyle(element);
            clonedElement.style.color = replaceOklchAll(origRootStyle.color);
            clonedElement.style.backgroundColor = replaceOklchAll(origRootStyle.backgroundColor) || '#ffffff';
            clonedElement.style.borderColor = replaceOklchAll(origRootStyle.borderColor);

            origElements.forEach((origEl, idx) => {
              const clonedEl = clonedElements[idx] as HTMLElement;
              if (clonedEl && origEl) {
                const computed = window.getComputedStyle(origEl as Element);

                clonedEl.style.color = replaceOklchAll(computed.color);

                if (
                  computed.backgroundColor &&
                  computed.backgroundColor !== 'rgba(0, 0, 0, 0)' &&
                  computed.backgroundColor !== 'transparent'
                ) {
                  clonedEl.style.backgroundColor = replaceOklchAll(computed.backgroundColor);
                } else {
                  clonedEl.style.backgroundColor = 'transparent';
                }

                if (computed.borderColor && computed.borderColor !== 'rgba(0, 0, 0, 0)') {
                  clonedEl.style.borderColor = replaceOklchAll(computed.borderColor);
                }

                if (computed.boxShadow && computed.boxShadow !== 'none') {
                  clonedEl.style.boxShadow = replaceOklchAll(computed.boxShadow);
                }

                const inlineCss = clonedEl.getAttribute('style');
                if (inlineCss && inlineCss.includes('oklch')) {
                  clonedEl.setAttribute('style', replaceOklchAll(inlineCss));
                }
              }
            });
          }
        },
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = 210;
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);

      const safeDest = (res.destination || 'คำขอใช้รถยนต์').replace(/[^a-zA-Z0-9ก-๙]/g, '_');
      const safeDate = res.startDate || new Date().toISOString().split('T')[0];
      const fileName = `ใบขออนุญาตใช้รถยนต์_${safeDest}_${safeDate}.pdf`;

      pdf.save(fileName);

      clearInterval(timer);
      setDownloadProgress(100);

      // Brief delay so user sees 100% completion state
      await new Promise(resolve => setTimeout(resolve, 600));

      setShowDownloadModal(false);
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 4000);
    } catch (err) {
      clearInterval(timer);
      setShowDownloadModal(false);
      console.error('Failed to generate PDF:', err);
      alert('เกิดข้อผิดพลาดในการสร้างไฟล์ PDF กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Controller Bar (Hidden on print) */}
      <div className="p-4 rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              onClick={onBack}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-600" />
              ดาวน์โหลดและพิมพ์ใบขออนุญาตใช้รถยนต์ราชการ
            </h3>
            <p className="text-xs text-slate-600">
              สำนักงานคุมประพฤติจังหวัดสกลนคร
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={res.id}
            onChange={e => setSelectedResId(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white text-slate-900 border border-slate-300 text-xs focus:outline-none cursor-pointer font-medium"
          >
            {approvedReservations.map(r => (
              <option key={r.id} value={r.id}>
                {r.destination} ({r.requester.name})
              </option>
            ))}
          </select>

          <button
            onClick={handleDownloadPdf}
            disabled={isGeneratingPdf}
            className={`px-4 py-2 rounded-xl font-bold text-xs shadow-md flex items-center gap-2 transition cursor-pointer ${
              downloadSuccess
                ? 'bg-emerald-600 text-white'
                : 'bg-blue-900 hover:bg-blue-800 text-white'
            } disabled:opacity-50`}
            title="ดาวน์โหลดไฟล์ PDF โดยตรง"
          >
            {isGeneratingPdf ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>กำลังสร้าง PDF...</span>
              </>
            ) : downloadSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                <span>ดาวน์โหลดสำเร็จ!</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-amber-400" />
                <span>ดาวน์โหลดไฟล์ PDF</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Thai Government Official Paper Document (ใบขออนุญาตใช้รถยนต์ส่วนกลาง และขออนุญาตเดินทางไปราชการภายในจังหวัด) */}
      <div
        ref={documentRef}
        className="bg-white p-8 sm:p-12 rounded-3xl shadow-xl border border-slate-200 max-w-4xl mx-auto text-slate-900 print:shadow-none print:border-none print:p-0 print:m-0 font-serif leading-relaxed space-y-6"
      >
        
        {/* Document Title */}
        <div className="text-center space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            ใบขออนุญาตใช้รถยนต์ส่วนกลาง และขออนุญาตเดินทางไปราชการภายในจังหวัด
          </h1>
        </div>

        {/* Date and Time (Right aligned) */}
        <div className="text-right text-sm font-medium">
          วันที่ {new Date(res.createdAt).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })} เวลา {res.startTime || '09:00'} น.
        </div>

        {/* Body Text */}
        <div className="space-y-3 text-sm leading-loose">
          <div>
            <strong>เรียน</strong>  ผู้อำนวยการสำนักงานคุมประพฤติจังหวัดสกลนคร
          </div>

          <div className="pl-8 space-y-2">
            <p className="indent-8">
              ข้าพเจ้า <span className="font-semibold underline underline-offset-4 decoration-dotted">{res.requester.name}</span> ตำแหน่ง <span className="font-semibold underline underline-offset-4 decoration-dotted">{res.requester.position || 'เจ้าหน้าที่'}</span>
            </p>

            <p>
              <strong>พร้อมด้วย</strong> {res.passengerNames && res.passengerNames.length > 0 ? res.passengerNames.join(', ') : 'ผู้ร่วมเดินทางตามบัญชีแนบท้าย'}
            </p>

            <p>
              ขออนุญาตใช้รถยนต์ส่วนกลางไปปฏิบัติราชการที่ <span className="font-semibold underline underline-offset-4 decoration-dotted">{res.destination}</span>
            </p>

            <p>
              เพื่อดำเนินการ <span className="font-semibold underline underline-offset-4 decoration-dotted">{res.purpose}</span>
            </p>

            <p>
              โดยเบิกค่าน้ำมันในหมวด <span className="font-semibold underline underline-offset-4">{res.fuelBudget || 'สำนักงานฯ'}</span> มีคนนั่ง <span className="font-semibold underline underline-offset-4">{res.passengerCount || 1}</span> คน
            </p>

            <p>
              ในวันที่ <span className="font-semibold underline underline-offset-4">{new Date(res.startDate).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })}</span> เวลาออกเดินทาง <span className="font-semibold underline underline-offset-4">{res.startTime}</span> นาฬิกา
            </p>

            <p>
              ถึงวันที่ <span className="font-semibold underline underline-offset-4">{new Date(res.endDate).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })}</span> เวลาขากลับถึงสำนักงานฯ <span className="font-semibold underline underline-offset-4">{res.endTime}</span> นาฬิกา
            </p>

            <p className="indent-8 pt-2">
              จึงเรียนมาเพื่อโปรดพิจารณา
            </p>
          </div>
        </div>

        {/* Mid Signatures (2 Columns: Requester & Group Head) */}
        <div className="grid grid-cols-2 gap-8 pt-4 text-xs sm:text-sm">
          {/* Requester Signature */}
          <div className="text-center space-y-1">
            <div className="h-14 flex items-end justify-center pb-1">
              {res.requesterSignature ? (
                <img
                  src={res.requesterSignature}
                  alt="ลายเซ็นผู้ขออนุญาต"
                  className="max-h-12 max-w-full object-contain"
                />
              ) : (
                <span className="text-slate-300 italic text-xs">(ลงชื่อผู้ขออนุญาต)</span>
              )}
            </div>
            <div className="font-bold text-xs">ผู้ขออนุญาต</div>
            <div>( {res.requester.name} )</div>
            <div className="text-xs text-slate-600">{res.requester.position}</div>
          </div>

          {/* Head of Group Signature */}
          <div className="text-center space-y-1">
            <div className="h-14 flex items-end justify-center pb-1">
              {res.approverSignature || res.headSignature ? (
                <img
                  src={res.approverSignature || res.headSignature}
                  alt="ลายเซ็นหัวหน้ากลุ่ม"
                  className="max-h-12 max-w-full object-contain"
                />
              ) : res.status !== 'PENDING_HEAD' ? (
                <span className="text-blue-900 font-serif italic text-sm border-b border-slate-400 px-4">
                  {res.headName || res.approvalLogs.find(l => l.stepName.includes('หัวหน้า'))?.actionBy || 'เห็นชอบตามเสนอ'}
                </span>
              ) : (
                <span className="text-slate-300 italic text-xs">...................................................</span>
              )}
            </div>
            <div className="font-bold text-xs">หัวหน้ากลุ่ม/หน.ฝ่าย</div>
            <div>( {res.headName || res.approvalLogs.find(l => l.stepName.includes('หัวหน้า'))?.actionBy || '...................................................'} )</div>
            <div className="text-xs text-slate-600">{res.headPosition || res.requester.division}</div>
            <div className="text-[11px] font-medium text-slate-700 mt-0.5">
              {(() => {
                const ts = res.headApprovedAt || res.approvalLogs.find(l => l.stepName.includes('หัวหน้า'))?.timestamp;
                if (!ts) return 'วันที่ -';
                const d = new Date(ts);
                const dateStr = d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
                const timeStr = d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false });
                return `วันที่ ${dateStr} เวลา ${timeStr} น.`;
              })()}
            </div>
          </div>
        </div>

        {/* Bottom Boxed Section (Bordered Table with 2 columns) */}
        <div className="border border-slate-900 rounded-xl overflow-hidden mt-6 text-xs sm:text-sm divide-y sm:divide-y-0 sm:divide-x divide-slate-900 grid grid-cols-1 sm:grid-cols-2">
          
          {/* Left Column: Fleet Officer Verification */}
          <div className="p-4 space-y-3 bg-white">
            <div className="space-y-1">
              <p><strong>เสนอ</strong> ผู้อำนวยการสำนักงานคุมประพฤติจังหวัดสกลนคร</p>
              <p className="indent-4">ได้ตรวจสอบแล้ว เห็นควรอนุญาตให้</p>
            </div>

            <div className="space-y-1 font-semibold text-slate-800">
              <p className="underline underline-offset-2">{drv?.name || 'พนักงานขับรถยนต์ส่วนกลาง'}</p>
              <p className="text-xs font-normal">ทำหน้าที่ขับรถยนต์โดยใช้รถยนต์ส่วนกลาง</p>
              <p>คันหมายเลขทะเบียน <span className="underline underline-offset-2">{veh?.licensePlate || '6 ขฒ 8185 กทม.'}</span></p>
              <p>หมวดค่าน้ำมัน <span className="underline underline-offset-2">{res.fuelBudget || 'งบประมาณ สนง.'}</span></p>
            </div>

            <div className="pt-4 text-center space-y-1">
              <div className="h-12 flex items-end justify-center">
                {res.adminSignature ? (
                  <img
                    src={res.adminSignature}
                    alt="ลายเซ็นผู้จัดรถ"
                    className="max-h-12 max-w-full object-contain"
                  />
                ) : res.status !== 'PENDING_HEAD' && res.status !== 'PENDING_ASSIGNMENT' ? (
                  <span className="text-blue-900 font-serif italic text-sm border-b border-slate-400 px-4">
                    {res.adminName || 'ผู้จัดรถและคนขับ'}
                  </span>
                ) : (
                  <span className="text-slate-300 italic text-xs">...................................................</span>
                )}
              </div>
              <div className="font-bold text-xs">หัวหน้าฝ่ายบริหารงานทั่วไป</div>
              <div>( {res.adminName || 'เจ้าพนักงานธุรการชำนาญงาน'} )</div>
              <div className="text-[11px] text-slate-600 font-medium">
                {(() => {
                  const ts = res.adminApprovedAt || res.approvalLogs.find(l => l.stepName.includes('จัดสรร') || l.stepName.includes('จัดรถ'))?.timestamp;
                  if (!ts) return 'วันที่ ....................................';
                  const d = new Date(ts);
                  const dateStr = d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
                  const timeStr = d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false });
                  return `วันที่ ${dateStr} เวลา ${timeStr} น.`;
                })()}
              </div>
            </div>
          </div>

          {/* Right Column: Director Final Order */}
          <div className="p-4 space-y-3 bg-white flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={['APPROVED', 'IN_PROGRESS', 'COMPLETED'].includes(res.status)}
                  readOnly
                  className="w-4 h-4 accent-slate-900"
                />
                <span className="font-bold">อนุญาต ให้ผู้มีรายชื่อดังกล่าวไปราชการ</span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={res.status === 'REJECTED'}
                  readOnly
                  className="w-4 h-4 accent-slate-900"
                />
                <span>ไม่อนุมัติ เพราะ ....................................................</span>
              </div>
            </div>

            <div className="pt-6 text-center space-y-1">
              <div className="h-12 flex items-end justify-center">
                {res.directorSignature ? (
                  <img
                    src={res.directorSignature}
                    alt="ลายเซ็นผู้อำนวยการ"
                    className="max-h-12 max-w-full object-contain"
                  />
                ) : ['APPROVED', 'IN_PROGRESS', 'COMPLETED'].includes(res.status) ? (
                  <span className="text-blue-900 font-serif italic text-base border-b border-slate-400 px-4">
                    {res.directorName || 'นายอนุมัติ เที่ยงธรรม'}
                  </span>
                ) : (
                  <span className="text-slate-300 italic text-xs">...................................................</span>
                )}
              </div>
              <div className="font-bold text-xs">(ผู้มีอำนาจสั่งใช้รถ)</div>
              <div>( {res.directorName || 'นายอนุมัติ เที่ยงธรรม'} )</div>
              <div className="font-semibold text-xs leading-tight max-w-[280px] mx-auto">
                {res.directorPosition || 'ผู้อำนวยการสำนักงานคุมประพฤติจังหวัดสกลนคร'}
              </div>
              <div className="text-[11px] text-slate-600 font-medium">
                {(() => {
                  const ts = res.directorApprovedAt || res.approvalLogs.find(l => l.stepName.includes('ผู้อำนวยการ'))?.timestamp;
                  if (!ts) return 'วันที่ ....................................';
                  const d = new Date(ts);
                  const dateStr = d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
                  const timeStr = d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false });
                  return `วันที่ ${dateStr} เวลา ${timeStr} น.`;
                })()}
              </div>
            </div>
          </div>

        </div>

        {/* Odometer Mileage Lines below table */}
        <div className="pt-4 text-xs sm:text-sm space-y-1.5 text-slate-800">
          <div>
            เลขไมล์ก่อนออก <span className="inline-block w-48 border-b border-dotted border-slate-500 pl-2 font-mono font-bold">{res.startMileage != null ? res.startMileage.toLocaleString() : ''}</span>
          </div>
          <div>
            เลขไมล์กลับเข้า สนง. <span className="inline-block w-48 border-b border-dotted border-slate-500 pl-2 font-mono font-bold">{res.endMileage != null ? res.endMileage.toLocaleString() : ''}</span>
          </div>
        </div>

        {/* Footer Document Ref */}
        <div className="pt-4 text-[10px] text-slate-400 flex justify-between border-t border-slate-200 font-sans">
          <span>สำนักงานคุมประพฤติจังหวัดสกลนคร</span>
        </div>

      </div>

      {/* PDF Download Progress Popup Modal */}
      {showDownloadModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-[32px] max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-100 space-y-4 text-center transform transition-all">
            {/* 3D Car Image Banner */}
            <div className="overflow-hidden rounded-2xl bg-slate-100 border border-slate-200 shadow-xs">
              <img
                src={pdfCarImg}
                alt="กำลังดาวน์โหลด..."
                className="w-full h-44 sm:h-48 object-cover"
              />
            </div>

            {/* Red Progress Bar */}
            <div className="px-1 pt-2">
              <div className="w-full bg-slate-200/80 rounded-full h-3.5 p-0.5 border border-slate-200/60 overflow-hidden">
                <div
                  className="bg-red-600 h-full rounded-full transition-all duration-200 ease-out"
                  style={{ width: `${downloadProgress}%` }}
                />
              </div>
            </div>

            {/* Percentage Text */}
            <div className="pt-1 pb-1">
              <p className="text-base sm:text-lg font-black text-slate-800 tracking-tight">
                กำลังดาวน์โหลด... {downloadProgress}%
              </p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};