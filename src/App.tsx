import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  LayoutGrid,
  MapPin,
  RefreshCw,
  WifiOff,
} from 'lucide-react';
import { AirQualityCard } from './components/AirQualityCard';
import { DailyForecastCard } from './components/DailyForecastCard';
import { HourlyForecastCard } from './components/HourlyForecastCard';
import { IOSHomeScreenHint } from './components/IOSHomeScreenHint';
import { MetricsGrid } from './components/MetricsGrid';
import { RadarModal } from './components/RadarModal';
import { RadarPreviewCard } from './components/RadarPreviewCard';
import { WeatherIcon } from './components/WeatherIcon';
import { WidgetView } from './components/WidgetView';
import {
  fetchAirQuality,
  fetchRadarMaps,
  fetchWeatherForecast,
  loadCachedBundle,
  saveCachedBundle,
} from './services/weatherApi';
import type {
  AirQualityData,
  AppView,
  RadarData,
  WeatherData,
  WidgetSize,
} from './types/weather';
import {
  formatTemperature,
  formatUpdatedTime,
  getSkyBackdropStyle,
  getWeatherLabel,
  MAKHACHKALA_COORDS,
} from './utils/weatherFormat';

const PULL_THRESHOLD = 68;
const MAX_PULL = 104;

export default function App() {
  const initialCache = useRef(loadCachedBundle());

  const [weather, setWeather] = useState<WeatherData | null>(
    initialCache.current?.weather ?? null,
  );
  const [airQuality, setAirQuality] = useState<AirQualityData | null>(
    initialCache.current?.airQuality ?? null,
  );
  const [radar, setRadar] = useState<RadarData | null>(
    initialCache.current?.radar ?? null,
  );
  const [updatedAt, setUpdatedAt] = useState<number | null>(
    initialCache.current?.updatedAt ?? null,
  );

  const [isLoading, setIsLoading] = useState<boolean>(!initialCache.current?.weather);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  const [activeView, setActiveView] = useState<AppView>('weather');
  const [widgetSize, setWidgetSize] = useState<WidgetSize>('medium');
  const [isRadarOpen, setIsRadarOpen] = useState<boolean>(false);

  // Pull-to-refresh state
  const [pullDistance, setPullDistance] = useState<number>(0);
  const touchStartYRef = useRef<number | null>(null);
  const pullingRef = useRef<boolean>(false);

  const loadAllData = useCallback(async (isManual = false) => {
    if (isManual) {
      setIsRefreshing(true);
    } else if (!weather) {
      setIsLoading(true);
    }

    const [weatherRes, aqRes, radarRes] = await Promise.allSettled([
      fetchWeatherForecast(),
      fetchAirQuality(),
      fetchRadarMaps(),
    ]);

    let nextWeather = weather;
    let nextAq = airQuality;
    let nextRadar = radar;
    let anySuccess = false;

    if (weatherRes.status === 'fulfilled') {
      nextWeather = weatherRes.value;
      setWeather(weatherRes.value);
      anySuccess = true;
    }

    if (aqRes.status === 'fulfilled') {
      nextAq = aqRes.value;
      setAirQuality(aqRes.value);
      anySuccess = true;
    }

    if (radarRes.status === 'fulfilled') {
      nextRadar = radarRes.value;
      setRadar(radarRes.value);
      anySuccess = true;
    }

    if (anySuccess) {
      const now = Date.now();
      setUpdatedAt(now);
      setErrorMessage(
        weatherRes.status === 'rejected'
          ? 'Не удалось обновить прогноз погоды. Показаны сохранённые данные.'
          : null,
      );
      saveCachedBundle({
        weather: nextWeather,
        airQuality: nextAq,
        radar: nextRadar,
        updatedAt: now,
      });
    } else {
      setErrorMessage('Нет связи с сервером погоды. Проверьте интернет и повторите.');
    }

    setIsLoading(false);
    setIsRefreshing(false);
  }, [weather, airQuality, radar]);

  const handleRefreshRadarOnly = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const nextRadar = await fetchRadarMaps();
      setRadar(nextRadar);
      const now = Date.now();
      setUpdatedAt(now);
      saveCachedBundle({
        weather,
        airQuality,
        radar: nextRadar,
        updatedAt: now,
      });
    } catch {
      // Keep existing radar frames if update fails
    } finally {
      setIsRefreshing(false);
    }
  }, [weather, airQuality]);

  // Initial background fetch on mount
  useEffect(() => {
    void loadAllData(Boolean(initialCache.current?.weather));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track online / offline state
  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      void loadAllData(true);
    };
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [loadAllData]);

  // Touch pull-to-refresh handlers (active only at top of page and when modal is closed)
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (isRadarOpen || isRefreshing || window.scrollY > 4) {
      touchStartYRef.current = null;
      return;
    }
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
    pullingRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null || isRadarOpen || isRefreshing) return;
    if (window.scrollY > 4) {
      touchStartYRef.current = null;
      setPullDistance(0);
      return;
    }
    const currentY = e.touches[0]?.clientY ?? 0;
    const diff = currentY - touchStartYRef.current;
    if (diff > 6) {
      pullingRef.current = true;
      const dampened = Math.min(MAX_PULL, Math.pow(diff, 0.85));
      setPullDistance(dampened);
    }
  };

  const handleTouchEnd = () => {
    if (pullingRef.current && pullDistance >= PULL_THRESHOLD && !isRefreshing) {
      void loadAllData(true);
    }
    touchStartYRef.current = null;
    pullingRef.current = false;
    setPullDistance(0);
  };

  const skyGradient = weather
    ? getSkyBackdropStyle(weather.current.weatherCode, weather.current.isDay)
    : 'radial-gradient(ellipse 100% 42% at 50% -6%, rgba(71, 85, 105, 0.16), transparent 72%)';

  const today = weather?.daily[0];
  const nextHourPrecipProb = weather?.hourly[0]?.precipitationProbability ?? 0;

  return (
    <div
      className="min-h-[100dvh] w-full bg-[#07080b] text-white relative overflow-x-clip"
      style={{ backgroundImage: skyGradient }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      {/* Portrait mobile container tailored for iPhone 12 mini (375px), centered cleanly on wider screens */}
      <div className="w-full max-w-[430px] mx-auto min-h-[100dvh] flex flex-col">
        {/* Compact Sticky Header with notch safe-area */}
        <header
          className="sticky top-0 z-30 bg-[#07080b]/72 backdrop-blur-2xl border-b border-white/[0.05] px-4 pb-2.5"
          style={{ paddingTop: 'max(12px, env(safe-area-inset-top, 0px))' }}
        >
          <div className="flex items-center justify-between gap-2 min-h-[44px]">
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin
                size={15}
                strokeWidth={2}
                className="text-white/60 shrink-0"
                aria-hidden="true"
              />
              <h1 className="text-[17px] font-semibold tracking-tight text-white truncate">
                {MAKHACHKALA_COORDS.name}
              </h1>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setActiveView((prev) => (prev === 'weather' ? 'widget' : 'weather'))
                }
                aria-pressed={activeView === 'widget'}
                className={`min-h-[40px] px-3 rounded-full text-[13px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  activeView === 'widget'
                    ? 'bg-white text-[#07080b]'
                    : 'bg-white/[0.08] text-white/90 active:bg-white/[0.14]'
                }`}
              >
                <LayoutGrid size={14} strokeWidth={2} aria-hidden="true" />
                <span>{activeView === 'widget' ? 'Погода' : 'Виджет'}</span>
              </button>

              <button
                type="button"
                onClick={() => void loadAllData(true)}
                disabled={isRefreshing}
                aria-label="Обновить погоду"
                className="min-w-[44px] min-h-[44px] -mr-1.5 rounded-full flex items-center justify-center text-white/75 hover:text-white active:bg-white/[0.08] transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  size={17}
                  strokeWidth={1.9}
                  className={isRefreshing ? 'animate-spin text-sky-300' : ''}
                />
              </button>
            </div>
          </div>
        </header>

        {/* Pull-to-refresh subtle indicator */}
        <div
          className="overflow-hidden flex items-center justify-center transition-[height,opacity] duration-150 ease-out"
          style={{
            height: pullDistance > 0 ? `${pullDistance}px` : isRefreshing ? '36px' : '0px',
            opacity: pullDistance > 10 || isRefreshing ? 1 : 0,
          }}
          aria-hidden="true"
        >
          <div className="flex items-center gap-2 text-[12px] text-white/55">
            <RefreshCw
              size={14}
              strokeWidth={2}
              className={
                isRefreshing
                  ? 'animate-spin text-sky-300'
                  : pullDistance >= PULL_THRESHOLD
                    ? 'text-sky-300'
                    : ''
              }
              style={
                !isRefreshing
                  ? { transform: `rotate(${Math.round(pullDistance * 3.2)}deg)` }
                  : undefined
              }
            />
            <span>
              {isRefreshing
                ? 'Обновляем…'
                : pullDistance >= PULL_THRESHOLD
                  ? 'Отпустите для обновления'
                  : 'Потяните вниз'}
            </span>
          </div>
        </div>

        {/* Main Scrollable Content */}
        <main className="flex-1 px-4 pt-3 pb-safe-lg space-y-4">
          {/* Offline / Cached notice */}
          {(!isOnline || errorMessage) && (
            <div
              role="status"
              className="rounded-2xl bg-white/[0.06] border border-white/[0.08] px-3.5 py-2.5 flex items-center gap-2.5 text-[12px] text-white/75"
            >
              <WifiOff size={14} strokeWidth={1.9} className="text-amber-300 shrink-0" aria-hidden="true" />
              <span className="leading-snug">
                {!isOnline
                  ? `Нет подключения. ${updatedAt ? formatUpdatedTime(updatedAt) : 'Показан кэш.'}`
                  : errorMessage}
              </span>
            </div>
          )}

          {/* First-load Skeleton */}
          {isLoading && !weather && (
            <div className="space-y-4 pt-6" aria-busy="true" aria-label="Загрузка погоды">
              <div className="flex flex-col items-center gap-3 py-4">
                <div className="h-4 w-32 rounded-full bg-white/[0.07] animate-pulse" />
                <div className="h-16 w-36 rounded-2xl bg-white/[0.07] animate-pulse" />
                <div className="h-4 w-48 rounded-full bg-white/[0.07] animate-pulse" />
              </div>
              <div className="h-[190px] rounded-[22px] bg-white/[0.05] animate-pulse" />
              <div className="h-[132px] rounded-[22px] bg-white/[0.05] animate-pulse" />
              <div className="grid grid-cols-2 gap-3">
                <div className="h-[136px] rounded-[22px] bg-white/[0.05] animate-pulse" />
                <div className="h-[136px] rounded-[22px] bg-white/[0.05] animate-pulse" />
              </div>
            </div>
          )}

          {/* Fatal No-Data Error State */}
          {!isLoading && !weather && (
            <div className="ios-card rounded-[24px] p-6 text-center space-y-4 mt-8">
              <div className="text-[16px] font-semibold text-white">
                Не удалось загрузить погоду
              </div>
              <p className="text-[13px] text-white/55 leading-relaxed">
                Проверьте подключение к интернету. Когда данные появятся, они сохранятся для офлайн-просмотра.
              </p>
              <button
                type="button"
                onClick={() => void loadAllData(true)}
                className="min-h-[44px] px-5 rounded-full bg-white text-[#07080b] text-[14px] font-semibold inline-flex items-center gap-2 active:scale-95 transition-transform"
              >
                <RefreshCw size={15} strokeWidth={2} />
                <span>Повторить</span>
              </button>
            </div>
          )}

          {/* Active Weather Content */}
          {weather && activeView === 'weather' && (
            <div className="space-y-4 animate-view-in">
              {/* Hero Current Temperature */}
              <section className="text-center pt-3 pb-3 select-none">
                <p className="text-[12px] text-white/45 tracking-[0.01em]">
                  {MAKHACHKALA_COORDS.region}
                </p>

                <div className="flex items-center justify-center gap-3 mt-1">
                  <WeatherIcon
                    code={weather.current.weatherCode}
                    isDay={weather.current.isDay}
                    size={40}
                  />
                  <div className="text-[76px] leading-none font-semibold font-num tracking-[-0.04em] text-white">
                    {formatTemperature(weather.current.temperature)}
                  </div>
                </div>

                <div className="text-[17px] font-medium text-white/90 mt-1.5">
                  {getWeatherLabel(weather.current.weatherCode, weather.current.isDay)}
                </div>

                <div className="flex items-center justify-center gap-2 text-[13px] text-white/55 mt-1 font-num">
                  <span>
                    Ощущается как {formatTemperature(weather.current.apparentTemperature)}
                  </span>
                  {today && (
                    <>
                      <span className="text-white/25" aria-hidden="true">·</span>
                      <span>
                        {formatTemperature(today.tempMax)} / {formatTemperature(today.tempMin)}
                      </span>
                    </>
                  )}
                </div>
              </section>

              {/* Precipitation Radar Preview Card */}
              <RadarPreviewCard
                radar={radar}
                current={weather.current}
                nextHourPrecipProb={nextHourPrecipProb}
                onOpen={() => setIsRadarOpen(true)}
              />

              {/* 24-hour Hourly Forecast */}
              <HourlyForecastCard hourly={weather.hourly} />

              {/* 7-day Daily Forecast */}
              <DailyForecastCard
                daily={weather.daily}
                currentTemp={weather.current.temperature}
              />

              {/* Core Atmospheric Metrics (mmHg, wind, humidity, precip, sunrise/sunset) */}
              <MetricsGrid
                current={weather.current}
                today={today}
                nextHourPrecipProb={nextHourPrecipProb}
              />

              {/* Air Quality Card (EAQI, PM2.5, PM10) */}
              <AirQualityCard airQuality={airQuality} />

              {/* iOS Safari Add to Home Screen Tip */}
              <IOSHomeScreenHint compact />
            </div>
          )}

          {/* Active Widget Mode */}
          {weather && activeView === 'widget' && (
            <div className="space-y-5 pt-2">
              <WidgetView
                weather={weather}
                airQuality={airQuality}
                size={widgetSize}
                onSizeChange={setWidgetSize}
                onOpenRadar={() => setIsRadarOpen(true)}
              />
              <IOSHomeScreenHint />
            </div>
          )}

          {/* Quiet Footer */}
          {weather && (
            <footer className="pt-2 pb-2 text-center space-y-1">
              <div className="text-[11px] text-white/40 font-num">
                {formatUpdatedTime(updatedAt)}
              </div>
              <div className="text-[11px] text-white/30">
                Open-Meteo · Air Quality · RainViewer
              </div>
            </footer>
          )}
        </main>
      </div>

      {/* Fullscreen Interactive Radar Modal */}
      {weather && (
        <RadarModal
          isOpen={isRadarOpen}
          onClose={() => setIsRadarOpen(false)}
          radar={radar}
          current={weather.current}
          nextHourPrecipProb={nextHourPrecipProb}
          onRefreshRadar={handleRefreshRadarOnly}
          isRefreshing={isRefreshing}
        />
      )}
    </div>
  );
}
