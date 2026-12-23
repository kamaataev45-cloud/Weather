import type {
  AirQualityData,
  CachedWeatherBundle,
  RadarData,
  WeatherData,
  WeatherDailyItem,
  WeatherHourlyItem,
} from '../types/weather';
import { hpaToMmHg, MAKHACHKALA_COORDS } from '../utils/weatherFormat';

const CACHE_KEY = 'makhachkala_weather_cache_v1';

const FORECAST_URL =
  `https://api.open-meteo.com/v1/forecast` +
  `?latitude=${MAKHACHKALA_COORDS.lat}&longitude=${MAKHACHKALA_COORDS.lon}` +
  `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m` +
  `&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,is_day,wind_speed_10m,pressure_msl` +
  `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,sunrise,sunset,wind_speed_10m_max,wind_gusts_10m_max` +
  `&wind_speed_unit=ms&timezone=Europe%2FMoscow&forecast_days=7`;

const AIR_QUALITY_URL =
  `https://air-quality-api.open-meteo.com/v1/air-quality` +
  `?latitude=${MAKHACHKALA_COORDS.lat}&longitude=${MAKHACHKALA_COORDS.lon}` +
  `&current=european_aqi,pm10,pm2_5&timezone=Europe%2FMoscow`;

const RAINVIEWER_URL = 'https://api.rainviewer.com/public/weather-maps.json';

interface OpenMeteoForecastResponse {
  timezone: string;
  current: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    is_day: number;
    precipitation: number;
    rain: number;
    showers: number;
    snowfall: number;
    weather_code: number;
    cloud_cover: number;
    pressure_msl: number;
    surface_pressure: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    wind_gusts_10m: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability: number[];
    precipitation: number[];
    weather_code: number[];
    is_day: number[];
    wind_speed_10m: number[];
    pressure_msl: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    sunrise: string[];
    sunset: string[];
    wind_speed_10m_max: number[];
    wind_gusts_10m_max: number[];
  };
}

interface OpenMeteoAirQualityResponse {
  current: {
    time: string;
    european_aqi: number;
    pm10: number;
    pm2_5: number;
  };
}

interface RainViewerResponse {
  host: string;
  generated: number;
  radar?: {
    past?: Array<{ time: number; path: string }>;
  };
}

const WEEKDAYS_RU = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const MONTHS_RU = [
  'янв',
  'фев',
  'мар',
  'апр',
  'мая',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];

function parseDayLabel(isoDate: string, idx: number): { dayShort: string; dateLabel: string } {
  const [year, month, day] = isoDate.split('-').map(Number);
  const d = new Date(year, (month ?? 1) - 1, day ?? 1);
  const dayShort = idx === 0 ? 'Сегодня' : WEEKDAYS_RU[d.getDay()] ?? '';
  const dateLabel = `${day} ${MONTHS_RU[(month ?? 1) - 1] ?? ''}`;
  return { dayShort, dateLabel };
}

function classifyEuropeanAqi(aqi: number): {
  level: 'good' | 'moderate' | 'poor';
  label: string;
  description: string;
} {
  if (aqi <= 40) {
    return {
      level: 'good',
      label: 'Хорошее',
      description: 'Воздух чистый, ограничений для прогулок нет.',
    };
  }
  if (aqi <= 80) {
    return {
      level: 'moderate',
      label: 'Среднее',
      description: 'Допустимое качество воздуха для большинства людей.',
    };
  }
  return {
    level: 'poor',
    label: 'Вредное',
    description: 'Рекомендуется сократить длительные нагрузки на улице.',
  };
}

export async function fetchWeatherForecast(): Promise<WeatherData> {
  const res = await fetch(FORECAST_URL, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Open-Meteo forecast error: ${res.status}`);
  }
  const data = (await res.json()) as OpenMeteoForecastResponse;

  const currentHourPrefix = data.current.time.slice(0, 13); // "YYYY-MM-DDTHH"
  let startIdx = data.hourly.time.findIndex((t) => t.slice(0, 13) === currentHourPrefix);
  if (startIdx < 0) startIdx = 0;

  const hourly: WeatherHourlyItem[] = [];
  for (let i = startIdx; i < Math.min(startIdx + 24, data.hourly.time.length); i++) {
    const rawTime = data.hourly.time[i];
    const hourStr = rawTime.split('T')[1]?.slice(0, 5) ?? '00:00';
    const isNow = i === startIdx;
    hourly.push({
      time: rawTime,
      hourLabel: isNow ? 'Сейчас' : hourStr.slice(0, 2) + ':00',
      temperature: data.hourly.temperature_2m[i] ?? 0,
      precipitationProbability: data.hourly.precipitation_probability[i] ?? 0,
      precipitation: data.hourly.precipitation[i] ?? 0,
      weatherCode: data.hourly.weather_code[i] ?? 0,
      isDay: (data.hourly.is_day[i] ?? 1) === 1,
      windSpeed: data.hourly.wind_speed_10m[i] ?? 0,
      pressureMmHg: hpaToMmHg(data.hourly.pressure_msl[i] ?? 1013.25),
      isNow,
    });
  }

  const daily: WeatherDailyItem[] = data.daily.time.map((dateStr, idx) => {
    const { dayShort, dateLabel } = parseDayLabel(dateStr, idx);
    return {
      date: dateStr,
      dayShort,
      dateLabel,
      weatherCode: data.daily.weather_code[idx] ?? 0,
      tempMax: data.daily.temperature_2m_max[idx] ?? 0,
      tempMin: data.daily.temperature_2m_min[idx] ?? 0,
      precipitationSum: data.daily.precipitation_sum[idx] ?? 0,
      precipitationProbabilityMax: data.daily.precipitation_probability_max[idx] ?? 0,
      sunrise: data.daily.sunrise[idx] ?? '',
      sunset: data.daily.sunset[idx] ?? '',
      windSpeedMax: data.daily.wind_speed_10m_max[idx] ?? 0,
      windGustsMax: data.daily.wind_gusts_10m_max[idx] ?? 0,
      isToday: idx === 0,
    };
  });

  const pressureHpa = data.current.pressure_msl ?? data.current.surface_pressure;

  return {
    timezone: data.timezone,
    current: {
      time: data.current.time,
      temperature: data.current.temperature_2m,
      apparentTemperature: data.current.apparent_temperature,
      humidity: data.current.relative_humidity_2m,
      isDay: data.current.is_day === 1,
      precipitation: data.current.precipitation ?? 0,
      rain: data.current.rain ?? 0,
      showers: data.current.showers ?? 0,
      snowfall: data.current.snowfall ?? 0,
      weatherCode: data.current.weather_code,
      cloudCover: data.current.cloud_cover ?? 0,
      pressureHpa,
      pressureMmHg: hpaToMmHg(pressureHpa),
      windSpeed: data.current.wind_speed_10m ?? 0,
      windDirection: data.current.wind_direction_10m ?? 0,
      windGusts: data.current.wind_gusts_10m ?? 0,
    },
    hourly,
    daily,
  };
}

export async function fetchAirQuality(): Promise<AirQualityData> {
  const res = await fetch(AIR_QUALITY_URL, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Open-Meteo air quality error: ${res.status}`);
  }
  const data = (await res.json()) as OpenMeteoAirQualityResponse;
  const aqi = Math.round(data.current.european_aqi ?? 0);
  const { level, label, description } = classifyEuropeanAqi(aqi);

  return {
    time: data.current.time,
    europeanAqi: aqi,
    pm25: data.current.pm2_5 ?? 0,
    pm10: data.current.pm10 ?? 0,
    level,
    label,
    description,
  };
}

export async function fetchRadarMaps(): Promise<RadarData> {
  const res = await fetch(RAINVIEWER_URL, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`RainViewer error: ${res.status}`);
  }
  const data = (await res.json()) as RainViewerResponse;
  const past = (data.radar?.past ?? [])
    .filter((frame) => Boolean(frame?.path && frame?.time))
    .sort((a, b) => a.time - b.time);

  return {
    host: data.host || 'https://tilecache.rainviewer.com',
    generated: data.generated ?? Math.floor(Date.now() / 1000),
    past,
  };
}

export function loadCachedBundle(): CachedWeatherBundle | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedWeatherBundle;
    if (!parsed || typeof parsed.updatedAt !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveCachedBundle(bundle: CachedWeatherBundle): void {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(bundle));
  } catch {
    // Ignore storage quota errors on private browsing
  }
}
