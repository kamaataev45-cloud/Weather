import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { ChevronRight, Radar } from 'lucide-react';
import type { RadarData, WeatherCurrent } from '../types/weather';
import {
  formatRadarFrameTime,
  getPrecipitationStatus,
  MAKHACHKALA_COORDS,
} from '../utils/weatherFormat';

interface RadarPreviewCardProps {
  radar: RadarData | null;
  current: WeatherCurrent;
  nextHourPrecipProb: number;
  onOpen: () => void;
}

const OSM_TILES_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

export const RadarPreviewCard: React.FC<RadarPreviewCardProps> = ({
  radar,
  current,
  nextHourPrecipProb,
  onOpen,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const radarLayerRef = useRef<L.TileLayer | null>(null);

  const latestFrame =
    radar && radar.past.length > 0 ? radar.past[radar.past.length - 1] : null;
  const status = getPrecipitationStatus(current, nextHourPrecipProb);

  // Initialize compact preview Leaflet map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [MAKHACHKALA_COORDS.lat, MAKHACHKALA_COORDS.lon],
      zoom: 8,
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      boxZoom: false,
      keyboard: false,
      touchZoom: false,
    });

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
      interactive: false,
    }).addTo(map);

    mapRef.current = map;

    const t = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(t);
      map.remove();
      mapRef.current = null;
      radarLayerRef.current = null;
    };
  }, []);

  // Update radar tile layer when RainViewer data arrives
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (radarLayerRef.current) {
      map.removeLayer(radarLayerRef.current);
      radarLayerRef.current = null;
    }

    if (radar && latestFrame) {
      const tileUrl = `${radar.host}${latestFrame.path}/256/{z}/{x}/{y}/2/1_1.png`;
      const layer = L.tileLayer(tileUrl, {
        pane: 'radarPane',
        opacity: 0.72,
        maxNativeZoom: 7,
        maxZoom: 14,
      }).addTo(map);
      radarLayerRef.current = layer;
    }
  }, [radar, latestFrame]);

  const frameMeta = latestFrame ? formatRadarFrameTime(latestFrame.time) : null;

  return (
    <section aria-label="Карта осадков Махачкалы">
      <button
        type="button"
        onClick={onOpen}
        className="w-full text-left ios-card-interactive rounded-[22px] overflow-hidden block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
      >
        <div className="flex items-center justify-between px-4 pt-3.5 pb-2.5">
          <div className="flex items-center gap-1.5 text-[13px] font-medium text-white/65">
            <Radar size={14} strokeWidth={1.8} className="text-sky-300" aria-hidden="true" />
            <span>Карта осадков</span>
          </div>
          <span className="flex items-center gap-0.5 text-[12px] text-white/50">
            {frameMeta ? (
              <span className="font-mono-num mr-1">{frameMeta.clock}</span>
            ) : null}
            <span>Открыть</span>
            <ChevronRight size={14} strokeWidth={2} aria-hidden="true" />
          </span>
        </div>

        <div className="relative h-[168px] w-full overflow-hidden border-t border-white/[0.06]">
          <div
            ref={mapContainerRef}
            className="w-full h-full pointer-events-none"
            aria-hidden="true"
          />

          {/* Bottom measured gradient scrim for crisp legibility */}
          <div
            className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#07080b]/92 via-[#07080b]/55 to-transparent pointer-events-none"
            aria-hidden="true"
          />

          <div className="absolute inset-x-0 bottom-0 px-4 pb-3 flex items-end justify-between gap-3 pointer-events-none z-[400]">
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-white leading-tight truncate">
                {status.headline}
              </div>
              <div className="text-[12px] text-white/65 mt-0.5 truncate">
                {status.subline}
              </div>
            </div>
            <span className="text-[11px] font-mono-num text-white/45 shrink-0">
              RainViewer
            </span>
          </div>
        </div>
      </button>
    </section>
  );
};
