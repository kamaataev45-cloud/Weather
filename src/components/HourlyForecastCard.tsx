import React from 'react';
import type { WeatherHourlyItem } from '../types/weather';
import { formatTemperature } from '../utils/weatherFormat';
import { WeatherIcon } from './WeatherIcon';

interface HourlyForecastCardProps {
  hourly: WeatherHourlyItem[];
}

export const HourlyForecastCard: React.FC<HourlyForecastCardProps> = ({ hourly }) => {
  if (!hourly.length) return null;

  return (
    <section className="ios-card rounded-[22px] p-4" aria-label="Почасовой прогноз на 24 часа">
      <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
        <h2 className="text-[13px] font-medium text-white/60 tracking-[0.01em]">
          Почасовой прогноз
        </h2>
        <span className="text-[12px] text-white/40">24 часа</span>
      </div>

      <div className="flex gap-1 overflow-x-auto no-scrollbar pt-3 -mx-1 px-1">
        {hourly.map((item) => (
          <div
            key={item.time}
            className={`flex flex-col items-center shrink-0 min-w-[56px] py-2 px-1 rounded-2xl transition-colors ${
              item.isNow ? 'bg-white/[0.08]' : ''
            }`}
          >
            <span
              className={`text-[12px] font-num whitespace-nowrap ${
                item.isNow ? 'font-semibold text-white' : 'text-white/60'
              }`}
            >
              {item.hourLabel}
            </span>

            <div className="my-2.5 flex flex-col items-center justify-center h-[34px]">
              <WeatherIcon code={item.weatherCode} isDay={item.isDay} size={22} />
              {item.precipitationProbability >= 15 ? (
                <span className="text-[10px] font-num text-sky-400 leading-none mt-1">
                  {Math.round(item.precipitationProbability)}%
                </span>
              ) : (
                <span className="h-[10px] mt-1" aria-hidden="true" />
              )}
            </div>

            <span className="text-[15px] font-semibold font-num text-white tracking-tight">
              {formatTemperature(item.temperature)}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};
