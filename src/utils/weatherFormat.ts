import type { WeatherCurrent } from '../types/weather';

export const MAKHACHKALA_COORDS = {
  lat: 42.9849,
  lon: 47.5047,
  name: 'Махачкала',
  region: 'Республика Дагестан',
} as const;

export function hpaToMmHg(hpa: number): number {
  return Math.round(hpa * 0.75006);
}

export function getWindDirectionLabel(degrees: number): string {
  const dirs = ['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'];
  const normalized = ((degrees % 360) + 360) % 360;
  const index = Math.round(normalized / 45) % 8;
  return dirs[index];
}

export function getWindDirectionFull(degrees: number): string {
  const dirs = [
    'Северный',
    'Северо-восточный',
    'Восточный',
    'Юго-восточный',
    'Южный',
    'Юго-западный',
    'Западный',
    'Северо-западный',
  ];
  const normalized = ((degrees % 360) + 360) % 360;
  const index = Math.round(normalized / 45) % 8;
  return dirs[index];
}

export function getWeatherLabel(code: number, isDay = true): string {
  switch (code) {
    case 0:
      return isDay ? 'Ясно' : 'Ясное небо';
    case 1:
      return isDay ? 'Преимущественно ясно' : 'Почти ясно';
    case 2:
      return 'Переменная облачность';
    case 3:
      return 'Пасмурно';
    case 45:
      return 'Туман';
    case 48:
      return 'Изморозь и туман';
    case 51:
      return 'Слабая морось';
    case 53:
      return 'Умеренная морось';
    case 55:
      return 'Густая морось';
    case 56:
    case 57:
      return 'Ледяная морось';
    case 61:
      return 'Небольшой дождь';
    case 63:
      return 'Умеренный дождь';
    case 65:
      return 'Сильный дождь';
    case 66:
    case 67:
      return 'Ледяной дождь';
    case 71:
      return 'Небольшой снег';
    case 73:
      return 'Умеренный снег';
    case 75:
      return 'Сильный снег';
    case 77:
      return 'Снежная крупа';
    case 80:
      return 'Кратковременный дождь';
    case 81:
      return 'Ливень';
    case 82:
      return 'Сильный ливень';
    case 85:
    case 86:
      return 'Снегопад';
    case 95:
      return 'Гроза';
    case 96:
    case 99:
      return 'Гроза с градом';
    default:
      return 'Облачно';
  }
}

export function getSkyBackdropStyle(code: number, isDay: boolean): string {
  // Subtle graphite atmospheric glow at top edge — always dark & calm
  if ([95, 96, 99].includes(code)) {
    return 'radial-gradient(ellipse 100% 42% at 50% -6%, rgba(88, 96, 138, 0.24), transparent 72%)';
  }
  if ([51, 53, 55, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return 'radial-gradient(ellipse 100% 44% at 50% -6%, rgba(56, 114, 158, 0.22), transparent 72%)';
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return 'radial-gradient(ellipse 100% 44% at 50% -6%, rgba(125, 165, 198, 0.18), transparent 72%)';
  }
  if (code === 0 || code === 1) {
    return isDay
      ? 'radial-gradient(ellipse 100% 42% at 50% -6%, rgba(56, 140, 210, 0.22), transparent 72%)'
      : 'radial-gradient(ellipse 100% 42% at 50% -6%, rgba(44, 68, 112, 0.26), transparent 72%)';
  }
  return 'radial-gradient(ellipse 100% 42% at 50% -6%, rgba(100, 116, 139, 0.18), transparent 72%)';
}

export function getPrecipitationStatus(
  current: WeatherCurrent,
  nextHourProbability?: number,
): {
  active: boolean;
  headline: string;
  subline: string;
  intensity: 'none' | 'light' | 'moderate' | 'heavy';
} {
  const rate = current.precipitation;
  const prob = nextHourProbability ?? 0;

  if (rate >= 4) {
    return {
      active: true,
      headline: 'Сильные осадки в Махачкале',
      subline: `Сейчас ${formatDecimal(rate)} мм/ч · вероятность ${prob}%`,
      intensity: 'heavy',
    };
  }
  if (rate >= 1) {
    return {
      active: true,
      headline: 'Фиксируются умеренные осадки',
      subline: `Сейчас ${formatDecimal(rate)} мм/ч · вероятность ${prob}%`,
      intensity: 'moderate',
    };
  }
  if (rate > 0) {
    return {
      active: true,
      headline: 'Фиксируются слабые осадки',
      subline: `Сейчас ${formatDecimal(rate)} мм/ч · вероятность ${prob}%`,
      intensity: 'light',
    };
  }
  if ([51, 53, 55, 61, 63, 65, 71, 73, 75, 80, 81, 82, 85, 86, 95, 96, 99].includes(current.weatherCode)) {
    return {
      active: true,
      headline: 'Фиксируются осадки',
      subline: `${getWeatherLabel(current.weatherCode, current.isDay)} · вероятность ${prob}%`,
      intensity: 'light',
    };
  }
  return {
    active: false,
    headline: 'Сейчас в Махачкале осадков нет',
    subline:
      prob > 0
        ? `Вероятность в ближайший час: ${prob}%`
        : 'Осадки в ближайший час маловероятны',
    intensity: 'none',
  };
}

export function formatDecimal(val: number, digits = 1): string {
  return val.toFixed(digits).replace('.', ',');
}

export function formatTemperature(temp: number): string {
  const rounded = Math.round(temp);
  return `${rounded}°`;
}

export function formatPressureLabel(mmHg: number): string {
  if (mmHg < 748) return 'Низкое';
  if (mmHg > 768) return 'Высокое';
  return 'Норма';
}

export function formatUpdatedTime(timestampMs: number | null): string {
  if (!timestampMs) return '—';
  const date = new Date(timestampMs);
  const now = new Date();
  const timeStr = date.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isSameDay) return `Обновлено в ${timeStr}`;

  const dateStr = date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
  });
  return `Обновлено ${dateStr} в ${timeStr}`;
}

export function formatRadarFrameTime(unixSeconds: number): {
  clock: string;
  relative: string;
} {
  const date = new Date(unixSeconds * 1000);
  const clock = date.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Moscow',
  });
  const diffMin = Math.round((Date.now() - unixSeconds * 1000) / 60000);
  if (diffMin <= 2) {
    return { clock, relative: 'Сейчас' };
  }
  if (diffMin < 60) {
    return { clock, relative: `−${diffMin} мин` };
  }
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  return {
    clock,
    relative: m > 0 ? `−${h} ч ${m} мин` : `−${h} ч`,
  };
}

export function formatTimeFromIso(iso: string): string {
  // ISO strings from Open-Meteo in Europe/Moscow look like "2026-12-23T07:12"
  const parts = iso.split('T');
  if (parts.length === 2) {
    return parts[1].slice(0, 5);
  }
  return iso;
}

export function getPressureRatio(mmHg: number): number {
  // Map typical atmospheric pressure 725..785 mmHg -> 0..1
  return Math.max(0, Math.min(1, (mmHg - 725) / 60));
}
