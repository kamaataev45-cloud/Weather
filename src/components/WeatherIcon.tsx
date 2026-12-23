import React from 'react';
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react';

interface WeatherIconProps {
  code: number;
  isDay?: boolean;
  size?: number;
  className?: string;
}

export const WeatherIcon: React.FC<WeatherIconProps> = ({
  code,
  isDay = true,
  size = 24,
  className = '',
}) => {
  const stroke = 1.75;

  if (code === 0 || code === 1) {
    return isDay ? (
      <Sun
        size={size}
        strokeWidth={stroke}
        className={`text-amber-300 ${className}`}
        aria-hidden="true"
      />
    ) : (
      <Moon
        size={size}
        strokeWidth={stroke}
        className={`text-sky-200 ${className}`}
        aria-hidden="true"
      />
    );
  }

  if (code === 2) {
    return isDay ? (
      <CloudSun
        size={size}
        strokeWidth={stroke}
        className={`text-amber-200 ${className}`}
        aria-hidden="true"
      />
    ) : (
      <CloudMoon
        size={size}
        strokeWidth={stroke}
        className={`text-slate-200 ${className}`}
        aria-hidden="true"
      />
    );
  }

  if (code === 3) {
    return (
      <Cloud
        size={size}
        strokeWidth={stroke}
        className={`text-slate-300 ${className}`}
        aria-hidden="true"
      />
    );
  }

  if (code === 45 || code === 48) {
    return (
      <CloudFog
        size={size}
        strokeWidth={stroke}
        className={`text-slate-400 ${className}`}
        aria-hidden="true"
      />
    );
  }

  if ([51, 53, 55, 56, 57].includes(code)) {
    return (
      <CloudDrizzle
        size={size}
        strokeWidth={stroke}
        className={`text-sky-300 ${className}`}
        aria-hidden="true"
      />
    );
  }

  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return (
      <CloudRain
        size={size}
        strokeWidth={stroke}
        className={`text-sky-400 ${className}`}
        aria-hidden="true"
      />
    );
  }

  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return (
      <CloudSnow
        size={size}
        strokeWidth={stroke}
        className={`text-cyan-100 ${className}`}
        aria-hidden="true"
      />
    );
  }

  if ([95, 96, 99].includes(code)) {
    return (
      <CloudLightning
        size={size}
        strokeWidth={stroke}
        className={`text-amber-300 ${className}`}
        aria-hidden="true"
      />
    );
  }

  return (
    <Cloud
      size={size}
      strokeWidth={stroke}
      className={`text-slate-300 ${className}`}
      aria-hidden="true"
    />
  );
};
