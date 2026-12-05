/**
 * GameOverlay V2.0: Non-occluding 3D HUD overlay (<15% viewport occlusion, zero backdrop-blur)
 * Integrates scooter mount/dismount controls [F], interactive Đà Nẵng World Map [M],
 * smooth 4-phase Time of Day (Sáng · Trưa · Hoàng Hôn · Đêm), Weather (Nắng · Mây · Mưa),
 * 4-Tier Graphics Quality (Thấp · Vừa · Cao · Ultra), Cầu Rồng Fire/Water Show, and GLB Character selector.
 */
import React, { useState } from 'react';
import {
  Volume2,
  VolumeX,
  Sunrise,
  Sun,
  Moon,
  Sunset,
  Cloud,
  CloudRain,
  Compass,
  Coins,
  Award,
  Zap,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  User,
  MousePointer,
  Building2,
  Layers,
  Flame,
  Droplets,
  Bike,
  Map,
  Camera,
  RotateCw,
} from 'lucide-react';
import { MiniMap } from './MiniMap';
import {
  GraphicsQuality,
  LandmarkLocation,
  PlayerStats,
  TimeOfDay,
  WeatherCondition,
} from '../types/game';

interface GameOverlayProps {
  stats: PlayerStats;
  playerX: number;
  playerZ: number;
  playerRotY: number;
  scooterX: number;
  scooterZ: number;
  landmarks: LandmarkLocation[];
  selectedTime: TimeOfDay;
  onSelectTime: (t: TimeOfDay) => void;
  selectedWeather: WeatherCondition;
  onSelectWeather: (w: WeatherCondition) => void;
  graphicsQuality: GraphicsQuality;
  onSelectGraphicsQuality: (q: GraphicsQuality) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  activeDiscovery: LandmarkLocation | null;
  onDismissDiscovery: () => void;
  onOpenCharacterModal: () => void;
  onOpenCityAssetModal?: () => void;
  onOpenWorldMap: () => void;
  onToggleVehicle: () => void;
  activeModelName: string;
  onTogglePointerLock?: () => void;
  isPointerLocked?: boolean;
  onTriggerDragonShow?: (mode: 'fire' | 'water') => void;
  onToggleHanBridge?: () => void;
  onToggleCheckin?: () => void;
}

export const GameOverlay: React.FC<GameOverlayProps> = ({
  stats,
  playerX,
  playerZ,
  playerRotY,
  scooterX,
  scooterZ,
  landmarks,
  selectedTime,
  onSelectTime,
  selectedWeather,
  onSelectWeather,
  graphicsQuality,
  onSelectGraphicsQuality,
  isMuted,
  onToggleMute,
  activeDiscovery,
  onDismissDiscovery,
  onOpenCharacterModal,
  onOpenCityAssetModal,
  onOpenWorldMap,
  onToggleVehicle,
  activeModelName,
  onTogglePointerLock,
  isPointerLocked = false,
  onTriggerDragonShow,
  onToggleHanBridge,
  onToggleCheckin,
}) => {
  const [isDockCollapsed, setIsDockCollapsed] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  const getMovementLabel = () => {
    if (stats.isRiding) {
      return stats.speed > 0.4 ? 'Đang lái xe máy' : 'Đỗ xe nổ máy';
    }
    if (!stats.isGrounded) return 'Đang nhảy';
    if (stats.speed > 5.5) return 'Chạy nhanh';
    if (stats.speed > 0.25) return 'Đi bộ';
    return 'Đứng yên';
  };

  return (
    <div className="absolute inset-0 z-10 pointer-events-none select-none flex flex-col justify-between p-3 md:p-5 overflow-hidden">
      {/* --- TOP ROW: COMPACT PLAYER SUMMARY & CLICKABLE MINIMAP --- */}
      <div className="flex items-start justify-between w-full pointer-events-auto">
        {/* Left: Compact Player Card */}
        <div className="flex flex-col gap-1.5 max-w-xs md:max-w-sm bg-slate-950/90 border border-slate-800 rounded-xl px-3.5 py-2.5 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center text-slate-950 font-bold text-xs shrink-0 tabular-nums">
              Lv.{stats.level}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-xs font-semibold text-white gap-2">
                <span className="truncate">Nhà Khám Phá Đà Nẵng</span>
                <span className="font-mono text-amber-400 tabular-nums shrink-0">
                  {stats.xp}/{stats.maxXp} XP
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full mt-1 overflow-hidden">
                <div
                  style={{ width: `${Math.min(100, (stats.xp / stats.maxXp) * 100)}%` }}
                  className="h-full bg-amber-400 rounded-full transition-all duration-200"
                />
              </div>
            </div>
          </div>

          {/* Unboxed clean metadata line */}
          <div className="flex items-center gap-2 text-xs text-slate-300 pt-1 border-t border-slate-800/80">
            <span className="inline-flex items-center gap-1 font-mono text-amber-300 tabular-nums shrink-0">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              {stats.moneyVnd.toLocaleString('vi-VN')} đ
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="inline-flex items-center gap-1 shrink-0">
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              <span className="w-11 h-1.5 bg-slate-800 rounded-full overflow-hidden inline-block">
                <span
                  style={{ width: `${(stats.stamina / stats.maxStamina) * 100}%` }}
                  className="block h-full bg-emerald-400 rounded-full"
                />
              </span>
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-300 truncate">{getMovementLabel()}</span>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-amber-200 truncate">
            <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate font-medium">{stats.currentLandmark}</span>
          </div>
        </div>

        {/* Right: Interactive MiniMap Radar & Quick Utility Buttons */}
        <div className="flex flex-col items-end gap-2">
          <MiniMap
            playerX={playerX}
            playerZ={playerZ}
            playerRotY={playerRotY}
            scooterX={scooterX}
            scooterZ={scooterZ}
            isRiding={stats.isRiding}
            landmarks={landmarks}
            onOpenWorldMap={onOpenWorldMap}
          />

          <div className="flex items-center gap-1 bg-slate-950/90 p-1 rounded-xl border border-slate-800">
            <button
              onClick={onOpenWorldMap}
              className="p-1.5 text-amber-400 hover:text-amber-300 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title="Bản đồ thành phố & Dịch chuyển nhanh (Phím M)"
            >
              <Map className="w-4 h-4" />
            </button>

            {onTogglePointerLock && (
              <button
                onClick={onTogglePointerLock}
                className={`p-1.5 rounded-lg transition-colors hidden md:block cursor-pointer ${
                  isPointerLocked
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
                title="Khóa chuột xoay camera (Phím L)"
              >
                <MousePointer className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={() => setShowHelpModal(true)}
              className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              title="Hướng dẫn điều khiển"
            >
              <HelpCircle className="w-4 h-4 text-sky-400" />
            </button>

            <button
              onClick={onToggleMute}
              className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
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
      </div>

      {/* --- LANDMARK DISCOVERED TOAST --- */}
      {activeDiscovery && (
        <div className="mx-auto my-auto max-w-md w-full bg-slate-950/95 border border-amber-500/70 rounded-2xl p-4 shadow-2xl pointer-events-auto">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-amber-400" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-amber-400">
                Khám phá địa danh mới · +25 XP · +20.000 đ
              </div>
              <h3 className="text-base font-bold text-white mt-0.5">{activeDiscovery.name}</h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                {activeDiscovery.description}
              </p>
            </div>
          </div>
          <button
            onClick={onDismissDiscovery}
            className="w-full mt-3 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            Tiếp Tục Khám Phá
          </button>
        </div>
      )}

      {/* --- BOTTOM ROW: UNIFIED COLLAPSIBLE CONTROL DOCK --- */}
      <div className="flex flex-col items-center pointer-events-auto mx-auto max-w-[940px] w-full gap-1.5">
        {/* Contextual Nearby Scooter & Scenic Check-in Prompts */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {stats.nearScooter && !stats.isRiding && !stats.isCheckinCameraActive && (
            <button
              onClick={onToggleVehicle}
              className="px-3.5 py-1.5 rounded-xl bg-slate-950/92 border border-emerald-500/70 text-xs text-emerald-300 hover:text-white hover:bg-emerald-600 transition-colors flex items-center gap-2 shadow-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              <Bike className="w-3.5 h-3.5" />
              <span>Nhấn [F] lên xe máy 43-C1 cạnh bạn</span>
            </button>
          )}

          {onToggleCheckin && (stats.nearCheckinName || stats.isCheckinCameraActive) && (
            <button
              onClick={onToggleCheckin}
              className={`px-3.5 py-1.5 rounded-xl border text-xs transition-colors flex items-center gap-2 shadow-lg cursor-pointer whitespace-nowrap shrink-0 ${
                stats.isCheckinCameraActive
                  ? 'bg-amber-500 border-amber-400 text-slate-950 font-semibold hover:bg-amber-400'
                  : 'bg-slate-950/92 border-amber-500/70 text-amber-300 hover:text-slate-950 hover:bg-amber-500'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>
                {stats.isCheckinCameraActive
                  ? 'Nhấn [C] Thoát Góc Máy Check-in'
                  : `Nhấn [C] Góc Máy Check-in: ${stats.nearCheckinName}`}
              </span>
            </button>
          )}
        </div>

        <div className="flex flex-col items-center w-full">
          <button
            onClick={() => setIsDockCollapsed(!isDockCollapsed)}
            className="flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-slate-950/90 border-t border-x border-slate-800 text-[11px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isDockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Hiện Thanh Công Cụ</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Ẩn Giao Diện (Zen Mode)</span>
              </>
            )}
          </button>

          {!isDockCollapsed && (
            <div className="w-full px-3.5 py-2.5 bg-slate-950/92 border border-slate-800 rounded-2xl shadow-2xl flex flex-col gap-2 text-xs">
              {/* Row 1: Speed + Traversal + Time of Day + Weather */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                {/* Speedometer & Active 3D Character */}
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-amber-400 font-semibold tabular-nums whitespace-nowrap">
                    {stats.speedKmh.toFixed(1)} km/h
                  </span>
                  <span className="text-slate-700 hidden lg:inline">·</span>
                  <span className="text-slate-400 hidden lg:inline truncate max-w-[180px]">
                    {activeModelName}
                  </span>
                </div>

                {/* Traversal Controls: Ride Scooter [F] & World Map [M] */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={onToggleVehicle}
                    className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      stats.isRiding
                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    }`}
                    title="Lên hoặc xuống xe máy 3D đi khắp thành phố (Phím F)"
                  >
                    <Bike className="w-3.5 h-3.5" />
                    <span>{stats.isRiding ? 'Xuống Xe [F]' : 'Lái Xe Máy [F]'}</span>
                  </button>

                  <button
                    onClick={onOpenWorldMap}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                    title="Mở bản đồ ba cầu Sông Hàn – Biển Mỹ Khê (Phím M)"
                  >
                    <Map className="w-3.5 h-3.5" />
                    <span>Bản Đồ [M]</span>
                  </button>
                </div>

                {/* Smooth 4-Phase Time of Day Switcher */}
                <div className="flex items-center gap-0.5 bg-slate-900 p-1 rounded-xl border border-slate-800 shrink-0">
                  <button
                    onClick={() => onSelectTime('morning')}
                    className={`px-2 py-1 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedTime === 'morning'
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                    title="Bình minh buổi sáng"
                  >
                    <Sunrise className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Sáng</span>
                  </button>
                  <button
                    onClick={() => onSelectTime('noon')}
                    className={`px-2 py-1 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedTime === 'noon'
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                    title="Trưa nắng trong xanh"
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Trưa</span>
                  </button>
                  <button
                    onClick={() => onSelectTime('sunset')}
                    className={`px-2 py-1 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedTime === 'sunset'
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                    title="Hoàng hôn sông Hàn"
                  >
                    <Sunset className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Hoàng Hôn</span>
                  </button>
                  <button
                    onClick={() => onSelectTime('night')}
                    className={`px-2 py-1 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedTime === 'night'
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                    title="Đêm Đà Nẵng rực sáng"
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Đêm</span>
                  </button>
                </div>

                {/* Dynamic Weather Switcher (Nắng · Mây · Mưa phản chiếu mặt đường) */}
                <div className="hidden md:flex items-center gap-0.5 bg-slate-900 p-1 rounded-xl border border-slate-800 shrink-0">
                  <button
                    onClick={() => onSelectWeather('clear')}
                    className={`px-2 py-1 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedWeather === 'clear'
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                    title="Trời quang đãng"
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>Quang</span>
                  </button>
                  <button
                    onClick={() => onSelectWeather('cloudy')}
                    className={`px-2 py-1 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedWeather === 'cloudy'
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                    title="Trời nhiều mây"
                  >
                    <Cloud className="w-3.5 h-3.5" />
                    <span>Mây</span>
                  </button>
                  <button
                    onClick={() => onSelectWeather('rain')}
                    className={`px-2 py-1 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedWeather === 'rain'
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                    title="Mưa rào & mặt đường ướt phản chiếu"
                  >
                    <CloudRain className="w-3.5 h-3.5" />
                    <span>Mưa</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Dragon Bridge Fire/Water Show + 4-Tier PBR Graphics + Character/Asset Modals */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80">
                {/* Cầu Rồng Fire/Water Show & Cầu Sông Hàn 90° Swing Trigger Controls */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {onTriggerDragonShow && (
                    <>
                      <button
                        onClick={() => onTriggerDragonShow('fire')}
                        className="px-2.5 py-1 rounded-lg bg-orange-500/15 hover:bg-orange-500 border border-orange-500/40 text-orange-300 hover:text-slate-950 font-medium transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                        title="Kích hoạt Cầu Rồng phun lửa 3D"
                      >
                        <Flame className="w-3.5 h-3.5" />
                        <span>Phun Lửa</span>
                      </button>
                      <button
                        onClick={() => onTriggerDragonShow('water')}
                        className="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-400 border border-sky-500/40 text-sky-300 hover:text-slate-950 font-medium transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                        title="Kích hoạt Cầu Rồng phun nước 3D"
                      >
                        <Droplets className="w-3.5 h-3.5" />
                        <span>Phun Nước</span>
                      </button>
                    </>
                  )}

                  {onToggleHanBridge && (
                    <button
                      onClick={onToggleHanBridge}
                      className={`px-2.5 py-1 rounded-lg border font-medium transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                        stats.hanBridgeSwung || (stats.hanBridgeAngleDeg ?? 0) > 1
                          ? 'bg-cyan-500 border-cyan-400 text-slate-950 font-semibold hover:bg-cyan-400'
                          : 'bg-cyan-500/15 hover:bg-cyan-400 border-cyan-500/40 text-cyan-300 hover:text-slate-950'
                      }`}
                      title="Quay nhịp giữa Cầu Sông Hàn 90° dọc dòng sông cho tàu qua (Phím G)"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>
                        {stats.hanBridgeSwung || (stats.hanBridgeAngleDeg ?? 0) > 1
                          ? `Đóng Cầu · ${Math.round(stats.hanBridgeAngleDeg ?? 0)}° [G]`
                          : 'Quay Cầu 90° [G]'}
                      </span>
                    </button>
                  )}
                </div>

                {/* 4-Tier PBR & Post-Processing Quality Selector (Thấp · Vừa · Cao · Ultra) */}
                <div className="hidden sm:flex items-center gap-0.5 bg-slate-900 p-1 rounded-xl border border-slate-800 shrink-0">
                  <span className="px-1.5 text-[11px] text-slate-400 inline-flex items-center gap-1 whitespace-nowrap">
                    <Layers className="w-3 h-3 text-sky-400" />
                    Đồ họa:
                  </span>
                  {(
                    [
                      { key: 'low', label: 'Thấp' },
                      { key: 'medium', label: 'Vừa' },
                      { key: 'high', label: 'PBR Cao' },
                      { key: 'ultra', label: 'Ultra' },
                    ] as { key: GraphicsQuality; label: string }[]
                  ).map((tier) => (
                    <button
                      key={tier.key}
                      onClick={() => onSelectGraphicsQuality(tier.key)}
                      className={`px-2 py-0.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        graphicsQuality === tier.key
                          ? 'bg-sky-500 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {tier.label}
                    </button>
                  ))}
                </div>

                {/* GLB Character & Urban Asset Inspector Buttons */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={onOpenCharacterModal}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Nhân Vật 3D</span>
                  </button>

                  {onOpenCityAssetModal && (
                    <button
                      onClick={onOpenCityAssetModal}
                      className="hidden lg:flex px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 font-medium items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      <span>Tài Nguyên</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* --- CONTROLS HELP MODAL --- */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 pointer-events-auto">
          <div className="max-w-md w-full bg-slate-900 border border-slate-700 rounded-2xl p-5 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Hướng Dẫn Điều Khiển Đà Nẵng 3D</h3>
            <p className="text-xs text-slate-400 mt-1">
              Tự do đi bộ và lái xe máy qua cả 3 cây cầu Sông Hàn (Cầu Rồng, Cầu Sông Hàn, Cầu Trần Thị Lý) từ Chợ Hàn ra Bãi Biển Mỹ Khê.
            </p>

            <div className="mt-4 space-y-2 text-xs text-slate-200">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-800/80">
                <span className="font-mono text-amber-400 font-semibold">W, A, S, D / Mũi Tên</span>
                <span className="text-slate-300">Đi bộ / Đánh lái xe máy</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-800/80">
                <span className="font-mono text-emerald-400 font-semibold">Phím F</span>
                <span className="text-slate-300">Lên / Xuống xe máy 3D ở mọi nơi</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-800/80">
                <span className="font-mono text-amber-400 font-semibold">Phím C</span>
                <span className="text-slate-300">Góc máy Check-in điện ảnh tại địa danh</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-800/80">
                <span className="font-mono text-cyan-400 font-semibold">Phím G</span>
                <span className="text-slate-300">Quay nhịp giữa Cầu Sông Hàn 90°</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-800/80">
                <span className="font-mono text-amber-400 font-semibold">Phím M</span>
                <span className="text-slate-300">Bản đồ thành phố & Dịch chuyển nhanh</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-800/80">
                <span className="font-mono text-amber-400 font-semibold">Shift (Giữ)</span>
                <span className="text-slate-300">Chạy nhanh / Tăng tốc xe máy</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-800/80">
                <span className="font-mono text-amber-400 font-semibold">Space</span>
                <span className="text-slate-300">Nhảy (đi bộ) / Phanh gấp (xe máy)</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-800/80">
                <span className="font-mono text-amber-400 font-semibold">Kéo Chuột / Lăn Chuột</span>
                <span className="text-slate-300">Xoay camera GTA V / Thu phóng gần xa</span>
              </div>
            </div>

            <button
              onClick={() => setShowHelpModal(false)}
              className="w-full mt-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold rounded-xl transition-colors cursor-pointer text-xs whitespace-nowrap"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
