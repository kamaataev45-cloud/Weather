import React from 'react';
import { Wind } from 'lucide-react';
import type { AirQualityData } from '../types/weather';
import { formatDecimal } from '../utils/weatherFormat';

interface AirQualityCardProps {
  airQuality: AirQualityData | null;
}

export const AirQualityCard: React.FC<AirQualityCardProps> = ({ airQuality }) => {
  if (!airQuality) return null;

  // Map European AQI (0..120+) onto progress bar
  const positionPct = Math.max(4, Math.min(96, (airQuality.europeanAqi / 120) * 100));

  const accentTextClass =
    airQuality.level === 'good'
      ? 'text-emerald-300'
      : airQuality.level === 'moderate'
        ? 'text-amber-300'
        : 'text-rose-300';

  return (
    <section className="ios-card rounded-[22px] p-4" aria-label="Качество воздуха">
      <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
        <div className="flex items-center gap-1.5 text-[13px] font-medium text-white/60">
          <Wind size={14} strokeWidth={1.8} aria-hidden="true" />
          <span>Качество воздуха</span>
        </div>
        <span className="text-[12px] text-white/40">Индекс EAQI</span>
      </div>

      <div className="pt-3.5">
        <div className="flex items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <span className="text-[30px] leading-none font-semibold font-num text-white tracking-tight">
              {airQuality.europeanAqi}
            </span>
            <span className={`text-[15px] font-semibold ${accentTextClass}`}>
              {airQuality.label}
            </span>
          </div>
          <div className="flex items-center gap-3 text-[12px] text-white/55 font-mono-num">
            <span>
              PM2.5 <strong className="text-white/90 font-medium">{formatDecimal(airQuality.pm25)}</strong>
            </span>
            <span aria-hidden="true" className="text-white/20">·</span>
            <span>
              PM10 <strong className="text-white/90 font-medium">{formatDecimal(airQuality.pm10)}</strong>
            </span>
          </div>
        </div>

        {/* Continuous EEA gradient scale */}
        <div className="relative h-[6px] rounded-full mt-3.5 bg-gradient-to-r from-emerald-400/80 via-amber-300/80 to-rose-400/85">
          <span
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[12px] h-[12px] rounded-full bg-white border-2 border-[#0b0e14] shadow"
            style={{ left: `${positionPct}%` }}
            aria-hidden="true"
          />
        </div>

        <p className="text-[12px] text-white/50 mt-3 leading-relaxed">
          {airQuality.description}{' '}
          <span className="text-white/35">Ед.: мкг/м³.</span>
        </p>
      </div>
    </section>
  );
};
