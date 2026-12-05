/**
 * MiniMap V2.0: Interactive top-down radar covering the expanded Đà Nẵng basin
 * (Chợ Hàn & Phố Trần Phú -> Sông Hàn with all 3 Bridges: Cầu Quay Sông Hàn, Cầu Rồng, Cầu Trần Thị Lý -> Bãi Biển Mỹ Khê).
 * Clicking the radar opens the full-screen Đà Nẵng World Map with Fast Travel [M].
 */
import React from 'react';
import { LandmarkLocation } from '../types/game';

interface MiniMapProps {
  playerX: number;
  playerZ: number;
  playerRotY: number;
  scooterX?: number;
  scooterZ?: number;
  isRiding?: boolean;
  landmarks: LandmarkLocation[];
  onOpenWorldMap?: () => void;
}

export const MiniMap: React.FC<MiniMapProps> = ({
  playerX,
  playerZ,
  playerRotY,
  scooterX = 86.5,
  scooterZ = 36.2,
  isRiding = false,
  landmarks,
  onOpenWorldMap,
}) => {
  const mapW = 152;
  const mapH = 140;
  // Geographic bounds: West (-215) to East Sea (+340), South (-195) to North (+205)
  const minWX = -215;
  const maxWX = 340;
  const minWZ = -195;
  const maxWZ = 205;

  const toX = (wx: number) =>
    Math.max(5, Math.min(mapW - 5, ((wx - minWX) / (maxWX - minWX)) * mapW));
  // North (+Z) is at top (y = 0)
  const toY = (wz: number) =>
    Math.max(5, Math.min(mapH - 5, ((maxWZ - wz) / (maxWZ - minWZ)) * mapH));

  const playerPos = { x: toX(playerX), y: toY(playerZ) };
  const scooterPos = { x: toX(scooterX), y: toY(scooterZ) };

  return (
    <button
      type="button"
      onClick={onOpenWorldMap}
      title="Nhấn để mở Bản Đồ Thành Phố & Dịch Chuyển Nhanh (Phím M)"
      className="group relative w-[152px] h-[140px] rounded-2xl bg-slate-950/90 border border-slate-700/85 hover:border-amber-400/80 shadow-2xl p-1.5 overflow-hidden flex flex-col justify-between transition-colors cursor-pointer text-left"
    >
      {/* Architectural City-to-Sea Radar SVG */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none">
        {/* Landmass Base */}
        <rect x={0} y={0} width={toX(274)} height={mapH} fill="#0f172a" />

        {/* My Khe Golden Sand Strip */}
        <rect
          x={toX(268)}
          y={0}
          width={toX(324) - toX(268)}
          height={mapH}
          fill="#d97706"
          opacity={0.45}
        />

        {/* East Sea (Biển Đông) */}
        <rect
          x={toX(322)}
          y={0}
          width={mapW - toX(322)}
          height={mapH}
          fill="#0284c7"
          opacity={0.55}
        />

        {/* Han River Channel (X: -35 to +35) */}
        <rect
          x={toX(-35)}
          y={0}
          width={toX(35) - toX(-35)}
          height={mapH}
          fill="#0369a1"
          opacity={0.65}
        />

        {/* Main North-South Streets */}
        {[-152, -78, 78, 162, 248].map((rx) => (
          <line
            key={rx}
            x1={toX(rx)}
            y1={0}
            x2={toX(rx)}
            y2={mapH}
            stroke="#475569"
            strokeWidth={1.6}
            opacity={0.7}
          />
        ))}

        {/* Main East-West Boulevards (including Cầu Trần Thị Lý corridor at Z = -155) */}
        {[135, 0, -112, -155].map((rz) => (
          <line
            key={rz}
            x1={toX(-205)}
            y1={toY(rz)}
            x2={toX(260)}
            y2={toY(rz)}
            stroke="#475569"
            strokeWidth={1.5}
            opacity={0.7}
          />
        ))}

        {/* Chợ Hàn Block */}
        <rect
          x={toX(-136)}
          y={toY(122)}
          width={Math.max(4, toX(-94) - toX(-136))}
          height={Math.max(4, toY(88) - toY(122))}
          fill="#f59e0b"
          opacity={0.6}
        />

        {/* Cầu Quay Sông Hàn (Z = +135, Overpass X: -124 -> +124) */}
        <line
          x1={toX(-124)}
          y1={toY(135)}
          x2={toX(124)}
          y2={toY(135)}
          stroke="#38bdf8"
          strokeWidth={3}
        />

        {/* Cầu Rồng (Z = 0, Overpass X: -124 -> +124) */}
        <line
          x1={toX(-124)}
          y1={toY(0)}
          x2={toX(124)}
          y2={toY(0)}
          stroke="#f59e0b"
          strokeWidth={3.5}
        />

        {/* Cầu Trần Thị Lý (Z = -155, Overpass X: -124 -> +124) */}
        <line
          x1={toX(-124)}
          y1={toY(-155)}
          x2={toX(124)}
          y2={toY(-155)}
          stroke="#c084fc"
          strokeWidth={3}
        />
      </svg>

      {/* Landmark Dots */}
      {landmarks.map((lm) => {
        const lx = toX(lm.x);
        const ly = toY(lm.z);
        return (
          <span
            key={lm.id}
            style={{ left: `${lx}px`, top: `${ly}px` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-amber-400 border border-slate-950 pointer-events-none"
          />
        );
      })}

      {/* Parked Scooter Marker */}
      {!isRiding && (
        <span
          style={{ left: `${scooterPos.x}px`, top: `${scooterPos.y}px` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-rose-500 border border-white pointer-events-none"
        />
      )}

      {/* Player Directional Arrow */}
      <span
        style={{
          left: `${playerPos.x}px`,
          top: `${playerPos.y}px`,
          transform: `translate(-50%, -50%) rotate(${playerRotY}rad)`,
        }}
        className="absolute z-10 w-4 h-4 pointer-events-none flex items-center justify-center"
      >
        <span className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[9px] border-b-cyan-400" />
      </span>

      {/* Cardinal Points */}
      <span className="absolute top-1 left-1/2 -translate-x-1/2 text-[9px] font-mono text-slate-300 font-bold pointer-events-none">
        B
      </span>
      <span className="absolute left-1 top-1/2 -translate-y-1/2 text-[9px] font-mono text-slate-400 font-bold pointer-events-none">
        T
      </span>
      <span className="absolute right-1 top-1/2 -translate-y-1/2 text-[9px] font-mono text-slate-400 font-bold pointer-events-none">
        Đ
      </span>

      {/* Footer Coordinate + Map Prompt */}
      <div className="relative z-10 mt-auto flex items-center justify-between text-[9px] font-mono text-slate-300 bg-slate-950/90 rounded px-1.5 py-0.5 border border-slate-800/80 tabular-nums w-full">
        <span>
          {playerX.toFixed(0)}, {playerZ.toFixed(0)}
        </span>
        <span className="text-amber-400 group-hover:text-amber-300 font-sans font-semibold">
          Bản đồ [M]
        </span>
      </div>
    </button>
  );
};
