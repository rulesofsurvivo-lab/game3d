/**
 * CharacterModal: UI interface to select built-in rigged 3D Humanoid GLB presets
 * or upload custom 3D avatars (.GLB / .GLTF) with automatic bone & height normalization.
 */
import React, { useState } from 'react';
import { User, Upload, CheckCircle, AlertCircle, Film, X, Check } from 'lucide-react';
import { Player, CHARACTER_PRESETS } from '../player/Player';

interface CharacterModalProps {
  player: Player;
  isOpen: boolean;
  onClose: () => void;
  onModelChanged: () => void;
}

export const CharacterModal: React.FC<CharacterModalProps> = ({
  player,
  isOpen,
  onClose,
  onModelChanged,
}) => {
  const [glbUrl, setGlbUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingPresetId, setLoadingPresetId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const activeModelType = player.getActiveModelType();
  const activeModelName = player.getActiveModelName();
  const activePresetId = player.getActivePresetId();
  const availableAnimations = player.getAvailableAnimations();

  const handleSelectPreset = async (presetId: string) => {
    if (isLoading) return;
    setIsLoading(true);
    setLoadingPresetId(presetId);
    setStatusMessage(null);

    const result = await player.loadPreset(presetId);
    setIsLoading(false);
    setLoadingPresetId(null);

    if (result.success) {
      setStatusMessage({
        type: 'success',
        text: `Đã chuyển sang nhân vật "${player.getActiveModelName()}" (${result.animationCount} chuyển động xương).`,
      });
      onModelChanged();
    } else {
      setStatusMessage({
        type: 'error',
        text: `Không thể nạp mẫu GLB: ${result.error}`,
      });
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setStatusMessage(null);

    const objectUrl = URL.createObjectURL(file);
    const result = await player.loadGLB(objectUrl, file.name);

    setIsLoading(false);
    if (result.success) {
      setStatusMessage({
        type: 'success',
        text: `Đã nạp thành công ${file.name} (${result.animationCount} clip xương: ${result.animationNames.join(', ') || 'Tự động'}).`,
      });
      onModelChanged();
    } else {
      setStatusMessage({
        type: 'error',
        text: `Không thể tải tệp: ${result.error}`,
      });
    }
  };

  const handleUrlLoad = async () => {
    if (!glbUrl.trim()) return;

    setIsLoading(true);
    setStatusMessage(null);

    const result = await player.loadGLB(glbUrl.trim(), 'Mô hình GLB từ URL');
    setIsLoading(false);

    if (result.success) {
      setStatusMessage({
        type: 'success',
        text: `Đã tải mô hình GLB thành công (${result.animationCount} chuyển động xương).`,
      });
      onModelChanged();
    } else {
      setStatusMessage({
        type: 'error',
        text: `Lỗi nạp URL: ${result.error}`,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 pointer-events-auto">
      <div className="max-w-xl w-full max-h-[90vh] overflow-y-auto bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-5 md:p-6 text-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Chọn Nhân Vật 3D Có Xương (GLB / SkinnedMesh)</h3>
              <p className="text-xs text-slate-400">
                Hỗ trợ đầy đủ đi bộ, chạy nước rút, nhảy và ngồi lái xe máy
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active Character Summary (clean unboxed metadata with typographic separator) */}
        <div className="mt-4 pb-3 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-semibold text-white">{activeModelName}</div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
              <span>{activeModelType === 'glb' ? 'Định dạng GLB chuẩn' : 'Khung xương SkinnedMesh 13 khớp'}</span>
              <span aria-hidden="true">·</span>
              <Film className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="text-emerald-400 font-mono text-[11px] tabular-nums">
                {availableAnimations.slice(0, 5).join(', ')}
              </span>
            </div>
          </div>
        </div>

        {/* Built-in 3D GLB Character Presets */}
        <div className="mt-4">
          <div className="text-xs font-semibold text-slate-300 mb-2.5">
            01. Chọn nhanh mẫu nhân vật 3D tích hợp sẵn
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {CHARACTER_PRESETS.map((preset) => {
              const isSelected = activePresetId === preset.id;
              const isPresetLoading = loadingPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  onClick={() => handleSelectPreset(preset.id)}
                  disabled={isLoading}
                  className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500/12 border-amber-400/70 text-white'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold leading-snug">{preset.name}</span>
                    {isPresetLoading ? (
                      <span className="text-[11px] font-mono text-amber-400 shrink-0">Đang tải...</span>
                    ) : isSelected ? (
                      <Check className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : null}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{preset.subtitle}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom GLB File Upload & URL */}
        <div className="mt-5 pt-4 border-t border-slate-800 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              02. Tải lên tệp nhân vật .GLB riêng của bạn (Ready Player Me, Mixamo, Blender)
            </label>
            <label className="flex flex-col items-center justify-center w-full h-20 border border-dashed border-slate-700 hover:border-amber-400/80 rounded-xl cursor-pointer bg-slate-950/50 hover:bg-slate-950/80 transition-colors group">
              <div className="flex items-center gap-2.5 px-3">
                <Upload className="w-5 h-5 text-slate-400 group-hover:text-amber-400 transition-colors shrink-0" />
                <div>
                  <p className="text-xs text-slate-300">
                    <span className="font-semibold text-amber-400">Nhấn chọn tệp .GLB / .GLTF</span> từ thiết bị
                  </p>
                  <p className="text-[11px] text-slate-400">Tự động chuẩn hóa chiều cao 1.78m và khớp xương lái xe</p>
                </div>
              </div>
              <input
                type="file"
                accept=".glb,.gltf"
                onChange={handleFileUpload}
                disabled={isLoading}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              03. Hoặc dán đường dẫn URL mô hình .GLB trực tiếp
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="https://example.com/character.glb"
                value={glbUrl}
                onChange={(e) => setGlbUrl(e.target.value)}
                disabled={isLoading}
                className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-400"
              />
              <button
                onClick={handleUrlLoad}
                disabled={isLoading || !glbUrl.trim()}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-semibold text-xs rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isLoading ? 'Đang nạp...' : 'Nạp mô hình'}
              </button>
            </div>
          </div>
        </div>

        {/* Status Toast */}
        {statusMessage && (
          <div
            className={`mt-4 p-3 rounded-lg text-xs flex items-start gap-2 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300'
                : 'bg-rose-950/60 border border-rose-500/40 text-rose-300'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            )}
            <p className="leading-relaxed">{statusMessage.text}</p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-5 pt-3.5 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Hoàn tất
          </button>
        </div>
      </div>
    </div>
  );
};
