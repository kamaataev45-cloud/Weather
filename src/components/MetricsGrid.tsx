import React from 'react';
import {
  Droplets,
  Gauge,
  Navigation2,
  Sunrise,
  Sunset,
  Umbrella,
  Wind,
} from 'lucide-react';
import type { WeatherCurrent, WeatherDailyItem } from '../types/weather';
import {
  formatDecimal,
  formatPressureLabel,
  formatTimeFromIso,
  getPressureRatio,
  getWindDirectionFull,
  getWindDirectionLabel,
} from '../utils/weatherFormat';

interface MetricsGridProps {
  current: WeatherCurrent;
  today?: WeatherDailyItem;
  nextHourPrecipProb: number;
}

export const MetricsGrid: React.FC<MetricsGridProps> = ({
  current,
  today,
  nextHourPrecipProb,
}) => {
  const pressureRatio = getPressureRatio(current.pressureMmHg);
  const windDirShort = getWindDirectionLabel(current.windDirection);
  const windDirFull = getWindDirectionFull(current.windDirection);
  // Rotate arrow so it points where the wind blows (meteorological direction + 180 deg)
  const arrowAngle = (current.windDirection + 180) % 360;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        {/* Давление */}
        <article className="ios-card rounded-[22px] p-4 flex flex-col justify-between min-h-[142px]">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-white/55">
            <Gauge size={14} strokeWidth={1.8} aria-hidden="true" />
            <span>Давление</span>
          </div>

          <div className="mt-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[28px] leading-none font-semibold font-num text-white tracking-tight">
                {current.pressureMmHg}
              </span>
              <span className="text-[12px] text-white/50">мм рт. ст.</span>
            </div>

            <div className="mt-3 relative h-[4px] rounded-full bg-white/[0.1]">
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[10px] h-[10px] rounded-full bg-white shadow"
                style={{ left: `${pressureRatio * 100}%` }}
                aria-hidden="true"
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-white/45 mt-1.5">
              <span>{formatPressureLabel(current.pressureMmHg)}</span>
              <span className="font-mono-num">{Math.round(current.pressureHpa)} гПа</span>
            </div>
          </div>
        </article>

        {/* Ветер */}
        <article className="ios-card rounded-[22px] p-4 flex flex-col justify-between min-h-[142px]">
          <div className="flex items-center justify-between text-[12px] font-medium text-white/55">
            <span className="flex items-center gap-1.5">
              <Wind size={14} strokeWidth={1.8} aria-hidden="true" />
              <span>Ветер</span>
            </span>
            <span className="font-mono-num text-[11px] text-sky-300 flex items-center gap-1">
              <Navigation2
                size={11}
                strokeWidth={2}
                className="inline-block fill-sky-300/80"
                style={{ transform: `rotate(${arrowAngle}deg)` }}
                aria-hidden="true"
              />
              {windDirShort}
            </span>
          </div>

          <div className="mt-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[28px] leading-none font-semibold font-num text-white tracking-tight">
                {formatDecimal(current.windSpeed)}
              </span>
              <span className="text-[12px] text-white/50">м/с</span>
            </div>

            <p className="text-[11px] text-white/45 mt-2.5 leading-snug">
              {windDirFull}
              <br />
              Порывы до{' '}
              <span className="text-white/75 font-num">
                {formatDecimal(current.windGusts)} м/с
              </span>
            </p>
          </div>
        </article>

        {/* Влажность */}
        <article className="ios-card rounded-[22px] p-4 flex flex-col justify-between min-h-[126px]">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-white/55">
            <Droplets size={14} strokeWidth={1.8} aria-hidden="true" />
            <span>Влажность</span>
          </div>

          <div className="mt-2">
            <div className="flex items-baseline gap-1">
              <span className="text-[28px] leading-none font-semibold font-num text-white tracking-tight">
                {Math.round(current.humidity)}
              </span>
              <span className="text-[14px] text-white/50">%</span>
            </div>
            <p className="text-[11px] text-white/45 mt-2">
              Облачность {Math.round(current.cloudCover)}%
            </p>
          </div>
        </article>

        {/* Осадки */}
        <article className="ios-card rounded-[22px] p-4 flex flex-col justify-between min-h-[126px]">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-white/55">
            <Umbrella size={14} strokeWidth={1.8} aria-hidden="true" />
            <span>Осадки</span>
          </div>

          <div className="mt-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[28px] leading-none font-semibold font-num text-white tracking-tight">
                {formatDecimal(current.precipitation)}
              </span>
              <span className="text-[12px] text-white/50">мм/ч</span>
            </div>
            <p className="text-[11px] text-white/45 mt-2">
              Вероятность{' '}
              <span className="text-sky-300/90 font-num">
                {Math.round(nextHourPrecipProb)}%
              </span>
            </p>
          </div>
        </article>
      </div>

      {/* Восход / Закат */}
      {today && today.sunrise && today.sunset && (
        <article className="ios-card rounded-[22px] px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Sunrise size={18} strokeWidth={1.7} className="text-amber-300/90" aria-hidden="true" />
            <div>
              <div className="text-[11px] text-white/45 leading-none">Восход</div>
              <div className="text-[15px] font-semibold font-mono-num text-white mt-1 leading-none">
                {formatTimeFromIso(today.sunrise)}
              </div>
            </div>
          </div>

          <div className="h-7 w-px bg-white/[0.08]" aria-hidden="true" />

          <div className="flex items-center gap-2.5">
            <div className="text-right">
              <div className="text-[11px] text-white/45 leading-none">Закат</div>
              <div className="text-[15px] font-semibold font-mono-num text-white mt-1 leading-none">
                {formatTimeFromIso(today.sunset)}
              </div>
            </div>
            <Sunset size={18} strokeWidth={1.7} className="text-orange-300/85" aria-hidden="true" />
          </div>
        </article>
      )}
    </div>
  );
};
