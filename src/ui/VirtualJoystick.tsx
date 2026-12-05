/**
 * VirtualJoystick: High-performance mobile touch controller
 * Left side: Analog movement/steering joystick (WASD equivalent)
 * Right side: Touch swipe zone for 360° camera rotation
 * Action buttons: XE MÁY (Scooter mount/dismount), BẢN ĐỒ, CHẠY/TĂNG TỐC, and NHẢY/PHANH
 */
import React, { useState, useRef } from 'react';
import { ArrowUp, Zap, MessageSquare, Bike, Map } from 'lucide-react';

interface VirtualJoystickProps {
  onMove: (dirX: number, dirY: number) => void;
  onAction: (action: 'sprint' | 'jump' | 'interact' | 'toggleVehicle', active: boolean) => void;
  onCameraLook?: (dx: number, dy: number) => void;
  isNearInteractable?: boolean;
  isRiding?: boolean;
  onOpenWorldMap?: () => void;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({
  onMove,
  onAction,
  onCameraLook,
  isNearInteractable = false,
  isRiding = false,
  onOpenWorldMap,
}) => {
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const [isSprinting, setIsSprinting] = useState(false);
  const [isJumping, setIsJumping] = useState(false);

  const joystickTouchId = useRef<number | null>(null);
  const baseCenterRef = useRef<{ x: number; y: number } | null>(null);

  const cameraTouchId = useRef<number | null>(null);
  const prevCameraTouch = useRef<{ x: number; y: number } | null>(null);

  const radius = 48;

  const handleJoystickTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joystickTouchId.current !== null) return;

    const touch = e.changedTouches[0];
    joystickTouchId.current = touch.identifier;

    const rect = e.currentTarget.getBoundingClientRect();
    baseCenterRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  };

  const handleJoystickTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joystickTouchId.current === null || !baseCenterRef.current) return;

    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === joystickTouchId.current) {
        const dx = touch.clientX - baseCenterRef.current.x;
        const dy = touch.clientY - baseCenterRef.current.y;
        const dist = Math.hypot(dx, dy);

        let finalX = dx;
        let finalY = dy;
        if (dist > radius) {
          finalX = (dx / dist) * radius;
          finalY = (dy / dist) * radius;
        }

        setKnobPos({ x: finalX, y: finalY });
        onMove(finalX / radius, finalY / radius);
        break;
      }
    }
  };

  const handleJoystickTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joystickTouchId.current) {
        joystickTouchId.current = null;
        baseCenterRef.current = null;
        setKnobPos({ x: 0, y: 0 });
        onMove(0, 0);
        break;
      }
    }
  };

  const handleCameraTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (cameraTouchId.current !== null) return;
    const touch = e.changedTouches[0];
    cameraTouchId.current = touch.identifier;
    prevCameraTouch.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleCameraTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (cameraTouchId.current === null || !prevCameraTouch.current) return;

    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === cameraTouchId.current) {
        const dx = touch.clientX - prevCameraTouch.current.x;
        const dy = touch.clientY - prevCameraTouch.current.y;
        prevCameraTouch.current = { x: touch.clientX, y: touch.clientY };

        if (onCameraLook) {
          onCameraLook(dx * 0.005, dy * 0.005);
        }
        break;
      }
    }
  };

  const handleCameraTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === cameraTouchId.current) {
        cameraTouchId.current = null;
        prevCameraTouch.current = null;
        break;
      }
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-20 flex justify-between items-end p-4 md:hidden">
      {/* Invisible Touch Swipe Zone for Camera Look */}
      <div
        className="absolute top-0 right-0 w-1/2 h-3/4 pointer-events-auto touch-none"
        onTouchStart={handleCameraTouchStart}
        onTouchMove={handleCameraTouchMove}
        onTouchEnd={handleCameraTouchEnd}
        onTouchCancel={handleCameraTouchEnd}
      />

      {/* Left: Movement / Steering Joystick Pad */}
      <div
        className="w-32 h-32 rounded-full bg-slate-950/75 border-2 border-slate-600/75 pointer-events-auto flex items-center justify-center relative touch-none select-none active:border-amber-400 shadow-2xl transition-colors"
        onTouchStart={handleJoystickTouchStart}
        onTouchMove={handleJoystickTouchMove}
        onTouchEnd={handleJoystickTouchEnd}
        onTouchCancel={handleJoystickTouchEnd}
      >
        <div className="absolute text-[10px] font-medium text-slate-400 pointer-events-none">
          {isRiding ? 'Lái Xe' : 'Di Chuyển'}
        </div>
        <div
          style={{ transform: `translate(${knobPos.x}px, ${knobPos.y}px)` }}
          className="w-14 h-14 rounded-full bg-amber-500 shadow-lg border-2 border-white/60 pointer-events-none transition-transform duration-75 flex items-center justify-center"
        >
          <div className="w-4 h-4 rounded-full bg-slate-950/40" />
        </div>
      </div>

      {/* Right: Mobile Traversal & Action Controls */}
      <div className="flex flex-col items-end gap-2.5 pointer-events-auto pb-2">
        <div className="flex items-center gap-2">
          {onOpenWorldMap && (
            <button
              onTouchStart={(e) => {
                e.stopPropagation();
                onOpenWorldMap();
              }}
              className="flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-600 text-slate-200 text-xs font-semibold shadow-lg whitespace-nowrap"
            >
              <Map className="w-3.5 h-3.5 text-amber-400" />
              <span>Bản Đồ</span>
            </button>
          )}

          {/* Mount / Dismount Scooter Button */}
          <button
            onTouchStart={(e) => {
              e.stopPropagation();
              onAction('toggleVehicle', true);
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              onAction('toggleVehicle', false);
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border shadow-xl text-xs font-semibold whitespace-nowrap ${
              isRiding
                ? 'bg-rose-600 border-rose-300 text-white'
                : 'bg-emerald-600 border-emerald-300 text-white'
            }`}
          >
            <Bike className="w-4 h-4" />
            <span>{isRiding ? 'Xuống Xe' : 'Xe Máy'}</span>
          </button>
        </div>

        {/* Sprint / Boost Toggle */}
        <button
          onTouchStart={(e) => {
            e.stopPropagation();
            const next = !isSprinting;
            setIsSprinting(next);
            onAction('sprint', next);
          }}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl border shadow-xl text-xs font-semibold whitespace-nowrap ${
            isSprinting
              ? 'bg-amber-500 border-amber-300 text-slate-950'
              : 'bg-slate-900/90 border-slate-600 text-slate-200'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>{isRiding ? 'Tăng Tốc' : 'Chạy Nhanh'}</span>
        </button>

        <div className="flex items-center gap-3">
          {isNearInteractable && (
            <button
              onTouchStart={(e) => {
                e.stopPropagation();
                onAction('interact', true);
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                onAction('interact', false);
              }}
              className="w-14 h-14 rounded-full bg-emerald-600 border-2 border-emerald-400 text-white flex flex-col items-center justify-center shadow-lg text-[10px] font-bold"
            >
              <MessageSquare className="w-5 h-5 mb-0.5" />
              <span>[E]</span>
            </button>
          )}

          {/* Jump / Handbrake Button */}
          <button
            onTouchStart={(e) => {
              e.stopPropagation();
              setIsJumping(true);
              onAction('jump', true);
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              setIsJumping(false);
              onAction('jump', false);
            }}
            className={`w-16 h-16 rounded-full flex flex-col items-center justify-center border-2 shadow-2xl font-bold text-[11px] transition-transform ${
              isJumping
                ? 'bg-amber-400 border-white text-slate-950 scale-95'
                : 'bg-amber-500 border-white/60 text-slate-950'
            }`}
          >
            <ArrowUp className="w-6 h-6 stroke-[2.5]" />
            <span>{isRiding ? 'PHANH' : 'NHẢY'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
