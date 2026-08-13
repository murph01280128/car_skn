import React, { useState, useEffect } from 'react';
import { TabType } from './Navbar';
import {
  Car,
  Calendar,
  Clock,
  FileText,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  PlusCircle,
  AlertCircle,
  PhoneCall,
  CheckCircle2,
  Info
} from 'lucide-react';

interface HomeAnnouncementProps {
  onNavigateTab: (tab: TabType) => void;
  onOpenNewRequest: () => void;
}

interface SlideItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  imageUrl: string;
  fallbackUrl: string;
  targetTab?: TabType;
  isNewRequest?: boolean;
  buttonText: string;
}

export const HomeAnnouncement: React.FC<HomeAnnouncementProps> = ({
  onNavigateTab,
  onOpenNewRequest,
}) => {
  const slides: SlideItem[] = [
    {
      id: 'request',
      title: 'ขอใช้รถยนต์ออนไลน์',
      subtitle: 'กรอกแบบฟอร์ม และรอการอนุมัติจากหัวหน้ากลุ่มงาน และผู้อำนวยการ',
      badge: 'การขอใช้รถยนต์',
      imageUrl: 'https://lh3.googleusercontent.com/d/1eV6MWdq3HBQWbGwo7oeCi9snHA93ewxs',
      fallbackUrl: 'https://drive.google.com/uc?export=view&id=1eV6MWdq3HBQWbGwo7oeCi9snHA93ewxs',
      isNewRequest: true,
      buttonText: 'ลงทะเบียนขอใช้รถยนต์',
    },
    {
      id: 'calendar',
      title: 'ตรวจสอบปฏิทิน',
      subtitle: 'ดูตารางการใช้รถยนต์ เพื่อตรวจสอบวันเวลาว่างก่อนการจอง',
      badge: 'ตรวจสอบปฏิทิน',
      imageUrl: 'https://lh3.googleusercontent.com/d/1UlICD_I2nJ_7fFyWtk7wZhI4XOxShn5h',
      fallbackUrl: 'https://drive.google.com/uc?export=view&id=1UlICD_I2nJ_7fFyWtk7wZhI4XOxShn5h',
      targetTab: 'VEHICLE_CALENDAR',
      buttonText: 'เปิดดูปฏิทินการใช้รถ',
    },
    {
      id: 'tracker',
      title: 'ติดตามสถานะ',
      subtitle: 'ตรวจสอบสถานะการขอใช้รถยนต์ การจัดสรรรถ และคนขับ ได้ตลอด 24 ชั่วโมง',
      badge: 'ติดตามสถานะ',
      imageUrl: 'https://lh3.googleusercontent.com/d/1S9XRKe-X6JWpbMjcPp9t90J9HlkAb8Z7',
      fallbackUrl: 'https://drive.google.com/uc?export=view&id=1S9XRKe-X6JWpbMjcPp9t90J9HlkAb8Z7',
      targetTab: 'REALTIME_TRACKER',
      buttonText: 'ติดตามสถานะการขอใช้รถ',
    },
    {
      id: 'pdf',
      title: 'ดาวน์โหลดเอกสาร',
      subtitle: 'รับใบขออนุญาตใช้รถยนต์ในรูปแบบไฟล์ PDF',
      badge: 'ดาวน์โหลดเอกสาร',
      imageUrl: 'https://lh3.googleusercontent.com/d/1krv_3TdSY5mfO_nmzs74J3f8XAuAXptr',
      fallbackUrl: 'https://drive.google.com/uc?export=view&id=1krv_3TdSY5mfO_nmzs74J3f8XAuAXptr',
      targetTab: 'OFFICIAL_DOC',
      buttonText: 'พิมพ์ / ดาวน์โหลด PDF',
    },
  ];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Auto animation cycle
  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % slides.length);
    }, 4000);

    return () => clearInterval(timer);
  }, [isPaused, slides.length]);

  const handleAction = (slide: SlideItem) => {
    if (slide.isNewRequest) {
      onOpenNewRequest();
    } else if (slide.targetTab) {
      onNavigateTab(slide.targetTab);
    }
  };

  const currentSlide = slides[currentIndex];

  return (
    <div className="space-y-6">
      
      {/* 1. HERO CAROUSEL BANNER SECTION */}
      <div
        className="relative bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 rounded-3xl overflow-hidden shadow-xl border border-blue-800/40"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Main Stage Display */}
        <div className="relative min-h-[320px] sm:min-h-[400px] md:min-h-[440px] flex items-center justify-between overflow-hidden">
          
          {/* Background Animated Image */}
          <div className="absolute inset-0 z-0">
            {slides.map((slide, idx) => {
              const isActive = idx === currentIndex;
              return (
                <div
                  key={slide.id}
                  className={`absolute inset-0 transition-all duration-1000 ease-in-out transform ${
                    isActive
                      ? 'opacity-100 scale-100 z-10'
                      : 'opacity-0 scale-105 z-0 pointer-events-none'
                  }`}
                >
                  <img
                    src={slide.imageUrl}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = slide.fallbackUrl;
                    }}
                    alt={slide.title}
                    className="w-full h-full object-cover object-center filter brightness-105 contrast-100 transition-all duration-1000"
                  />
                  {/* Softer, clearer Gradient Overlays for optimal readability and vivid artwork */}
                  <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/40 to-transparent" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/20" />
                </div>
              );
            })}
          </div>

          {/* Hero Content Overlay (Left Text) */}
          <div className="relative z-20 p-6 sm:p-10 max-w-xl text-white space-y-4">

            {/* Slide Title */}
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight drop-shadow-md leading-tight">
              {currentSlide.title}
            </h1>

            {/* Slide Description */}
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed font-normal drop-shadow-xs max-w-md">
              {currentSlide.subtitle}
            </p>

            {/* Action Button */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                onClick={() => handleAction(currentSlide)}
                onDoubleClick={() => handleAction(currentSlide)}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-extrabold text-sm shadow-lg shadow-amber-500/30 hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center gap-2"
              >
                <span>{currentSlide.buttonText}</span>
                <ExternalLink className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right/Bottom Feature Shortcuts Bar Overlay (As shown in reference image) */}
          <div className="absolute bottom-4 right-4 z-20 hidden md:flex items-center gap-2 bg-slate-900/80 backdrop-blur-md p-2 rounded-2xl border border-white/15 shadow-2xl">
            {slides.map((slide, idx) => {
              const isActive = idx === currentIndex;
              return (
                <button
                  key={slide.id}
                  onClick={() => {
                    setCurrentIndex(idx);
                  }}
                  onDoubleClick={() => {
                    setCurrentIndex(idx);
                    handleAction(slide);
                  }}
                  title="คลิก 1 ครั้งเพื่อดูข้อมูล | ดับเบิ้ลคลิกเพื่อเปิดหน้า"
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-2 cursor-pointer select-none ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 shadow-md scale-105 ring-2 ring-amber-300/80'
                      : 'bg-white/10 text-white hover:bg-white/20 hover:text-amber-300'
                  }`}
                >
                  {slide.id === 'request' && <PlusCircle className="w-3.5 h-3.5" />}
                  {slide.id === 'calendar' && <Calendar className="w-3.5 h-3.5" />}
                  {slide.id === 'tracker' && <Clock className="w-3.5 h-3.5" />}
                  {slide.id === 'pdf' && <FileText className="w-3.5 h-3.5" />}
                  <span>{slide.badge}</span>
                </button>
              );
            })}
          </div>

          {/* Controls: Left & Right Arrows */}
          <button
            onClick={() => setCurrentIndex(prev => (prev - 1 + slides.length) % slides.length)}
            className="absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-slate-950/60 hover:bg-slate-950 text-white backdrop-blur-xs border border-white/20 transition cursor-pointer"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => setCurrentIndex(prev => (prev + 1) % slides.length)}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-slate-950/60 hover:bg-slate-950 text-white backdrop-blur-xs border border-white/20 transition cursor-pointer"
            aria-label="Next slide"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Carousel Slide Progress Dots */}
        <div className="bg-slate-950/70 backdrop-blur-md px-6 py-3 border-t border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => setCurrentIndex(idx)}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  idx === currentIndex ? 'w-8 bg-amber-400' : 'w-2.5 bg-white/30 hover:bg-white/60'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* 2. ANNOUNCEMENT CARDS SECTION (3 Cards from Reference Image) */}
      <div className="space-y-5">
        
        {/* Card 1: ระเบียบการขอใช้รถยนต์ */}
        <div className="bg-white rounded-3xl p-6 border-l-8 border-l-blue-600 border border-slate-200 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center gap-2.5 text-blue-900 font-extrabold text-base sm:text-lg">
            <Info className="w-5 h-5 text-blue-600" />
            <span>ระเบียบการขอใช้รถยนต์ สำนักงานคุมประพฤติ จ.สกลนคร</span>
          </div>

          <ol className="space-y-2 text-xs sm:text-sm text-slate-700 list-decimal pl-5 font-medium leading-relaxed">
            <li>ผู้ขอใช้รถยนต์ต้องยื่นคำขอล่วงหน้าอย่างน้อย 2 วันทำการ</li>
            <li>การขอใช้รถยนต์ต้องได้รับการอนุมัติจากหัวหน้ากลุ่มงานและผู้อำนวยการก่อนทุกครั้ง</li>
            <li>ผู้ใช้รถต้องรับผิดชอบต่อความเสียหายที่เกิดจากการใช้งาน</li>
            <li>ห้ามนำรถยนต์ราชการไปใช้เพื่อประโยชน์ส่วนตัว</li>
            <li>ต้องคืนรถในสภาพเรียบร้อยและตรงตามเวลาที่กำหนด</li>
            <li>กรณีเกิดอุบัติเหตุต้องแจ้งให้ผู้บังคับบัญชาทราบทันที</li>
          </ol>
        </div>

        {/* Card 2: ขั้นตอนการขอใช้รถยนต์ */}
        <div className="bg-white rounded-3xl p-6 border-l-8 border-l-rose-500 border border-slate-200 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center gap-2.5 text-rose-900 font-extrabold text-base sm:text-lg">
            <CheckCircle2 className="w-5 h-5 text-rose-500" />
            <span>ขั้นตอนการขอใช้รถยนต์</span>
          </div>

          <ol className="space-y-2 text-xs sm:text-sm text-slate-700 list-decimal pl-5 font-medium leading-relaxed">
            <li>
              กดปุ่ม <span className="font-bold text-rose-700">"ลงทะเบียนขอใช้รถยนต์"</span> ในแถบซ้ายมือ
            </li>
            <li>กรอกข้อมูลในแบบฟอร์มให้ครบถ้วนและลงลายมือชื่อ</li>
            <li>ระบุภารกิจที่ขอใช้รถยนต์ให้ชัดเจน</li>
            <li>
              กด <span className="font-bold text-rose-700">"ส่งคำขอใช้รถยนต์"</span> เพื่อส่งให้หัวหน้ากลุ่มพิจารณา
            </li>
            <li>เมื่อผู้อำนวยการอนุมัติแล้ว จะปรากฏในปฏิทินการใช้รถยนต์</li>
          </ol>
        </div>

        {/* Card 3: ติดต่อสอบถาม */}
        <div className="bg-white rounded-3xl p-6 border-l-8 border-l-emerald-600 border border-slate-200 shadow-sm space-y-2 relative overflow-hidden">
          <div className="flex items-center gap-2.5 text-emerald-900 font-extrabold text-base sm:text-lg">
            <PhoneCall className="w-5 h-5 text-emerald-600" />
            <span>ติดต่อสอบถาม</span>
          </div>

          <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 font-medium pl-2">
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              <span>ฝ่ายบริหารงานทั่วไป สำนักงานคุมประพฤติจังหวัดสกลนคร</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              <span>โทรศัพท์: <a href="tel:042713364" className="font-bold text-emerald-700 hover:underline">0-4271-3364</a></span>
            </li>
          </ul>
        </div>

      </div>

    </div>
  );
};
