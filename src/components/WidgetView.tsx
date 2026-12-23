import React from 'react';
import {
  Gauge,
  Navigation2,
  Radar,
  Umbrella,
  Wind,
} from 'lucide-react';
import type {
  AirQualityData,
  WeatherData,
  WidgetSize,
} from '../types/weather';
import {
  formatDecimal,
  formatTemperature,
  getPrecipitationStatus,
  getWeatherLabel,
  getWindDirectionLabel,
  MAKHACHKALA_COORDS,
} from '../utils/weatherFormat';
import { WeatherIcon } from './WeatherIcon';

interface WidgetViewProps {
  weather: WeatherData;
  airQuality: AirQualityData | null;
  size: WidgetSize;
  onSizeChange: (size: WidgetSize) => void;
  onOpenRadar: () => void;
}

const SIZE_OPTIONS: Array<{ value: WidgetSize; label: string }> = [
  { value: 'small', label: 'Малый' },
  { value: 'medium', label: 'Средний' },
  { value: 'large', label: 'Большой' },
];

export const WidgetView: React.FC<WidgetViewProps> = ({
  weather,
  airQuality,
  size,
  onSizeChange,
  onOpenRadar,
}) => {
  const { current, hourly, daily } = weather;
  const today = daily[0];
  const nextHourProb = hourly[0]?.precipitationProbability ?? 0;
  const precipStatus = getPrecipitationStatus(current, nextHourProb);
  const windDir = getWindDirectionLabel(current.windDirection);
  const arrowAngle = (current.windDirection + 180) % 360;

  const aqiColor =
    airQuality?.level === 'good'
      ? 'text-emerald-300'
      : airQuality?.level === 'moderate'
        ? 'text-amber-300'
        : 'text-rose-300';

  // Sparkline points for Large widget (next 12 hours)
  const sparkHours = hourly.slice(0, 12);
  const sparkMin = Math.min(...sparkHours.map((h) => h.temperature));
  const sparkMax = Math.max(...sparkHours.map((h) => h.temperature));
  const sparkRange = Math.max(1, sparkMax - sparkMin);
  const sparkW = 300;
  const sparkH = 44;
  const sparkPoints = sparkHours
    .map((h, i) => {
      const x = (i / Math.max(1, sparkHours.length - 1)) * sparkW;
      const y =
        sparkH - 6 - ((h.temperature - sparkMin) / sparkRange) * (sparkH - 12);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="space-y-5 animate-view-in">
      {/* Segmented size selector */}
      <div
        className="grid grid-cols-3 gap-1 p-1 rounded-[14px] bg-white/[0.06] border border-white/[0.06]"
        role="tablist"
        aria-label="Формат виджета"
      >
        {SIZE_OPTIONS.map((opt) => {
          const active = size === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSizeChange(opt.value)}
              className={`min-h-[38px] rounded-[10px] text-[13px] font-medium transition-all whitespace-nowrap ${
                active
                  ? 'bg-white/[0.15] text-white shadow-sm'
                  : 'text-white/55 hover:text-white/80'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Widget Canvas Stage */}
      <div className="flex flex-col items-center py-2">
        {size === 'small' && (
          <article
            className="ios-card w-[176px] h-[176px] rounded-[28px] p-4 flex flex-col justify-between shadow-[0_18px_48px_rgba(0,0,0,0.45)]"
            aria-label="Малый виджет погоды Махачкалы"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-white truncate">
                  {MAKHACHKALA_COORDS.name}
                </div>
                <div className="text-[40px] leading-[1.02] font-semibold font-num text-white tracking-tight mt-0.5">
                  {formatTemperature(current.temperature)}
                </div>
              </div>
              <WeatherIcon
                code={current.weatherCode}
                isDay={current.isDay}
                size={26}
              />
            </div>

            <div className="space-y-1.5 pt-2 border-t border-white/[0.07]">
              <div className="flex items-center justify-between text-[11px] font-num">
                <span className="text-white/55">Давл.</span>
                <span className="text-white font-medium">
                  {current.pressureMmHg} мм
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] font-num">
                <span className="text-white/55">Ветер</span>
                <span className="text-white font-medium">
                  {formatDecimal(current.windSpeed)} м/с {windDir}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] font-num">
                <span className="text-white/55">
                  {airQuality ? `AQI ${airQuality.europeanAqi}` : 'Осадки'}
                </span>
                <span
                  className={
                    airQuality
                      ? `${aqiColor} font-medium`
                      : precipStatus.active
                        ? 'text-sky-300 font-medium'
                        : 'text-white/80'
                  }
                >
                  {airQuality
                    ? airQuality.label
                    : precipStatus.active
                      ? 'Идут'
                      : 'Нет'}
                </span>
              </div>
            </div>
          </article>
        )}

        {size === 'medium' && (
          <article
            className="ios-card w-full rounded-[26px] p-4 flex flex-col justify-between min-h-[168px] shadow-[0_18px_48px_rgba(0,0,0,0.45)]"
            aria-label="Средний виджет погоды Махачкалы"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <WeatherIcon
                  code={current.weatherCode}
                  isDay={current.isDay}
                  size={36}
                />
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-white/65 truncate">
                    {MAKHACHKALA_COORDS.name}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-[36px] leading-none font-semibold font-num text-white tracking-tight">
                      {formatTemperature(current.temperature)}
                    </span>
                    <span className="text-[12px] text-white/50 truncate">
                      {getWeatherLabel(current.weatherCode, current.isDay)}
                    </span>
                  </div>
                </div>
              </div>

              {today && (
                <div className="text-right text-[12px] font-num text-white/55 shrink-0 pt-1">
                  <div>
                    <span className="text-white/90 font-medium">
                      {formatTemperature(today.tempMax)}
                    </span>
                    {' / '}
                    <span>{formatTemperature(today.tempMin)}</span>
                  </div>
                  <div className="text-[11px] text-white/40 mt-0.5">
                    Ощущ. {formatTemperature(current.apparentTemperature)}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 mt-3 border-t border-white/[0.07]">
              <div>
                <div className="text-[10px] text-white/45 flex items-center gap-1">
                  <Gauge size={11} aria-hidden="true" />
                  <span>Давление</span>
                </div>
                <div className="text-[14px] font-semibold font-num text-white mt-0.5">
                  {current.pressureMmHg}{' '}
                  <span className="text-[10px] font-normal text-white/45">мм</span>
                </div>
              </div>

              <div>
                <div className="text-[10px] text-white/45 flex items-center gap-1">
                  <Wind size={11} aria-hidden="true" />
                  <span>Ветер</span>
                </div>
                <div className="text-[14px] font-semibold font-num text-white mt-0.5 flex items-center gap-1">
                  <span>{formatDecimal(current.windSpeed)}</span>
                  <span className="text-[10px] font-normal text-white/45">м/с</span>
                  <Navigation2
                    size={10}
                    className="text-sky-300 fill-sky-300/80"
                    style={{ transform: `rotate(${arrowAngle}deg)` }}
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div>
                <div className="text-[10px] text-white/45 flex items-center gap-1">
                  <Umbrella size={11} aria-hidden="true" />
                  <span>Осадки · AQI</span>
                </div>
                <div className="text-[13px] font-semibold font-num mt-0.5 truncate">
                  <span className={precipStatus.active ? 'text-sky-300' : 'text-white/85'}>
                    {precipStatus.active ? `${formatDecimal(current.precipitation)} мм` : 'Нет'}
                  </span>
                  {airQuality && (
                    <>
                      <span className="text-white/25 mx-1">·</span>
                      <span className={aqiColor}>{airQuality.europeanAqi}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </article>
        )}

        {size === 'large' && (
          <article
            className="ios-card w-full rounded-[28px] p-4 space-y-4 shadow-[0_18px_48px_rgba(0,0,0,0.45)]"
            aria-label="Большой виджет погоды Махачкалы"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[14px] font-semibold text-white">
                  {MAKHACHKALA_COORDS.name}
                </div>
                <div className="text-[12px] text-white/50 mt-0.5">
                  {getWeatherLabel(current.weatherCode, current.isDay)} · Ощущается{' '}
                  {formatTemperature(current.apparentTemperature)}
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <WeatherIcon
                  code={current.weatherCode}
                  isDay={current.isDay}
                  size={34}
                />
                <span className="text-[42px] leading-none font-semibold font-num text-white tracking-tight">
                  {formatTemperature(current.temperature)}
                </span>
              </div>
            </div>

            {/* 12-hour sparkline */}
            {sparkHours.length > 1 && (
              <div className="pt-3 border-t border-white/[0.07]">
                <div className="flex items-center justify-between text-[11px] text-white/45 mb-2">
                  <span>Температура · 12 часов</span>
                  <span className="font-num">
                    {formatTemperature(sparkMin)} … {formatTemperature(sparkMax)}
                  </span>
                </div>
                <svg
                  viewBox={`0 0 ${sparkW} ${sparkH}`}
                  className="w-full h-[44px] overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="sparkLineGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#38bdf8" />
                      <stop offset="100%" stopColor="#fcd34d" />
                    </linearGradient>
                  </defs>
                  <polyline
                    fill="none"
                    stroke="url(#sparkLineGrad)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={sparkPoints}
                  />
                </svg>
                <div className="flex items-center justify-between text-[10px] font-mono-num text-white/40 mt-1">
                  <span>{sparkHours[0]?.hourLabel}</span>
                  <span>{sparkHours[Math.floor(sparkHours.length / 2)]?.hourLabel}</span>
                  <span>{sparkHours[sparkHours.length - 1]?.hourLabel}</span>
                </div>
              </div>
            )}

            {/* 4 Key Metrics */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 pt-3 border-t border-white/[0.07]">
              <div className="flex items-baseline justify-between">
                <span className="text-[12px] text-white/50">Давление</span>
                <span className="text-[14px] font-semibold font-num text-white">
                  {current.pressureMmHg} мм
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-[12px] text-white/50">Ветер</span>
                <span className="text-[14px] font-semibold font-num text-white">
                  {formatDecimal(current.windSpeed)} м/с {windDir}
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-[12px] text-white/50">Влажность</span>
                <span className="text-[14px] font-semibold font-num text-white">
                  {Math.round(current.humidity)}%
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-[12px] text-white/50">AQI (EU)</span>
                <span className={`text-[14px] font-semibold font-num ${airQuality ? aqiColor : 'text-white/50'}`}>
                  {airQuality ? `${airQuality.europeanAqi} · ${airQuality.label}` : '—'}
                </span>
              </div>
            </div>

            {/* Precipitation Mini-Status + Open Radar */}
            <button
              type="button"
              onClick={onOpenRadar}
              className="w-full pt-3 border-t border-white/[0.07] flex items-center justify-between text-left min-h-[44px] active:opacity-75 transition-opacity"
            >
              <div className="min-w-0 pr-2">
                <div className="text-[13px] font-medium text-white truncate">
                  {precipStatus.headline}
                </div>
                <div className="text-[11px] text-white/50 truncate mt-0.5">
                  {precipStatus.subline}
                </div>
              </div>
              <span className="flex items-center gap-1.5 text-[12px] font-medium text-sky-300 shrink-0">
                <Radar size={15} strokeWidth={1.9} aria-hidden="true" />
                <span>Радар</span>
              </span>
            </button>
          </article>
        )}
      </div>

      <p className="text-[12px] text-white/40 text-center leading-relaxed px-2">
        Компактный режим сводки для быстрого взгляда с экрана iPhone 12 mini.
      </p>
    </div>
  );
};
