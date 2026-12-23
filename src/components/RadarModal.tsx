import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Crosshair,
  Pause,
  Play,
  RefreshCw,
  X,
} from 'lucide-react';
import type { RadarData, WeatherCurrent } from '../types/weather';
import {
  formatRadarFrameTime,
  getPrecipitationStatus,
  MAKHACHKALA_COORDS,
} from '../utils/weatherFormat';

interface RadarModalProps {
  isOpen: boolean;
  onClose: () => void;
  radar: RadarData | null;
  current: WeatherCurrent;
  nextHourPrecipProb: number;
  onRefreshRadar: () => Promise<void>;
  isRefreshing: boolean;
}

const OSM_TILES_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const DEFAULT_ZOOM = 9;

export const RadarModal: React.FC<RadarModalProps> = ({
  isOpen,
  onClose,
  radar,
  current,
  nextHourPrecipProb,
  onRefreshRadar,
  isRefreshing,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<L.TileLayer[]>([]);

  const frames = useMemo(() => radar?.past ?? [], [radar]);
  const [frameIndex, setFrameIndex] = useState<number>(Math.max(0, frames.length - 1));
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const status = getPrecipitationStatus(current, nextHourPrecipProb);

  // Jump to latest frame whenever radar data updates or modal opens
  useEffect(() => {
    if (isOpen && frames.length > 0) {
      setFrameIndex(frames.length - 1);
      setIsPlaying(false);
    }
  }, [isOpen, frames.length]);

  // Lock body scroll while fullscreen radar is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Escape key closes modal
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // Initialize Leaflet map when modal opens
  useEffect(() => {
    if (!isOpen || !containerRef.current) return;

    const map = L.map(containerRef.current, {
      center: [MAKHACHKALA_COORDS.lat, MAKHACHKALA_COORDS.lon],
      zoom: DEFAULT_ZOOM,
      minZoom: 5,
      maxZoom: 13,
      zoomControl: false,
      attributionControl: true,
    });

    L.control.zoom({ position: 'topright' }).addTo(map);

    const radarPane = map.createPane('radarPane');
    radarPane.style.zIndex = '250';
    radarPane.style.pointerEvents = 'none';

    L.tileLayer(OSM_TILES_URL, {
      maxZoom: 19,
      className: 'osm-dark-tiles',
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const pinIcon = L.divIcon({
      className: '',
      html: `<div class="radar-pin-wrap"><div class="radar-pin-ring"></div><div class="radar-pin-dot"></div></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    });

    L.marker([MAKHACHKALA_COORDS.lat, MAKHACHKALA_COORDS.lon], {
      icon: pinIcon,
      zIndexOffset: 500,
    })
      .bindTooltip('Махачкала', {
        direction: 'top',
        offset: [0, -10],
        opacity: 0.92,
      })
      .addTo(map);

    mapRef.current = map;

    // Crucial: ensure Leaflet recalculates container dimensions after modal mount/animation
    const rafId = window.requestAnimationFrame(() => {
      map.invalidateSize();
    });
    const t1 = window.setTimeout(() => map.invalidateSize(), 120);
    const t2 = window.setTimeout(() => map.invalidateSize(), 340);

    const onResize = () => map.invalidateSize();
    window.addEventListener('resize', onResize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', onResize);
      layersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, [isOpen]);

  // Preload all radar.past frames as stacked tile layers for smooth flicker-free playback
  useEffect(() => {
    const map = mapRef.current;
    if (!isOpen || !map) return;

    layersRef.current.forEach((layer) => map.removeLayer(layer));
    layersRef.current = [];

    if (!radar || frames.length === 0) return;

    const layers = frames.map((frame, idx) => {
      const url = `${radar.host}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`;
      return L.tileLayer(url, {
        pane: 'radarPane',
        opacity: idx === frameIndex ? 0.72 : 0,
        maxNativeZoom: 7,
        maxZoom: 13,
        zIndex: 20 + idx,
      }).addTo(map);
    });

    layersRef.current = layers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, radar, frames]);

  // Toggle visible opacity when current frame changes
  useEffect(() => {
    if (!layersRef.current.length) return;
    layersRef.current.forEach((layer, idx) => {
      layer.setOpacity(idx === frameIndex ? 0.72 : 0);
    });
  }, [frameIndex]);

  // Animation loop when playing
  useEffect(() => {
    if (!isOpen || !isPlaying || frames.length <= 1) return;

    const interval = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % frames.length);
    }, 680);

    return () => window.clearInterval(interval);
  }, [isOpen, isPlaying, frames.length]);

  const handleCenterMakhachkala = () => {
    mapRef.current?.flyTo(
      [MAKHACHKALA_COORDS.lat, MAKHACHKALA_COORDS.lon],
      DEFAULT_ZOOM,
      { duration: 0.65 },
    );
  };

  if (!isOpen) return null;

  const activeFrame = frames[frameIndex];
  const frameTime = activeFrame ? formatRadarFrameTime(activeFrame.time) : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#07080b] flex flex-col animate-modal-in"
      role="dialog"
      aria-modal="true"
      aria-label="Интерактивный радар осадков Махачкалы"
    >
      {/* Top Bar respecting iPhone notch safe-area */}
      <header
        className="shrink-0 z-30 flex items-center justify-between gap-3 px-4 pb-3 border-b border-white/[0.08] bg-[#07080b]/85 backdrop-blur-xl"
        style={{ paddingTop: 'max(14px, env(safe-area-inset-top, 0px))' }}
      >
        <div className="min-w-0">
          <h2 className="text-[16px] font-semibold text-white leading-tight truncate">
            Радар осадков
          </h2>
          <p className="text-[12px] text-white/50 truncate mt-0.5">
            Махачкала · Дагестан
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onRefreshRadar}
            disabled={isRefreshing}
            aria-label="Обновить снимки радара"
            className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-white/80 hover:text-white active:bg-white/[0.1] transition-colors disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              strokeWidth={1.9}
              className={isRefreshing ? 'animate-spin' : ''}
            />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть карту"
            className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center bg-white/[0.08] text-white hover:bg-white/[0.14] active:scale-95 transition-all"
          >
            <X size={20} strokeWidth={2} />
          </button>
        </div>
      </header>

      {/* Interactive Map Viewport */}
      <div className="relative flex-1 min-h-0">
        <div ref={containerRef} className="w-full h-full" />

        {/* Center Makhachkala Floating Button */}
        <button
          type="button"
          onClick={handleCenterMakhachkala}
          className="absolute left-3.5 bottom-4 z-[450] min-h-[44px] px-3.5 rounded-full bg-[#101218]/88 backdrop-blur-xl border border-white/[0.12] text-white text-[13px] font-medium flex items-center gap-2 shadow-lg active:scale-95 transition-transform"
        >
          <Crosshair size={16} strokeWidth={2} className="text-sky-300" aria-hidden="true" />
          <span className="whitespace-nowrap">Центр: Махачкала</span>
        </button>

        {/* Subtle warning if radar tiles haven't loaded */}
        {frames.length === 0 && (
          <div className="absolute inset-x-4 top-4 z-[450] rounded-2xl bg-[#101218]/90 backdrop-blur-xl border border-white/[0.1] px-4 py-3 text-[13px] text-white/80">
            Снимки радара RainViewer временно недоступны. Нажмите кнопку обновления, чтобы повторить запрос.
          </div>
        )}
      </div>

      {/* Bottom Controls & Status Sheet respecting Home Indicator safe-area */}
      <footer
        className="shrink-0 z-30 border-t border-white/[0.08] bg-[#0c0e13]/95 backdrop-blur-2xl px-4 pt-3.5 space-y-3"
        style={{ paddingBottom: 'max(18px, env(safe-area-inset-bottom, 0px))' }}
      >
        {/* Status summary */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[14px] font-semibold text-white leading-snug">
              {status.headline}
            </div>
            <div className="text-[12px] text-white/55 mt-0.5 leading-snug">
              {status.subline}
            </div>
          </div>

          {frameTime && (
            <div className="text-right shrink-0">
              <div className="text-[14px] font-semibold font-mono-num text-sky-300 leading-none">
                {frameTime.clock}
              </div>
              <div className="text-[11px] text-white/45 font-num mt-1 leading-none">
                {frameTime.relative}
              </div>
            </div>
          )}
        </div>

        {/* Play/Pause + Scrubber Timeline */}
        {frames.length > 0 && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsPlaying((prev) => !prev)}
              aria-label={isPlaying ? 'Пауза анимации' : 'Воспроизвести анимацию'}
              className="min-w-[44px] min-h-[44px] rounded-full bg-white text-[#07080b] flex items-center justify-center shrink-0 active:scale-95 transition-transform shadow-sm"
            >
              {isPlaying ? (
                <Pause size={18} strokeWidth={2.2} fill="currentColor" />
              ) : (
                <Play size={18} strokeWidth={2.2} fill="currentColor" className="translate-x-[1px]" />
              )}
            </button>

            <div className="flex-1 min-w-0">
              <input
                type="range"
                min={0}
                max={Math.max(0, frames.length - 1)}
                step={1}
                value={frameIndex}
                onChange={(e) => {
                  setIsPlaying(false);
                  setFrameIndex(Number(e.target.value));
                }}
                aria-label="Время снимка радара"
                className="radar-slider"
              />
              <div className="flex items-center justify-between text-[10px] font-mono-num text-white/40 -mt-1">
                <span>
                  {frames[0] ? formatRadarFrameTime(frames[0].time).clock : ''}
                </span>
                <span>Кадр {frameIndex + 1} / {frames.length}</span>
                <span>
                  {frames[frames.length - 1]
                    ? formatRadarFrameTime(frames[frames.length - 1].time).clock
                    : ''}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Intensity Color Legend */}
        <div className="pt-1 border-t border-white/[0.06] flex items-center justify-between gap-3">
          <div
            className="flex-1 h-[5px] rounded-full"
            style={{
              background:
                'linear-gradient(90deg, #56c3ff 0%, #1c8cff 38%, #ffd54f 72%, #ef4444 100%)',
            }}
          />
          <div className="flex items-center gap-2.5 text-[11px] text-white/55 shrink-0">
            <span>Слабый</span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span>Умеренный</span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span>Сильный</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
