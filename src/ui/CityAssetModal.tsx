/**
 * CityAssetModal: Urban 3D Asset Inspector & Manifest Viewer
 * Displays transparently all active 3D models, recommended specs for pending GLB assets,
 * and allows uploading custom GLB replacements for any building or street prop.
 */
import React, { useState } from 'react';
import { Building2, Upload, CheckCircle, AlertTriangle, X, Info, Layers, Tag } from 'lucide-react';
import { AssetManager } from '../world/assets/AssetManager';
import { AssetSlot } from '../world/assets/AssetManifest';

interface CityAssetModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CityAssetModal: React.FC<CityAssetModalProps> = ({ isOpen, onClose }) => {
  const assetManager = AssetManager.getInstance();
  const [manifest, setManifest] = useState<ReadonlyArray<AssetSlot>>(assetManager.getManifest());
  const [filter, setFilter] = useState<string>('all');
  const [uploadStatus, setUploadStatus] = useState<{ id: string; msg: string; success: boolean } | null>(null);

  if (!isOpen) return null;

  const handleFileUpload = async (slotId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    const result = await assetManager.loadSlotGLB(slotId, objectUrl);

    if (result.success) {
      setUploadStatus({
        id: slotId,
        msg: `Đã nạp thành công mô hình GLB: ${file.name}`,
        success: true,
      });
      setManifest([...assetManager.getManifest()]);
    } else {
      setUploadStatus({
        id: slotId,
        msg: `Lỗi nạp tệp: ${result.error}`,
        success: false,
      });
    }
  };

  const filteredSlots = manifest.filter((slot) => {
    if (filter === 'all') return true;
    return slot.category === filter;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-black/80 pointer-events-auto">
      <div className="max-w-3xl w-full max-h-[85vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between p-4 md:p-5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Danh Mục & Quản Lý Tài Nguyên Đô Thị 3D</h3>
              <p className="text-xs text-slate-400">Thành phố Đà Nẵng · Minh bạch tài nguyên GLB & Thông số PBR</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Bar & Summary Banner */}
        <div className="p-4 bg-slate-950/60 border-b border-slate-800/80 shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Category Filter Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0 text-xs">
            {[
              { id: 'all', label: 'Tất Cả' },
              { id: 'landmark', label: 'Địa Danh' },
              { id: 'building', label: 'Công Trình' },
              { id: 'street_prop', label: 'Đạo Cụ Phố' },
              { id: 'foliage', label: 'Cây Xanh' },
              { id: 'vehicle', label: 'Phương Tiện' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  filter === tab.id
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'bg-slate-850 hover:bg-slate-800 text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
            <CheckCircle className="w-4 h-4" />
            <span>12/12 Hoạt Động (PBR Thủ Tục Hoàn Hảo · Sẵn Sàng Nhận GLB)</span>
          </div>
        </div>

        {/* Slot List Scroll Container */}
        <div className="flex-1 overflow-y-auto p-4 md:p-5 space-y-3.5 divide-y divide-slate-800/50">
          {filteredSlots.map((slot) => (
            <div key={slot.id} className="pt-3.5 first:pt-0">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-white">{slot.name}</span>
                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-slate-800 text-amber-300">
                      {slot.category}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/40 text-emerald-400">
                      {slot.status === 'glb_loaded' ? 'GLB Đã Nạp' : 'PBR Procedural Active'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">{slot.currentRepresentation}</p>
                </div>

                {/* Upload GLB replacement button */}
                <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-amber-400 hover:text-amber-300 cursor-pointer shrink-0 transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Thay Thế .GLB</span>
                  <input
                    type="file"
                    accept=".glb,.gltf"
                    onChange={(e) => handleFileUpload(slot.id, e)}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Technical Specifications Guide */}
              <div className="mt-2.5 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 text-[11px] grid grid-cols-1 md:grid-cols-3 gap-2 text-slate-400">
                <div className="flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>Kích thước: </span>
                  <span className="font-mono text-slate-200">{slot.recommendedSpec.dimensions}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>Mục tiêu lưới: </span>
                  <span className="font-mono text-slate-200">{slot.recommendedSpec.targetTriangles}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Maps: </span>
                  <span className="truncate text-slate-200">{slot.recommendedSpec.textureMaps.join(', ')}</span>
                </div>
              </div>

              {/* Toast for this slot */}
              {uploadStatus && uploadStatus.id === slot.id && (
                <div
                  className={`mt-2 p-2 rounded-lg text-xs flex items-center gap-2 ${
                    uploadStatus.success
                      ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/40'
                      : 'bg-rose-950/70 text-rose-300 border border-rose-500/40'
                  }`}
                >
                  {uploadStatus.success ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                  <span>{uploadStatus.msg}</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/60 shrink-0 flex items-center justify-between text-xs text-slate-400">
          <span>Hệ thống tự động điều chỉnh tỷ lệ và đổ bóng khi nhận file GLB mới.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
