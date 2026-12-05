/**
 * TitleScreen V2.0: Realistic 3D Open World Start Screen over Live Đà Nẵng 3D Flyby
 * Clean semantic DOM overlay with zero backdrop-filter stall over WebGL,
 * smooth time-of-day & weather preview switchers, audio toggle, and direct game launch.
 */
import React from 'react';
import { Volume2, VolumeX, Play, Sunrise, Sun, Sunset, Moon, CloudRain } from 'lucide-react';
import { TimeOfDay, WeatherCondition } from '../types/game';

interface TitleScreenProps {
  onStart: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  selectedTime?: TimeOfDay;
  onSelectTime?: (t: TimeOfDay) => void;
  selectedWeather?: WeatherCondition;
  onSelectWeather?: (w: WeatherCondition) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  isMuted,
  onToggleMute,
  selectedTime = 'sunset',
  onSelectTime,
  selectedWeather = 'clear',
  onSelectWeather,
}) => {
  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-between p-6 md:p-10 pointer-events-none select-none bg-gradient-to-t from-slate-950/88 via-slate-950/35 to-slate-950/70">
      {/* Top Bar: Clean Brand Wordmark & Lighting/Weather/Sound Controls */}
      <div className="flex items-center justify-between gap-6 w-full pointer-events-auto">
        <div className="text-sm md:text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          REAL WORLD · Đà Nẵng 3D
        </div>

        <div className="flex items-center gap-2">
          {onSelectTime && (
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950/90 border border-slate-700/80 text-xs">
              <button
                onClick={() => onSelectTime('morning')}
                className={`px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedTime === 'morning'
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Sunrise className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sáng</span>
              </button>
              <button
                onClick={() => onSelectTime('noon')}
                className={`px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedTime === 'noon'
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Trưa</span>
              </button>
              <button
                onClick={() => onSelectTime('sunset')}
                className={`px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedTime === 'sunset'
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Sunset className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Hoàng Hôn</span>
              </button>
              <button
                onClick={() => onSelectTime('night')}
                className={`px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedTime === 'night'
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Đêm</span>
              </button>
            </div>
          )}

          {onSelectWeather && (
            <button
              onClick={() => onSelectWeather(selectedWeather === 'rain' ? 'clear' : 'rain')}
              className={`hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedWeather === 'rain'
                  ? 'bg-sky-500 text-slate-950 border-sky-400 font-semibold'
                  : 'bg-slate-950/90 border-slate-700/80 text-slate-200 hover:text-white'
              }`}
              title="Bật/tắt hiệu ứng mưa & đường ướt phản chiếu"
            >
              <CloudRain className="w-3.5 h-3.5" />
              <span>{selectedWeather === 'rain' ? 'Đang Mưa' : 'Mưa Phản Chiếu'}</span>
            </button>
          )}

          <button
            onClick={onToggleMute}
            className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-700/80 text-slate-200 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            )}
          </button>
        </div>
      </div>

      {/* Center Hero Lockup */}
      <div className="flex flex-col items-center justify-center text-center my-auto pointer-events-auto max-w-2xl mx-auto">
        <div className="mb-4">
          <svg className="w-20 h-20 text-amber-400 mx-auto" viewBox="0 0 100 100" fill="none">
            <circle cx="50" cy="50" r="45" stroke="currentColor" strokeWidth="1.5" opacity="0.35" />
            <path
              d="M18 58 Q 34 30, 50 50 T 82 39 Q 88 38, 91 46 Q 85 54, 76 52 Q 62 68, 48 52 Q 32 64, 18 58 Z"
              fill="url(#dragonBridgeGold)"
              stroke="#fbbf24"
              strokeWidth="1.8"
            />
            <circle cx="83" cy="44" r="2.5" fill="#ef4444" />
            <line x1="30" y1="52" x2="30" y2="72" stroke="#f59e0b" strokeWidth="1.5" />
            <line x1="46" y1="52" x2="46" y2="72" stroke="#f59e0b" strokeWidth="1.5" />
            <line x1="62" y1="52" x2="62" y2="72" stroke="#f59e0b" strokeWidth="1.5" />
            <line x1="14" y1="72" x2="86" y2="72" stroke="#94a3b8" strokeWidth="2.5" />
            <defs>
              <linearGradient id="dragonBridgeGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="50%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        <p className="text-xs md:text-sm font-medium text-amber-300 tracking-wide mb-2">
          Cầu Rồng · Cầu Sông Hàn · Cầu Trần Thị Lý · Sơn Trà · Biển Mỹ Khê
        </p>

        <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-white text-balance">
          REAL <span className="text-amber-400">WORLD</span>
        </h1>

        <p className="text-slate-200 text-sm md:text-base mt-3 max-w-xl leading-relaxed">
          Trải nghiệm thế giới mở Đà Nẵng 3D với hệ thống vật liệu PBR, HDRI phản chiếu thời gian thực, ba cây cầu biểu tượng bắc qua sông Hàn, bán đảo Sơn Trà hùng vĩ và giao thông đô thị sống động.
        </p>

        <button
          onClick={onStart}
          className="mt-7 px-8 py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-base rounded-xl shadow-xl transition-transform active:scale-95 flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Play className="w-5 h-5 fill-slate-950 text-slate-950" />
          <span>Khám Phá Đà Nẵng 3D</span>
        </button>
      </div>

      {/* Quiet Unboxed Metadata Controls Footer */}
      <div className="w-full text-center text-xs text-slate-300 flex flex-wrap items-center justify-center gap-2">
        <span>WASD: Di chuyển & Lái xe</span>
        <span aria-hidden="true">·</span>
        <span>Phím F: Lên / Xuống xe máy 3D</span>
        <span aria-hidden="true">·</span>
        <span>Phím M: Bản đồ & Dịch chuyển nhanh</span>
        <span aria-hidden="true">·</span>
        <span>Kéo / Lăn Chuột: Xoay & Thu phóng Camera</span>
      </div>
    </div>
  );
};
