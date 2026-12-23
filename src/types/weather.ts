export interface WeatherCurrent {
  time: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  isDay: boolean;
  precipitation: number;
  rain: number;
  showers: number;
  snowfall: number;
  weatherCode: number;
  cloudCover: number;
  pressureHpa: number;
  pressureMmHg: number;
  windSpeed: number;
  windDirection: number;
  windGusts: number;
}

export interface WeatherHourlyItem {
  time: string;
  hourLabel: string;
  temperature: number;
  precipitationProbability: number;
  precipitation: number;
  weatherCode: number;
  isDay: boolean;
  windSpeed: number;
  pressureMmHg: number;
  isNow: boolean;
}

export interface WeatherDailyItem {
  date: string;
  dayShort: string;
  dateLabel: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  precipitationSum: number;
  precipitationProbabilityMax: number;
  sunrise: string;
  sunset: string;
  windSpeedMax: number;
  windGustsMax: number;
  isToday: boolean;
}

export interface WeatherData {
  current: WeatherCurrent;
  hourly: WeatherHourlyItem[];
  daily: WeatherDailyItem[];
  timezone: string;
}

export interface AirQualityData {
  time: string;
  europeanAqi: number;
  pm25: number;
  pm10: number;
  level: 'good' | 'moderate' | 'poor';
  label: string;
  description: string;
}

export interface RadarFrame {
  time: number; // Unix seconds
  path: string;
}

export interface RadarData {
  host: string;
  generated: number;
  past: RadarFrame[];
}

export interface CachedWeatherBundle {
  weather: WeatherData | null;
  airQuality: AirQualityData | null;
  radar: RadarData | null;
  updatedAt: number;
}

export type AppView = 'weather' | 'widget';
export type WidgetSize = 'small' | 'medium' | 'large';
