/**
 * WorldMapModal V2.0: Interactive Full-City Map of Đà Nẵng (Sông – Phố – Biển)
 * Displays Chợ Hàn, Phố Trần Phú, Sông Hàn, Cầu Quay Sông Hàn, Cầu Rồng, Cầu Trần Thị Lý,
 * Đại Lộ Võ Văn Kiệt, Công Viên Biển Đông & Bãi Biển Mỹ Khê with live player/scooter radar
 * and 1-click Fast Travel (Dịch chuyển nhanh) to any landmark or street intersection.
 */
import React, { useState } from 'react';
import { X, Navigation, MapPin, Bike, Compass } from 'lucide-react';
import { LandmarkLocation } from '../types/game';

interface WorldMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  playerX: number;
  playerZ: number;
  playerRotY: number;
  scooterX: number;
  scooterZ: number;
  isRiding: boolean;
  landmarks: LandmarkLocation[];
  onFastTravel: (x: number, z: number, label: string) => void;
  hanBridgeAngleDeg?: number;
}

type CategoryFilter = 'all' | 'bridge' | 'market' | 'beach' | 'park';

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  isOpen,
  onClose,
  playerX,
  playerZ,
  playerRotY,
  scooterX,
  scooterZ,
  isRiding,
  landmarks,
  onFastTravel,
  hanBridgeAngleDeg = 0,
}) => {
  const [selectedId, setSelectedId] = useState<string>(landmarks[0]?.id ?? 'dragon_bridge');
  const [filter, setFilter] = useState<CategoryFilter>('all');

  if (!isOpen) return null;

  // World bounds mapped onto 760 x 520 SVG coordinate frame
  // World X: -220 (West Trần Phú) -> +350 (East Sea / Mỹ Khê)
  // World Z: +210 (North Cầu Sông Hàn) -> -200 (South Cầu Trần Thị Lý)
  // North (+Z) is placed at TOP of map for natural geographic reading
  const svgW = 760;
  const svgH = 520;
  const minWX = -220;
  const maxWX = 350;
  const minWZ = -200;
  const maxWZ = 210;

  const toSvgX = (wx: number) => ((wx - minWX) / (maxWX - minWX)) * svgW;
  const toSvgY = (wz: number) => ((maxWZ - wz) / (maxWZ - minWZ)) * svgH;

  const fromSvgCoords = (sx: number, sy: number) => {
    const wx = minWX + (sx / svgW) * (maxWX - minWX);
    const wz = maxWZ - (sy / svgH) * (maxWZ - minWZ);
    return { wx, wz };
  };

  const filteredLandmarks = landmarks.filter((lm) => {
    if (filter === 'all') return true;
    if (filter === 'park') return lm.category === 'park' || lm.category === 'avenue';
    return lm.category === filter;
  });

  const selectedLandmark =
    landmarks.find((l) => l.id === selectedId) || filteredLandmarks[0] || landmarks[0];

  const playerDeg = (playerRotY * 180) / Math.PI;

  const handleSvgMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * svgW;
    const sy = ((e.clientY - rect.top) / rect.height) * svgH;
    const { wx, wz } = fromSvgCoords(sx, sy);

    // Allow teleporting onto all 3 bridges (Z=135 when closed, Z=0, Z=-155) and Love Lock Pier (Z=38)
    const hanSwungOpen = hanBridgeAngleDeg > 8;
    const onHanBridgeFixedOrClosed =
      Math.abs(wz - 135) <= 8 && (!hanSwungOpen || Math.abs(wx) >= 40);
    const inRiver =
      wx > -34 &&
      wx < 34 &&
      Math.abs(wz) > 8 &&
      !onHanBridgeFixedOrClosed &&
      Math.abs(wz + 155) > 8 &&
      !(wx >= 14 && wx <= 35 && wz >= 35 && wz <= 41);

    const safeX = inRiver ? (wx < 0 ? -44 : 44) : Math.max(-205, Math.min(315, wx));
    const safeZ = Math.max(-185, Math.min(198, wz));
    onFastTravel(safeX, safeZ, `Tọa độ (${safeX.toFixed(0)}, ${safeZ.toFixed(0)})`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-black/80 pointer-events-auto select-none">
      <div className="max-w-6xl w-full bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-2.5 min-w-0">
            <Compass className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base md:text-lg font-bold text-white truncate">
                Bản Đồ Thành Phố Đà Nẵng · Ba Cây Cầu Sông Hàn & Biển Mỹ Khê
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Chọn địa danh hoặc nhấp trực tiếp lên tuyến đường, mặt cầu bất kỳ để dịch chuyển tức thời
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
            title="Đóng bản đồ (Phím M)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main 2-Column Interactive Map + Directory */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0 overflow-hidden">
          {/* Left: Interactive Architectural Vector Map */}
          <div className="lg:col-span-8 bg-slate-950 p-3 md:p-4 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800 overflow-hidden">
            <div className="relative w-full aspect-[760/520] rounded-xl overflow-hidden border border-slate-800 bg-[#0c1926]">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                onClick={handleSvgMapClick}
                className="w-full h-full cursor-crosshair"
              >
                {/* Landmass West & East Banks */}
                <rect x={0} y={0} width={toSvgX(274)} height={svgH} fill="#111c27" />

                {/* West & East Riverside Green Parks */}
                <rect
                  x={toSvgX(-66)}
                  y={0}
                  width={toSvgX(-35) - toSvgX(-66)}
                  height={svgH}
                  fill="#132a23"
                />
                <rect
                  x={toSvgX(35)}
                  y={0}
                  width={toSvgX(64) - toSvgX(35)}
                  height={svgH}
                  fill="#132826"
                />

                {/* Golden Sloping Sand of Bãi Biển Mỹ Khê (X: 268 -> 326) */}
                <rect
                  x={toSvgX(268)}
                  y={0}
                  width={toSvgX(326) - toSvgX(268)}
                  height={svgH}
                  fill="#c29b61"
                  opacity={0.85}
                />

                {/* Biển Đông Turquoise Surf & Deep Ocean (X > 324) */}
                <rect
                  x={toSvgX(324)}
                  y={0}
                  width={svgW - toSvgX(324)}
                  height={svgH}
                  fill="#0369a1"
                />
                <line
                  x1={toSvgX(325)}
                  y1={0}
                  x2={toSvgX(325)}
                  y2={svgH}
                  stroke="#e0f2fe"
                  strokeWidth={2.5}
                  strokeDasharray="8 5"
                  opacity={0.85}
                />

                {/* Sông Hàn River Channel (X: -35 -> +35) */}
                <rect
                  x={toSvgX(-35)}
                  y={0}
                  width={toSvgX(35) - toSvgX(-35)}
                  height={svgH}
                  fill="#075985"
                />

                {/* Major North-South Boulevards */}
                {[
                  { x: -152, w: 12, label: 'Đ. Trần Phú' },
                  { x: -78, w: 14, label: 'Đ. Bạch Đằng' },
                  { x: 78, w: 14, label: 'Đ. Trần Hưng Đạo' },
                  { x: 162, w: 15, label: 'Đ. Ngô Quyền' },
                  { x: 248, w: 16, label: 'Đ. Võ Nguyên Giáp' },
                ].map((rd) => (
                  <g key={rd.label}>
                    <line
                      x1={toSvgX(rd.x)}
                      y1={0}
                      x2={toSvgX(rd.x)}
                      y2={svgH}
                      stroke="#334155"
                      strokeWidth={rd.w}
                    />
                    <line
                      x1={toSvgX(rd.x)}
                      y1={0}
                      x2={toSvgX(rd.x)}
                      y2={svgH}
                      stroke="#64748b"
                      strokeWidth={1}
                      strokeDasharray="6 6"
                    />
                    <text
                      x={toSvgX(rd.x) - 6}
                      y={svgH - 18}
                      fill="#94a3b8"
                      fontSize="10"
                      fontWeight="600"
                      transform={`rotate(-90, ${toSvgX(rd.x) - 6}, ${svgH - 18})`}
                    >
                      {rd.label}
                    </text>
                  </g>
                ))}

                {/* Major East-West Cross Streets & Boulevards (connecting into ±124m bridge ramps) */}
                {[
                  { z: 135, x1: -205, x2: -124, w: 12, label: 'Đ. Hùng Vương' },
                  { z: 76, x1: -205, x2: -78, w: 10, label: 'Đ. Trần Quốc Toản' },
                  { z: 0, x1: -205, x2: -124, w: 14, label: 'Đ. Nguyễn Văn Linh' },
                  { z: -112, x1: -205, x2: -78, w: 10, label: 'Đ. Nguyễn Thái Học' },
                  { z: -155, x1: -205, x2: -124, w: 12, label: 'Đ. Duy Tân' },
                  { z: 135, x1: 124, x2: 262, w: 14, label: 'Đ. Phạm Văn Đồng' },
                  { z: 0, x1: 124, x2: 262, w: 16, label: 'ĐL. Võ Văn Kiệt' },
                  { z: -112, x1: 78, x2: 262, w: 11, label: 'Đ. Nguyễn Văn Thoại' },
                  { z: -155, x1: 124, x2: 262, w: 12, label: 'Đ. Nguyễn Văn Thoại (Nam)' },
                ].map((ew, idx) => (
                  <g key={idx}>
                    <line
                      x1={toSvgX(ew.x1)}
                      y1={toSvgY(ew.z)}
                      x2={toSvgX(ew.x2)}
                      y2={toSvgY(ew.z)}
                      stroke="#334155"
                      strokeWidth={ew.w}
                    />
                    <text
                      x={(toSvgX(ew.x1) + toSvgX(ew.x2)) * 0.5}
                      y={toSvgY(ew.z) - 8}
                      fill="#cbd5e1"
                      fontSize="9.5"
                      fontWeight="600"
                      textAnchor="middle"
                    >
                      {ew.label}
                    </text>
                  </g>
                ))}

                {/* Chợ Hàn Footprint (-136..-94, 88..122) */}
                <rect
                  x={toSvgX(-136)}
                  y={toSvgY(122)}
                  width={toSvgX(-94) - toSvgX(-136)}
                  height={toSvgY(88) - toSvgY(122)}
                  rx={4}
                  fill="#b45309"
                  stroke="#fbbf24"
                  strokeWidth={1.5}
                />
                <text
                  x={toSvgX(-115)}
                  y={toSvgY(105) + 3}
                  fill="#fef3c7"
                  fontSize="10"
                  fontWeight="700"
                  textAnchor="middle"
                >
                  CHỢ HÀN
                </text>

                {/* Cầu Quay Sông Hàn (Z = 135, Overpass X: -124..-39 & +39..+124 + Live 90° Swing Span) */}
                <line
                  x1={toSvgX(-124)}
                  y1={toSvgY(135)}
                  x2={toSvgX(-39)}
                  y2={toSvgY(135)}
                  stroke="#38bdf8"
                  strokeWidth={11}
                />
                <line
                  x1={toSvgX(39)}
                  y1={toSvgY(135)}
                  x2={toSvgX(124)}
                  y2={toSvgY(135)}
                  stroke="#38bdf8"
                  strokeWidth={11}
                />
                {/* Twin Hourglass Guide Piers in River */}
                <circle cx={toSvgX(0)} cy={toSvgY(170.8)} r={3.2} fill="#e2e8f0" />
                <circle cx={toSvgX(0)} cy={toSvgY(99.2)} r={3.2} fill="#e2e8f0" />
                <g transform={`translate(${toSvgX(0)}, ${toSvgY(135)}) rotate(${-hanBridgeAngleDeg})`}>
                  <line
                    x1={-(toSvgX(38.4) - toSvgX(0))}
                    y1={0}
                    x2={toSvgX(38.4) - toSvgX(0)}
                    y2={0}
                    stroke="#22d3ee"
                    strokeWidth={11}
                  />
                  <circle r={7.5} fill="#0f172a" stroke="#38bdf8" strokeWidth={2.5} />
                </g>

                {/* Cầu Rồng (Z = 0, Grade-Separated Overpass X: -124 -> +124) */}
                <line
                  x1={toSvgX(-124)}
                  y1={toSvgY(0)}
                  x2={toSvgX(124)}
                  y2={toSvgY(0)}
                  stroke="#f59e0b"
                  strokeWidth={14}
                />
                <line
                  x1={toSvgX(-88)}
                  y1={toSvgY(0)}
                  x2={toSvgX(88)}
                  y2={toSvgY(0)}
                  stroke="#b91c1c"
                  strokeWidth={3.2}
                />

                {/* Cầu Trần Thị Lý (Z = -155, Grade-Separated Overpass X: -124 -> +124) */}
                <line
                  x1={toSvgX(-124)}
                  y1={toSvgY(-155)}
                  x2={toSvgX(124)}
                  y2={toSvgY(-155)}
                  stroke="#c084fc"
                  strokeWidth={12}
                />
                <polygon
                  points={`${toSvgX(-6)},${toSvgY(-155) - 10} ${toSvgX(8)},${toSvgY(-155) + 4} ${toSvgX(-14)},${toSvgY(-155) + 4}`}
                  fill="#a855f7"
                  stroke="#f3e8ff"
                  strokeWidth={1.2}
                />

                {/* 12 Blue-Core Helical Spiral Staircases (Thang Xoắn Đi Bộ at X = ±58m) */}
                {[
                  { z: 135, off: 10.6 },
                  { z: 0, off: 12.0 },
                  { z: -155, off: 10.6 },
                ].map((br) =>
                  [-58, 58].flatMap((sx) =>
                    [-br.off, br.off].map((dz) => (
                      <circle
                        key={`stair_${br.z}_${sx}_${dz}`}
                        cx={toSvgX(sx)}
                        cy={toSvgY(br.z + dz)}
                        r={3.2}
                        fill="#0284c7"
                        stroke="#bae6fd"
                        strokeWidth={1.1}
                      />
                    ))
                  )
                )}

                {/* Cầu Tình Yêu Pier (East Bank Z = 38) */}
                <line
                  x1={toSvgX(14)}
                  y1={toSvgY(38)}
                  x2={toSvgX(36)}
                  y2={toSvgY(38)}
                  stroke="#fb7185"
                  strokeWidth={6}
                />

                {/* Water & Beach Geographic Titles */}
                <text
                  x={toSvgX(0)}
                  y={toSvgY(-65)}
                  fill="#7dd3fc"
                  fontSize="12"
                  fontWeight="700"
                  textAnchor="middle"
                  letterSpacing="2"
                  opacity={0.85}
                >
                  SÔNG HÀN
                </text>
                <text
                  x={toSvgX(302)}
                  y={toSvgY(62)}
                  fill="#451a03"
                  fontSize="11"
                  fontWeight="800"
                  textAnchor="middle"
                  transform={`rotate(-90, ${toSvgX(302)}, ${toSvgY(62)})`}
                >
                  BÃI BIỂN MỸ KHÊ
                </text>

                {/* Parked Scooter Pin (when player is walking) */}
                {!isRiding && (
                  <g
                    transform={`translate(${toSvgX(scooterX)}, ${toSvgY(scooterZ)})`}
                    className="pointer-events-none"
                  >
                    <circle r={8} fill="#0f172a" stroke="#ef4444" strokeWidth={2} />
                    <circle r={3.2} fill="#ef4444" />
                  </g>
                )}

                {/* Interactive Landmark Pins */}
                {landmarks.map((lm) => {
                  const isSel = selectedLandmark?.id === lm.id;
                  const cx = toSvgX(lm.x);
                  const cy = toSvgY(lm.z);
                  return (
                    <g
                      key={lm.id}
                      transform={`translate(${cx}, ${cy})`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(lm.id);
                      }}
                      className="cursor-pointer"
                    >
                      <circle
                        r={isSel ? 10 : 7}
                        fill={isSel ? '#f59e0b' : '#1e293b'}
                        stroke={isSel ? '#ffffff' : '#fbbf24'}
                        strokeWidth={2}
                      />
                      <circle r={2.8} fill={isSel ? '#0f172a' : '#fbbf24'} />
                    </g>
                  );
                })}

                {/* Live Player Position & Heading Arrow */}
                <g
                  transform={`translate(${toSvgX(playerX)}, ${toSvgY(playerZ)}) rotate(${playerDeg})`}
                  className="pointer-events-none"
                >
                  <circle r={11} fill="rgba(6, 182, 212, 0.22)" />
                  <polygon
                    points="0,-10 7,8 0,4 -7,8"
                    fill="#22d3ee"
                    stroke="#0f172a"
                    strokeWidth={1.8}
                  />
                </g>
              </svg>
            </div>

            {/* Clean Legend Line */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 text-xs text-slate-400">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-cyan-300 font-medium tabular-nums">
                  <Navigation className="w-3.5 h-3.5" />
                  Vị trí của bạn ({playerX.toFixed(0)}, {playerZ.toFixed(0)})
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 text-rose-300">
                  <Bike className="w-3.5 h-3.5" />
                  {isRiding ? 'Đang lái xe máy 43-C1' : 'Xe máy đang đỗ trên bản đồ'}
                </span>
              </div>
              <span className="text-slate-500">Nhấp điểm bất kỳ để đi ngay tới đó</span>
            </div>
          </div>

          {/* Right: Landmark Directory & 1-Click Fast Travel */}
          <div className="lg:col-span-4 flex flex-col min-h-0 bg-slate-900/60">
            {/* Interactive Filter Tabs */}
            <div className="p-3 border-b border-slate-800">
              <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800 overflow-x-auto">
                {(
                  [
                    { key: 'all', label: 'Tất Cả' },
                    { key: 'bridge', label: 'Ba Cầu' },
                    { key: 'market', label: 'Phố & Chợ' },
                    { key: 'beach', label: 'Biển' },
                  ] as { key: CategoryFilter; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setFilter(tab.key)}
                    className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      filter === tab.key
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Scrollable Landmark List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-[180px]">
              {filteredLandmarks.map((lm) => {
                const isSelected = selectedLandmark?.id === lm.id;
                const dist = Math.round(Math.hypot(playerX - lm.x, playerZ - lm.z));
                return (
                  <div
                    key={lm.id}
                    onClick={() => setSelectedId(lm.id)}
                    className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-slate-800/95 border-amber-500/80'
                        : 'bg-slate-950/70 border-slate-800/90 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white leading-snug">{lm.name}</h3>
                      <span className="text-xs font-mono text-slate-400 tabular-nums shrink-0">
                        {dist}m
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{lm.subtitle}</p>

                    {isSelected && (
                      <div className="mt-2.5 pt-2.5 border-t border-slate-700/70">
                        <p className="text-xs text-slate-300 leading-relaxed mb-2.5">
                          {lm.description}
                        </p>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onFastTravel(lm.x, lm.z, lm.name);
                            onClose();
                          }}
                          className="w-full py-2 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>Dịch Chuyển Tới Đây</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
