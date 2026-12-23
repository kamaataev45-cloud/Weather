import React from 'react';
import type { WeatherDailyItem } from '../types/weather';
import { formatTemperature } from '../utils/weatherFormat';
import { WeatherIcon } from './WeatherIcon';

interface DailyForecastCardProps {
  daily: WeatherDailyItem[];
  currentTemp?: number;
}

export const DailyForecastCard: React.FC<DailyForecastCardProps> = ({
  daily,
  currentTemp,
}) => {
  if (!daily.length) return null;

  const weekMin = Math.min(...daily.map((d) => d.tempMin));
  const weekMax = Math.max(...daily.map((d) => d.tempMax));
  const span = Math.max(1, weekMax - weekMin);

  return (
    <section className="ios-card rounded-[22px] p-4" aria-label="Прогноз на 7 дней">
      <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
        <h2 className="text-[13px] font-medium text-white/60 tracking-[0.01em]">
          Прогноз на 7 дней
        </h2>
        <span className="text-[12px] text-white/40">Мин · Макс</span>
      </div>

      <div className="divide-y divide-white/[0.06]">
        {daily.map((day) => {
          const leftPct = ((day.tempMin - weekMin) / span) * 100;
          const widthPct = Math.max(8, ((day.tempMax - day.tempMin) / span) * 100);
          const currentPct =
            day.isToday && currentTemp !== undefined
              ? Math.max(0, Math.min(100, ((currentTemp - weekMin) / span) * 100))
              : null;

          return (
            <div
              key={day.date}
              className="flex items-center gap-3 py-3 min-h-[48px]"
            >
              <div className="w-[74px] shrink-0">
                <div
                  className={`text-[14px] leading-tight ${
                    day.isToday ? 'font-semibold text-white' : 'font-medium text-white/90'
                  }`}
                >
                  {day.dayShort}
                </div>
                <div className="text-[11px] text-white/40 font-num mt-0.5">
                  {day.dateLabel}
                </div>
              </div>

              <div className="w-[46px] shrink-0 flex flex-col items-center justify-center">
                <WeatherIcon code={day.weatherCode} isDay={true} size={20} />
                {day.precipitationProbabilityMax >= 20 && (
                  <span className="text-[10px] font-num text-sky-400 leading-none mt-1">
                    {Math.round(day.precipitationProbabilityMax)}%
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 flex-1 min-w-0">
                <span className="w-[30px] text-right text-[14px] font-num text-white/50 shrink-0">
                  {formatTemperature(day.tempMin)}
                </span>

                <div className="relative flex-1 h-[5px] rounded-full bg-white/[0.08] overflow-visible">
                  <div
                    className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-sky-400/80 via-slate-200/85 to-amber-300/90"
                    style={{
                      left: `${leftPct}%`,
                      width: `${Math.min(100 - leftPct, widthPct)}%`,
                    }}
                  />
                  {currentPct !== null && (
                    <span
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[9px] h-[9px] rounded-full bg-white border-2 border-[#0e1117]"
                      style={{ left: `${currentPct}%` }}
                      aria-hidden="true"
                    />
                  )}
                </div>

                <span className="w-[30px] text-left text-[14px] font-semibold font-num text-white shrink-0">
                  {formatTemperature(day.tempMax)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
