/**
 * AnimeHUD: High-End Japanese Anime RPG HUD
 * Faithfully inspired by reference image_7f11e8e2.png
 * Features:
 * - Top-left Hero portrait with Level badge, HP bar, Stamina bar
 * - Top-right Mini-map radar with live player cursor and landmark blips
 * - Currency counters (Diamonds, VND Gold)
 * - Left-side RPG Quest Tracker with collapsible cards
 * - Center Landmark Discovery Notification Banner
 * - Bottom Hotbar (Quick items: Portal Scroll, Phoenix Feather, Energy Potion)
 * - Mobile Virtual Joystick and Rhombus Action buttons
 * - Landmark Inspection & Character Info Modals
 */
import React, { useState, useEffect, useRef } from 'react';
import { EventCenter, GAME_EVENTS } from '../engine/EventCenter';
import { LandmarkSpot } from '../game/isometric/IsoTilemap';
import { IsoMath } from '../engine/IsoMath';
import {
  Compass,
  MapPin,
  Sparkles,
  Award,
  Zap,
  Coffee,
  Ship,
  TreePine,
  Shield,
  HelpCircle,
  X,
  Footprints,
  Maximize2,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface PlayerLiveStats {
  level: number;
  xp: number;
  maxXp: number;
  stamina: number;
  maxStamina: number;
  moneyVnd: number;
  speed: number;
  isMoving: boolean;
  isRunning: boolean;
  direction: string;
  x: number;
  y: number;
  locationName: string;
}

export const AnimeHUD: React.FC = () => {
  const [stats, setStats] = useState<PlayerLiveStats>({
    level: 5,
    xp: 65,
    maxXp: 100,
    stamina: 100,
    maxStamina: 100,
    moneyVnd: 50000,
    speed: 0,
    isMoving: false,
    isRunning: false,
    direction: 'S',
    x: 0,
    y: 0,
    locationName: 'Phố Đi Bộ Bạch Đằng - Cầu Rồng',
  });

  const [discoveredLandmark, setDiscoveredLandmark] = useState<LandmarkSpot | null>(null);
  const [activeModalLandmark, setActiveModalLandmark] = useState<LandmarkSpot | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [activeQuestId, setActiveQuestId] = useState<number>(1);
  const [sprintActive, setSprintActive] = useState<boolean>(false);

  // Joystick touch tracking
  const joystickRef = useRef<HTMLDivElement>(null);
  const [touchActive, setTouchActive] = useState(false);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });

  // Listen to Phaser event bus
  useEffect(() => {
    const handleStats = (data: PlayerLiveStats) => {
      setStats({ ...data });
    };

    const handleLandmark = (landmark: LandmarkSpot) => {
      setDiscoveredLandmark(landmark);
      // Auto-hide alert banner after 5 seconds
      setTimeout(() => {
        setDiscoveredLandmark((prev) => (prev?.name === landmark.name ? null : prev));
      }, 5000);
    };

    EventCenter.on(GAME_EVENTS.STATS_UPDATED, handleStats);
    EventCenter.on(GAME_EVENTS.LANDMARK_DISCOVERED, handleLandmark);

    return () => {
      EventCenter.off(GAME_EVENTS.STATS_UPDATED, handleStats);
      EventCenter.off(GAME_EVENTS.LANDMARK_DISCOVERED, handleLandmark);
    };
  }, []);

  // Joystick handlers for mobile touch
  const handleTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
    setTouchActive(true);
    updateJoystick(e);
  };

  const handleTouchMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!touchActive) return;
    updateJoystick(e);
  };

  const handleTouchEnd = () => {
    setTouchActive(false);
    setKnobPos({ x: 0, y: 0 });
    EventCenter.emit(GAME_EVENTS.VIRTUAL_JOYSTICK_MOVE, { dirX: 0, dirY: 0 });
  };

  const updateJoystick = (e: React.TouchEvent | React.MouseEvent) => {
    if (!joystickRef.current) return;
    const rect = joystickRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const dist = Math.hypot(dx, dy);
    const maxRadius = 45;

    const angle = Math.atan2(dy, dx);
    const clampedDist = Math.min(dist, maxRadius);

    const knobX = Math.cos(angle) * clampedDist;
    const knobY = Math.sin(angle) * clampedDist;
    setKnobPos({ x: knobX, y: knobY });

    const normX = knobX / maxRadius;
    const normY = knobY / maxRadius;
    EventCenter.emit(GAME_EVENTS.VIRTUAL_JOYSTICK_MOVE, { dirX: normX, dirY: normY });
  };

  const handleSprintToggle = (active: boolean) => {
    setSprintActive(active);
    EventCenter.emit(GAME_EVENTS.VIRTUAL_JOYSTICK_ACTION, { action: 'sprint', active });
  };

  // Quests list matching Đà Nẵng lore
  const quests = [
    {
      id: 1,
      title: 'Khám phá ngã tư Bạch Đằng',
      desc: 'Đi dạo dọc đại lộ ven sông Hàn và cảm nhận nhịp sống thành phố.',
      icon: <MapPin className="w-4 h-4 text-emerald-400" />,
      done: true,
    },
    {
      id: 2,
      title: 'Ghé quán Cà Phê Muối',
      desc: 'Tìm đến shophouse cổ điển số 6, Bạch Đằng để thưởng thức hương vị cà phê muối.',
      icon: <Coffee className="w-4 h-4 text-amber-400" />,
      done: stats.locationName.includes('Cà Phê Muối'),
    },
    {
      id: 3,
      title: 'Chiêm ngưỡng Cầu Rồng',
      desc: 'Tiến về phía đài quan sát để ngắm nhịp rồng thép vàng rực rỡ.',
      icon: <Sparkles className="w-4 h-4 text-red-400" />,
      done: stats.locationName.includes('Cầu Rồng'),
    },
    {
      id: 4,
      title: 'Bến Du Thuyền Sông Hàn',
      desc: 'Khám phá khu neo đậu du thuyền ngắm hoàng hôn và sông nước Đà Nẵng.',
      icon: <Ship className="w-4 h-4 text-blue-400" />,
      done: stats.locationName.includes('Du Thuyền'),
    },
  ];

  return (
    <div className="absolute inset-0 pointer-events-none select-none z-10 flex flex-col justify-between p-4 overflow-hidden">
      {/* ================= TOP SECTION ================= */}
      <div className="flex items-start justify-between w-full">
        {/* Top-Left: Anime Hero Status Panel (image_7f11e8e2.png style) */}
        <div className="flex items-center gap-3 bg-slate-950/80 backdrop-blur-md border border-amber-500/40 rounded-2xl p-2.5 shadow-2xl pointer-events-auto">
          {/* Avatar Diamond Frame */}
          <div
            onClick={() => setShowProfileModal(true)}
            className="relative cursor-pointer group"
          >
            <div className="w-14 h-14 rounded-xl overflow-hidden border-2 border-amber-400 bg-gradient-to-tr from-emerald-950 to-teal-800 shadow-lg flex items-center justify-center">
              {/* Anime Character Face Thumbnail */}
              <div className="relative w-full h-full flex flex-col items-center justify-center">
                <div className="w-8 h-8 rounded-full bg-emerald-400 border border-white flex items-center justify-center shadow-inner">
                  <span className="text-slate-900 font-extrabold text-xs">FD</span>
                </div>
                <span className="text-[10px] text-emerald-200 font-bold mt-0.5 tracking-tighter">Anime</span>
              </div>
            </div>
            {/* Level Badge Diamond */}
            <div className="absolute -bottom-1 -right-1 bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 font-black text-xs w-6 h-6 rounded-md flex items-center justify-center shadow-md border border-amber-200">
              {stats.level}
            </div>
          </div>

          {/* Name & Dual Health / Stamina Gauges */}
          <div className="flex flex-col gap-1.5 w-44 sm:w-52">
            <div className="flex items-center justify-between">
              <span className="text-amber-300 font-bold tracking-wide text-sm drop-shadow">
                Frida • Nhà Khám Phá
              </span>
              <span className="text-[11px] text-slate-400 font-medium">
                {stats.direction} • {Math.round(stats.speed)} px/s
              </span>
            </div>

            {/* Health Bar (Scarlet Red) */}
            <div className="relative w-full h-3 bg-slate-900/90 rounded-full border border-red-900/80 overflow-hidden shadow-inner">
              <div
                className="h-full bg-gradient-to-r from-red-600 via-rose-500 to-red-400 transition-all duration-300 rounded-full"
                style={{ width: '100%' }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-white tracking-widest drop-shadow">
                100 / 100 HP
              </span>
            </div>

            {/* Stamina / Energy Bar (Gold / Amber) */}
            <div className="relative w-full h-2.5 bg-slate-900/90 rounded-full border border-amber-900/80 overflow-hidden shadow-inner">
              <div
                className="h-full bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-300 transition-all duration-150 rounded-full"
                style={{ width: `${Math.round((stats.stamina / stats.maxStamina) * 100)}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-[8px] font-bold text-slate-950 tracking-wider">
                {Math.round(stats.stamina)} / {stats.maxStamina} STAMINA
              </span>
            </div>
          </div>
        </div>

        {/* Top-Center: Quest Header Banner (image_7f11e8e2.png) */}
        <div className="hidden md:flex flex-col items-center">
          <div className="px-6 py-2 rounded-xl bg-slate-950/85 backdrop-blur-md border border-amber-500/50 shadow-2xl flex items-center gap-2 pointer-events-auto">
            <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
            <span className="text-amber-200 text-sm font-semibold tracking-wide">
              {stats.locationName}
            </span>
          </div>
        </div>

        {/* Top-Right: Currency, Sound & Mini-Map Radar (image_7f11e8e2.png) */}
        <div className="flex flex-col items-end gap-2.5 pointer-events-auto">
          {/* Currency Bar */}
          <div className="flex items-center gap-3 bg-slate-950/80 backdrop-blur-md border border-amber-500/30 px-3.5 py-1.5 rounded-xl shadow-lg">
            <div className="flex items-center gap-1.5 text-cyan-300 text-xs font-bold">
              <span className="text-sm">💎</span> 48
            </div>
            <div className="w-[1px] h-3.5 bg-slate-700" />
            <div className="flex items-center gap-1.5 text-amber-300 text-xs font-bold">
              <span className="text-sm">🪙</span> {stats.moneyVnd.toLocaleString('vi-VN')} đ
            </div>
            <div className="w-[1px] h-3.5 bg-slate-700" />
            <button
              onClick={() => setIsMuted(!isMuted)}
              className="text-slate-400 hover:text-white transition-colors"
              title="Âm thanh"
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
            </button>
            <button
              onClick={() => setShowHelpModal(true)}
              className="text-slate-400 hover:text-amber-300 transition-colors"
              title="Hướng dẫn phím"
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Ornate Circular Mini-Map Radar (image_7f11e8e2.png) */}
          <div className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-full border-2 border-amber-400/80 bg-slate-950/90 shadow-2xl overflow-hidden p-1 flex items-center justify-center">
            {/* Outer golden filigree rim */}
            <div className="absolute inset-0 rounded-full border border-amber-300/40 pointer-events-none" />

            {/* Radar Canvas / Viewport */}
            <div className="relative w-full h-full rounded-full bg-slate-900 overflow-hidden flex items-center justify-center">
              {/* Radar Grid Crosshairs */}
              <div className="absolute inset-0 flex items-center justify-center opacity-25 pointer-events-none">
                <div className="w-full h-[1px] bg-amber-400" />
                <div className="h-full w-[1px] bg-amber-400 absolute" />
              </div>

              {/* Han River Zone representation (blue arc on the east) */}
              <div className="absolute top-0 right-0 w-1/3 h-full bg-sky-500/25 border-l border-sky-400/50" />

              {/* Landmark Blip 1: Cafe Muối */}
              <div
                className="absolute w-2 h-2 rounded-full bg-amber-400 ring-2 ring-amber-300/60 cursor-pointer shadow-md"
                style={{ top: '35%', left: '30%' }}
                title="Quán Cà Phê Muối"
              />
              {/* Landmark Blip 2: Dragon Bridge Overlook */}
              <div
                className="absolute w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-red-400/80 animate-ping shadow-md"
                style={{ top: '38%', left: '72%' }}
                title="Cầu Rồng"
              />
              {/* Landmark Blip 3: Wharf */}
              <div
                className="absolute w-2 h-2 rounded-full bg-blue-400 ring-2 ring-blue-300/60 shadow-md"
                style={{ top: '70%', left: '80%' }}
                title="Bến Du Thuyền"
              />
              {/* Landmark Blip 4: APEC Park */}
              <div
                className="absolute w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-emerald-300/60 shadow-md"
                style={{ top: '68%', left: '25%' }}
                title="Công Viên Bạch Đằng"
              />

              {/* Player Position Blip with direction cone */}
              <div className="relative z-10 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white shadow-lg flex items-center justify-center">
                <div
                  className="w-0 h-0 border-l-[3px] border-l-transparent border-r-[3px] border-r-transparent border-b-[6px] border-b-amber-300 absolute -top-2"
                  style={{
                    transform: `rotate(${
                      stats.direction === 'N' ? '0deg' :
                      stats.direction === 'NE' ? '45deg' :
                      stats.direction === 'E' ? '90deg' :
                      stats.direction === 'SE' ? '135deg' :
                      stats.direction === 'S' ? '180deg' :
                      stats.direction === 'SW' ? '225deg' :
                      stats.direction === 'W' ? '270deg' : '315deg'
                    })`,
                    transformOrigin: 'bottom center',
                  }}
                />
              </div>

              {/* Compass Cardinal Tags */}
              <span className="absolute top-1 text-[8px] font-black text-amber-400/80">N</span>
              <span className="absolute right-1.5 text-[8px] font-black text-amber-400/80">E</span>
              <span className="absolute bottom-1 text-[8px] font-black text-amber-400/80">S</span>
              <span className="absolute left-1.5 text-[8px] font-black text-amber-400/80">W</span>
            </div>
          </div>
        </div>
      </div>

      {/* ================= MIDDLE SECTION ================= */}
      <div className="flex items-center justify-between w-full my-auto">
        {/* Left-Side: Quest Tracker Cards (image_7f11e8e2.png) */}
        <div className="flex flex-col gap-2 max-w-xs pointer-events-auto">
          {quests.map((q) => {
            const isActive = activeQuestId === q.id;
            return (
              <div
                key={q.id}
                onClick={() => setActiveQuestId(q.id)}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl border backdrop-blur-md cursor-pointer transition-all duration-200 ${
                  isActive
                    ? 'bg-slate-900/90 border-amber-400/80 shadow-lg translate-x-1'
                    : 'bg-slate-950/60 border-slate-700/50 hover:bg-slate-900/70'
                }`}
              >
                <div className={`p-1.5 rounded-lg ${isActive ? 'bg-amber-500/20' : 'bg-slate-800/60'}`}>
                  {q.icon}
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-xs font-bold ${isActive ? 'text-amber-200' : 'text-slate-200'}`}>
                      {q.title}
                    </span>
                    {q.done && (
                      <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1.5 rounded font-bold border border-emerald-500/30">
                        Đạt
                      </span>
                    )}
                  </div>
                  {isActive && (
                    <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                      {q.desc}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Center Landmark Discovery Popup Banner */}
        {discoveredLandmark && (
          <div className="mx-auto flex flex-col items-center bg-slate-950/95 border-2 border-amber-400 rounded-2xl p-4 shadow-2xl backdrop-blur-lg animate-bounce pointer-events-auto max-w-sm text-center">
            <span className="text-[11px] uppercase tracking-widest text-amber-400 font-extrabold flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> Địa Danh Mới Phát Hiện
            </span>
            <h3 className="text-lg font-black text-white mt-1">
              {discoveredLandmark.vietnameseName}
            </h3>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              {discoveredLandmark.description}
            </p>
            <button
              onClick={() => setActiveModalLandmark(discoveredLandmark)}
              className="mt-3 px-4 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 text-xs font-bold hover:brightness-110 shadow-md"
            >
              Xem Chi Tiết Địa Danh
            </button>
          </div>
        )}
      </div>

      {/* ================= BOTTOM SECTION ================= */}
      <div className="flex items-end justify-between w-full">
        {/* Bottom-Left: Virtual Touch Joystick for Mobile / Touch screens */}
        <div className="pointer-events-auto flex flex-col items-center">
          <div
            ref={joystickRef}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onMouseDown={handleTouchStart}
            onMouseMove={handleTouchMove}
            onMouseUp={handleTouchEnd}
            className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full border-2 border-amber-400/40 bg-slate-950/70 backdrop-blur-md shadow-2xl flex items-center justify-center cursor-grab active:cursor-grabbing"
          >
            {/* Guide Cross lines */}
            <div className="absolute inset-0 flex items-center justify-center opacity-20 pointer-events-none">
              <div className="w-full h-[1px] bg-amber-400" />
              <div className="h-full w-[1px] bg-amber-400 absolute" />
            </div>

            {/* Moving Thumb Knob */}
            <div
              className="w-12 h-12 rounded-full bg-gradient-to-tr from-amber-500 to-amber-300 border-2 border-white shadow-lg flex items-center justify-center transition-transform duration-75"
              style={{
                transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
              }}
            >
              <Footprints className="w-5 h-5 text-slate-950" />
            </div>
          </div>
          <span className="text-[10px] text-amber-400/80 font-bold mt-1 uppercase tracking-wider">
            WASD / Cảm ứng
          </span>
        </div>

        {/* Bottom-Center: Hotbar Quick Items (image_7f11e8e2.png) */}
        <div className="hidden sm:flex items-center gap-3 bg-slate-950/85 backdrop-blur-md border border-amber-500/40 px-4 py-2 rounded-2xl shadow-2xl pointer-events-auto">
          {/* Item 1: Teleport Scroll */}
          <div
            className="relative group p-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-amber-400 cursor-pointer transition-all"
            title="Cuộn dịch chuyển"
          >
            <span className="text-xl">📜</span>
            <span className="absolute -bottom-1 -right-1 bg-amber-500 text-slate-950 text-[10px] font-black px-1 rounded-full">
              2
            </span>
          </div>

          {/* Item 2: Phoenix Feather */}
          <div
            className="relative group p-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-amber-400 cursor-pointer transition-all"
            title="Lông Phượng Hoàng"
          >
            <span className="text-xl">🪶</span>
            <span className="absolute -bottom-1 -right-1 bg-amber-500 text-slate-950 text-[10px] font-black px-1 rounded-full">
              1
            </span>
          </div>

          {/* Item 3: Stamina Elixir */}
          <div
            className="relative group p-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-amber-400 cursor-pointer transition-all"
            title="Thuốc Hồi Thể Lực Đà Nẵng"
          >
            <span className="text-xl">🧪</span>
            <span className="absolute -bottom-1 -right-1 bg-amber-500 text-slate-950 text-[10px] font-black px-1 rounded-full">
              3
            </span>
          </div>
        </div>

        {/* Bottom-Right: Anime Rhombus Action Buttons (image_7f11e8e2.png) */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {/* Sprint Action Button */}
          <button
            onMouseDown={() => handleSprintToggle(true)}
            onMouseUp={() => handleSprintToggle(false)}
            onTouchStart={() => handleSprintToggle(true)}
            onTouchEnd={() => handleSprintToggle(false)}
            className={`w-14 h-14 rounded-2xl rotate-45 border-2 transition-all duration-150 flex items-center justify-center shadow-2xl ${
              sprintActive
                ? 'bg-amber-400 border-white scale-95 shadow-amber-500/50'
                : 'bg-slate-950/80 border-amber-400/80 hover:bg-slate-900'
            }`}
            title="Giữ phím Shift hoặc nhấn nút để Chạy Nhanh"
          >
            <div className="-rotate-45 flex flex-col items-center justify-center">
              <Zap className={`w-6 h-6 ${sprintActive ? 'text-slate-950' : 'text-amber-300'}`} />
            </div>
          </button>

          {/* Interact / Inspect Button */}
          <button
            onClick={() => {
              if (discoveredLandmark) {
                setActiveModalLandmark(discoveredLandmark);
              } else {
                setShowProfileModal(true);
              }
            }}
            className="w-16 h-16 rounded-2xl rotate-45 border-2 border-emerald-400 bg-slate-950/85 hover:bg-emerald-950/50 transition-all duration-150 flex items-center justify-center shadow-2xl"
            title="Tương tác với địa danh hoặc vật thể"
          >
            <div className="-rotate-45 flex flex-col items-center justify-center">
              <Sparkles className="w-7 h-7 text-emerald-400" />
            </div>
          </button>
        </div>
      </div>

      {/* ================= MODAL: LANDMARK DETAILS ================= */}
      {activeModalLandmark && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 pointer-events-auto">
          <div className="relative w-full max-w-md bg-slate-900 border-2 border-amber-400 rounded-2xl p-6 shadow-2xl flex flex-col gap-4 text-left">
            <button
              onClick={() => setActiveModalLandmark(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-amber-500/20 border border-amber-400/50">
                <MapPin className="w-6 h-6 text-amber-400" />
              </div>
              <div>
                <span className="text-xs text-amber-400 uppercase font-bold tracking-wider">
                  Địa Danh Đà Nẵng
                </span>
                <h3 className="text-xl font-black text-white">
                  {activeModalLandmark.vietnameseName}
                </h3>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              {activeModalLandmark.description}
            </p>

            <div className="bg-slate-950/70 rounded-xl p-3 border border-slate-800 text-xs text-slate-400 flex flex-col gap-1.5">
              <div className="flex justify-between">
                <span>Vị trí trên bản đồ:</span>
                <span className="font-mono text-amber-300">
                  Col {activeModalLandmark.col}, Row {activeModalLandmark.row}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Phân loại địa điểm:</span>
                <span className="capitalize text-emerald-300">
                  {activeModalLandmark.type}
                </span>
              </div>
            </div>

            <button
              onClick={() => setActiveModalLandmark(null)}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-bold text-sm hover:brightness-110 shadow-lg"
            >
              Đóng & Tiếp Tục Khám Phá
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: CHARACTER PROFILE ================= */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 pointer-events-auto">
          <div className="relative w-full max-w-md bg-slate-900 border-2 border-amber-400 rounded-2xl p-6 shadow-2xl flex flex-col gap-4 text-left">
            <button
              onClick={() => setShowProfileModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-xl bg-emerald-900/60 border-2 border-emerald-400 flex items-center justify-center text-2xl">
                🏹
              </div>
              <div>
                <span className="text-xs text-amber-400 uppercase font-bold tracking-wider">
                  Thông Tin Nhân Vật
                </span>
                <h3 className="text-xl font-black text-white">
                  Frida • Nhà Khám Phá
                </h3>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-300">
              <div className="flex justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                <span>Cấp độ:</span>
                <span className="font-bold text-amber-300">Level {stats.level}</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                <span>Kinh nghiệm (XP):</span>
                <span className="font-bold text-cyan-300">{stats.xp} / {stats.maxXp} XP</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                <span>Tiền game:</span>
                <span className="font-bold text-amber-300">{stats.moneyVnd.toLocaleString('vi-VN')} VND</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                <span>Tốc độ di chuyển:</span>
                <span className="font-mono text-emerald-300">{Math.round(stats.speed)} px/s</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                <span>Hướng quay (8 hướng):</span>
                <span className="font-bold text-white">{stats.direction}</span>
              </div>
            </div>

            <button
              onClick={() => setShowProfileModal(false)}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-950 font-bold text-sm hover:brightness-110 shadow-lg"
            >
              Đóng Hồ Sơ
            </button>
          </div>
        </div>
      )}

      {/* ================= MODAL: KEYBOARD / HELP GUIDE ================= */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 pointer-events-auto">
          <div className="relative w-full max-w-md bg-slate-900 border-2 border-amber-400 rounded-2xl p-6 shadow-2xl flex flex-col gap-4 text-left">
            <button
              onClick={() => setShowHelpModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-black text-white flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-amber-400" /> Hướng Dẫn Điều Khiển Game
            </h3>

            <div className="space-y-2 text-xs text-slate-300">
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="font-bold text-amber-300 block mb-1">Trên Máy Tính (PC / Laptop):</span>
                <ul className="list-disc pl-4 space-y-1 text-slate-400">
                  <li><strong className="text-white">W, A, S, D</strong> hoặc <strong className="text-white">Phím mũi tên</strong>: Di chuyển 8 hướng</li>
                  <li><strong className="text-white">Giữ Shift</strong>: Chạy nhanh (tiêu hao Stamina)</li>
                  <li><strong className="text-white">Chuột</strong>: Nhấp vào nhiệm vụ, vật phẩm và địa danh</li>
                </ul>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="font-bold text-emerald-300 block mb-1">Trên Điện Thoại / Cảm Ứng:</span>
                <ul className="list-disc pl-4 space-y-1 text-slate-400">
                  <li><strong className="text-white">Cần Joystick góc trái</strong>: Vuốt để di chuyển mượt mà</li>
                  <li><strong className="text-white">Nút Tia Chớp góc phải</strong>: Giữ để chạy nhanh</li>
                  <li><strong className="text-white">Nút Lấp Lánh góc phải</strong>: Tương tác với địa danh</li>
                </ul>
              </div>
            </div>

            <button
              onClick={() => setShowHelpModal(false)}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-bold text-sm hover:brightness-110 shadow-lg"
            >
              Đã Hiểu, Quay Lại Game
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
