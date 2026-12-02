import React, { useState, useEffect, useCallback } from 'react';
import {
  Sun,
  Moon,
  Cloud,
  CloudSun,
  CloudMoon,
  CloudRain,
  CloudDrizzle,
  CloudLightning,
  CloudSnow,
  CloudFog,
  Wind,
  Droplets,
  Thermometer,
  Sunrise,
  Sunset,
  Search,
  RefreshCw,
  MapPin,
  Umbrella,
  AlertTriangle,
  MapPinOff,
  ArrowUp,
  ArrowDown,
  ShieldAlert,
  Clock,
  X
} from 'lucide-react';

interface GeoLocation {
  name: string;
  region?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

interface HourlyForecastPoint {
  timeIso: string;
  hourLabel: string;
  tempC: number;
  precipProb: number;
  weatherCode: number;
  isDay: boolean;
}

interface DailyForecastPoint {
  dateIso: string;
  dayName: string;
  dateLabel: string;
  weatherCode: number;
  tempMaxC: number;
  tempMinC: number;
  precipProbMax: number;
  uvIndexMax: number;
  sunrise: string;
  sunset: string;
}

interface LiveWeatherData {
  location: GeoLocation;
  fetchedAt: Date;
  current: {
    tempC: number;
    feelsLikeC: number;
    humidity: number;
    windSpeedKmh: number;
    uvIndex: number;
    precipProb: number;
    weatherCode: number;
    isDay: boolean;
    highC: number;
    lowC: number;
    sunrise: string;
    sunset: string;
  };
  hourly: HourlyForecastPoint[];
  daily: DailyForecastPoint[];
}

const DEFAULT_LOCATIONS: GeoLocation[] = [
  { name: 'Manila', region: 'Metro Manila', country: 'Philippines', latitude: 14.5995, longitude: 120.9842 },
  { name: 'Quezon City', region: 'Metro Manila', country: 'Philippines', latitude: 14.676, longitude: 121.0437 },
  { name: 'Cebu City', region: 'Central Visayas', country: 'Philippines', latitude: 10.3157, longitude: 123.8854 },
  { name: 'Davao City', region: 'Davao Region', country: 'Philippines', latitude: 7.1907, longitude: 125.4553 },
  { name: 'Baguio', region: 'Cordillera', country: 'Philippines', latitude: 16.4023, longitude: 120.596 }
];

function decodeWmoWeather(
  code: number,
  isDay = true
): { label: string; icon: React.ReactNode; largeIcon: React.ReactNode } {
  if (code === 0) {
    return {
      label: isDay ? 'Clear Sky' : 'Clear Night',
      icon: isDay ? <Sun size={18} className="text-amber-500" /> : <Moon size={18} className="text-indigo-400" />,
      largeIcon: isDay ? <Sun size={48} className="text-amber-500" /> : <Moon size={48} className="text-indigo-400" />
    };
  }
  if (code === 1 || code === 2) {
    return {
      label: code === 1 ? 'Mainly Clear' : 'Partly Cloudy',
      icon: isDay ? <CloudSun size={18} className="text-amber-500" /> : <CloudMoon size={18} className="text-slate-400" />,
      largeIcon: isDay ? <CloudSun size={48} className="text-amber-500" /> : <CloudMoon size={48} className="text-slate-300" />
    };
  }
  if (code === 3) {
    return {
      label: 'Overcast',
      icon: <Cloud size={18} className="text-slate-500 dark:text-slate-400" />,
      largeIcon: <Cloud size={48} className="text-slate-500 dark:text-slate-300" />
    };
  }
  if (code === 45 || code === 48) {
    return {
      label: 'Foggy',
      icon: <CloudFog size={18} className="text-slate-400" />,
      largeIcon: <CloudFog size={48} className="text-slate-400" />
    };
  }
  if ([51, 53, 55, 56, 57].includes(code)) {
    return {
      label: 'Light Drizzle',
      icon: <CloudDrizzle size={18} className="text-sky-500" />,
      largeIcon: <CloudDrizzle size={48} className="text-sky-500" />
    };
  }
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    const label = code === 65 || code === 82 ? 'Heavy Rain' : code === 61 || code === 80 ? 'Light Rain' : 'Rain Showers';
    return {
      label,
      icon: <CloudRain size={18} className="text-blue-500" />,
      largeIcon: <CloudRain size={48} className="text-blue-500" />
    };
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return {
      label: 'Snow',
      icon: <CloudSnow size={18} className="text-cyan-400" />,
      largeIcon: <CloudSnow size={48} className="text-cyan-400" />
    };
  }
  if ([95, 96, 99].includes(code)) {
    return {
      label: 'Thunderstorm',
      icon: <CloudLightning size={18} className="text-violet-500" />,
      largeIcon: <CloudLightning size={48} className="text-violet-500" />
    };
  }
  return {
    label: 'Partly Cloudy',
    icon: <Cloud size={18} className="text-slate-400" />,
    largeIcon: <Cloud size={48} className="text-slate-400" />
  };
}

function getUvCategory(uv: number): { label: string; colorClass: string } {
  if (uv < 3) return { label: 'Low', colorClass: 'text-emerald-600 dark:text-emerald-400' };
  if (uv < 6) return { label: 'Moderate', colorClass: 'text-amber-600 dark:text-amber-400' };
  if (uv < 8) return { label: 'High', colorClass: 'text-orange-600 dark:text-orange-400' };
  if (uv < 11) return { label: 'Very High', colorClass: 'text-rose-600 dark:text-rose-400' };
  return { label: 'Extreme', colorClass: 'text-purple-600 dark:text-purple-400' };
}

function formatShortTime(isoStr?: string): string {
  if (!isoStr) return '--:--';
  const match = isoStr.match(/T(\d{2}):(\d{2})/);
  if (!match) return '--:--';
  let hour = parseInt(match[1], 10);
  const minute = match[2];
  const suffix = hour >= 12 ? 'PM' : 'AM';
  hour = hour % 12 || 12;
  return `${hour}:${minute} ${suffix}`;
}

function formatHourLabel(isoStr: string, index: number): string {
  if (index === 0) return 'Now';
  const match = isoStr.match(/T(\d{2}):/);
  if (!match) return '--';
  let hour = parseInt(match[1], 10);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  hour = hour % 12 || 12;
  return `${hour} ${suffix}`;
}

export const WeatherSection: React.FC = () => {
  const [unit, setUnit] = useState<'C' | 'F'>('C');
  const [activeLocation, setActiveLocation] = useState<GeoLocation>(() => {
    try {
      const saved = localStorage.getItem('dmm_weather_location');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.latitude === 'number' && typeof parsed.longitude === 'number') {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_LOCATIONS[0];
  });

  const [weather, setWeather] = useState<LiveWeatherData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [unavailableLocationQuery, setUnavailableLocationQuery] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState<string>('');
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [isLocating, setIsLocating] = useState<boolean>(false);

  const formatTemp = (tempC: number): string => {
    const val = unit === 'C' ? tempC : (tempC * 9) / 5 + 32;
    return `${Math.round(val)}°${unit}`;
  };

  const fetchForecastForLocation = useCallback(async (loc: GeoLocation, showLoadingSpinner = true) => {
    if (showLoadingSpinner) setLoading(true);
    setApiError(null);
    setUnavailableLocationQuery(null);

    try {
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,uv_index,is_day` +
        `&hourly=temperature_2m,precipitation_probability,weather_code,is_day` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max` +
        `&timezone=auto&forecast_days=5`;

      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Weather service responded with status ${res.status}`);
      }
      const data = await res.json();

      if (!data?.current || !data?.daily || !data?.hourly) {
        throw new Error('Incomplete meteorological payload received.');
      }

      // Align hourly slice starting from current local hour
      const hourlyTimes: string[] = Array.isArray(data.hourly.time) ? data.hourly.time : [];
      const currentIsoPrefix = typeof data.current.time === 'string' ? data.current.time.slice(0, 13) : '';
      let startHourIdx = hourlyTimes.findIndex((t) => t.startsWith(currentIsoPrefix));
      if (startHourIdx < 0) startHourIdx = 0;

      const hourlyPoints: HourlyForecastPoint[] = [];
      for (let i = startHourIdx; i < Math.min(startHourIdx + 24, hourlyTimes.length); i++) {
        hourlyPoints.push({
          timeIso: hourlyTimes[i],
          hourLabel: formatHourLabel(hourlyTimes[i], i - startHourIdx),
          tempC: Number(data.hourly.temperature_2m?.[i] ?? data.current.temperature_2m),
          precipProb: Number(data.hourly.precipitation_probability?.[i] ?? 0),
          weatherCode: Number(data.hourly.weather_code?.[i] ?? 0),
          isDay: data.hourly.is_day ? Boolean(data.hourly.is_day[i]) : true
        });
      }

      const dailyTimes: string[] = Array.isArray(data.daily.time) ? data.daily.time : [];
      const dailyPoints: DailyForecastPoint[] = dailyTimes.slice(0, 5).map((dateStr, idx) => {
        const dObj = new Date(`${dateStr}T12:00:00`);
        const dayName =
          idx === 0
            ? 'Today'
            : dObj.toLocaleDateString('en-US', { weekday: 'short' });
        const dateLabel = dObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        return {
          dateIso: dateStr,
          dayName,
          dateLabel,
          weatherCode: Number(data.daily.weather_code?.[idx] ?? 0),
          tempMaxC: Number(data.daily.temperature_2m_max?.[idx] ?? 0),
          tempMinC: Number(data.daily.temperature_2m_min?.[idx] ?? 0),
          precipProbMax: Number(data.daily.precipitation_probability_max?.[idx] ?? 0),
          uvIndexMax: Number(data.daily.uv_index_max?.[idx] ?? 0),
          sunrise: formatShortTime(data.daily.sunrise?.[idx]),
          sunset: formatShortTime(data.daily.sunset?.[idx])
        };
      });

      const currentPrecipProb =
        hourlyPoints[0]?.precipProb ??
        dailyPoints[0]?.precipProbMax ??
        0;

      setWeather({
        location: loc,
        fetchedAt: new Date(),
        current: {
          tempC: Number(data.current.temperature_2m ?? 0),
          feelsLikeC: Number(data.current.apparent_temperature ?? data.current.temperature_2m ?? 0),
          humidity: Number(data.current.relative_humidity_2m ?? 0),
          windSpeedKmh: Number(data.current.wind_speed_10m ?? 0),
          uvIndex: Number(data.current.uv_index ?? dailyPoints[0]?.uvIndexMax ?? 0),
          precipProb: currentPrecipProb,
          weatherCode: Number(data.current.weather_code ?? 0),
          isDay: data.current.is_day !== undefined ? Boolean(data.current.is_day) : true,
          highC: dailyPoints[0]?.tempMaxC ?? Number(data.current.temperature_2m ?? 0),
          lowC: dailyPoints[0]?.tempMinC ?? Number(data.current.temperature_2m ?? 0),
          sunrise: dailyPoints[0]?.sunrise ?? '--:--',
          sunset: dailyPoints[0]?.sunset ?? '--:--'
        },
        hourly: hourlyPoints,
        daily: dailyPoints
      });

      try {
        localStorage.setItem('dmm_weather_location', JSON.stringify(loc));
      } catch {
        // ignore storage errors
      }
    } catch (err: any) {
      console.error('Live weather fetch failed:', err);
      setApiError(err?.message || 'Unable to load live weather telemetry right now.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchForecastForLocation(activeLocation, true);
  }, [activeLocation, fetchForecastForLocation]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchForecastForLocation(activeLocation, false);
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchInput.trim();
    if (!query) return;

    setIsSearching(true);
    setApiError(null);
    setUnavailableLocationQuery(null);

    try {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`
      );
      if (!geoRes.ok) {
        throw new Error('Location lookup service is temporarily unavailable.');
      }
      const geoData = await geoRes.json();
      const first = Array.isArray(geoData?.results) ? geoData.results[0] : null;

      if (!first) {
        setUnavailableLocationQuery(query);
        setIsSearching(false);
        return;
      }

      const resolved: GeoLocation = {
        name: first.name,
        region: first.admin1 || undefined,
        country: first.country || undefined,
        latitude: first.latitude,
        longitude: first.longitude
      };

      setActiveLocation(resolved);
      setSearchInput('');
    } catch (err: any) {
      setApiError(err?.message || 'Failed to search location.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setApiError('Geolocation is not supported by this browser.');
      return;
    }
    setIsLocating(true);
    setApiError(null);
    setUnavailableLocationQuery(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        let resolvedName = 'Current Location';
        let resolvedRegion: string | undefined;
        let resolvedCountry: string | undefined;

        try {
          const revRes = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`
          );
          if (revRes.ok) {
            const revData = await revRes.json();
            const addr = revData?.address || {};
            resolvedName = addr.city || addr.town || addr.municipality || addr.village || addr.county || 'Current Location';
            resolvedRegion = addr.state || addr.region;
            resolvedCountry = addr.country;
          }
        } catch {
          // Graceful coordinate fallback
        }

        setActiveLocation({
          name: resolvedName,
          region: resolvedRegion,
          country: resolvedCountry,
          latitude: lat,
          longitude: lon
        });
        setIsLocating(false);
      },
      (geoErr) => {
        setIsLocating(false);
        setApiError(geoErr.message || 'Location permission was denied or unavailable.');
      },
      { timeout: 10000 }
    );
  };

  const currentDecoded = weather
    ? decodeWmoWeather(weather.current.weatherCode, weather.current.isDay)
    : null;
  const uvMeta = weather ? getUvCategory(weather.current.uvIndex) : null;

  // Weekly min/max range for proportional temperature bar on 5-day forecast
  const weeklyMin = weather ? Math.min(...weather.daily.map((d) => d.tempMinC)) : 0;
  const weeklyMax = weather ? Math.max(...weather.daily.map((d) => d.tempMaxC)) : 40;
  const weeklySpan = Math.max(1, weeklyMax - weeklyMin);

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5 font-['Montserrat',sans-serif] text-slate-900 dark:text-slate-50">
      {/* Header & Location Search Bar */}
      <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800/50 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <CloudSun size={22} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Weather
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Live meteorological conditions, hourly tracking, UV index, and 5-day forecast.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search Form */}
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 sm:flex-initial">
              <div className="relative flex-1 sm:w-64">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search city or province..."
                  className="w-full h-9 pl-9 pr-8 text-xs font-medium bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-[#1E293B] rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/40"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    aria-label="Clear location search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={isSearching || !searchInput.trim()}
                className="h-9 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
              >
                {isSearching ? 'Searching...' : 'Search'}
              </button>
            </form>

            {/* Geolocation Button */}
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={isLocating}
              title="Detect current location"
              aria-label="Detect current location"
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
            >
              <MapPin size={16} className={isLocating ? 'animate-pulse text-blue-500' : ''} />
            </button>

            {/* Temperature Unit Switcher */}
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-slate-900/70 p-0.5">
              {(['C', 'F'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  className={`px-2.5 h-8 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    unit === u
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  °{u}
                </button>
              ))}
            </div>

            {/* Refresh Icon Button */}
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing || loading}
              title="Refresh weather data"
              aria-label="Refresh weather data"
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* Quick Cities Switcher */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-[#1E293B]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
            Quick Locations:
          </span>
          {DEFAULT_LOCATIONS.map((city) => {
            const isSelected = activeLocation.name.toLowerCase() === city.name.toLowerCase();
            return (
              <button
                key={city.name}
                type="button"
                onClick={() => {
                  setUnavailableLocationQuery(null);
                  setActiveLocation(city);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                    : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-[#1E293B] text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {city.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Unavailable Location Banner */}
      {unavailableLocationQuery && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <MapPinOff size={22} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Location &ldquo;{unavailableLocationQuery}&rdquo; is unavailable
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                We could not find weather coordinates matching that query. Check the spelling or choose a city above.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setUnavailableLocationQuery(null)}
            className="self-start sm:self-auto px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          <div className="lg:col-span-1 h-64 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl p-6" />
          <div className="lg:col-span-2 h-64 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl p-6" />
          <div className="md:col-span-2 lg:col-span-3 h-40 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl p-6" />
        </div>
      ) : apiError && !weather ? (
        <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#1E293B] rounded-2xl p-10 text-center space-y-3">
          <AlertTriangle size={36} className="mx-auto text-rose-500" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Live Weather Data Unavailable
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {apiError}
          </p>
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            <RefreshCw size={14} />
            <span>Retry Fetch</span>
          </button>
        </div>
      ) : weather && currentDecoded ? (
        <>
          {apiError && (
            <div className="px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2">
              <span>{apiError}</span>
              <button
                type="button"
                onClick={handleRefresh}
                className="font-bold underline cursor-pointer shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {/* Primary Bento Row: 1 col mobile -> 2 col tablet -> 3 col desktop */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* Current Conditions Hero Card */}
            <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-6 shadow-xs flex flex-col justify-between space-y-5">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
                    <MapPin size={14} />
                    <span>Current Location</span>
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    Updated {weather.fetchedAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white leading-tight">
                  {weather.location.name}
                </h2>
                {(weather.location.region || weather.location.country) && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {[weather.location.region, weather.location.country].filter(Boolean).join(', ')}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-4 py-2">
                <div>
                  <div className="text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
                    {formatTemp(weather.current.tempC)}
                  </div>
                  <div className="text-sm font-semibold text-slate-700 dark:text-slate-200 mt-1.5">
                    {currentDecoded.label}
                  </div>
                </div>
                <div className="w-20 h-20 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-[#1E293B] flex items-center justify-center shrink-0">
                  {currentDecoded.largeIcon}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-[#1E293B] flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 tabular-nums">
                  <Thermometer size={14} className="text-slate-400" />
                  <span>Feels like <strong>{formatTemp(weather.current.feelsLikeC)}</strong></span>
                </div>
                <div className="flex items-center gap-3 tabular-nums font-semibold">
                  <span className="inline-flex items-center gap-0.5 text-rose-600 dark:text-rose-400">
                    <ArrowUp size={13} />
                    {formatTemp(weather.current.highC)}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-sky-600 dark:text-sky-400">
                    <ArrowDown size={13} />
                    {formatTemp(weather.current.lowC)}
                  </span>
                </div>
              </div>
            </div>

            {/* Atmospheric Metrics Grid (Desktop: spans 2 cols, Tablet: 2nd col / full width below) */}
            <div className="md:col-span-1 lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {/* Daily High / Low */}
              <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-4 shadow-xs flex flex-col justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <Thermometer size={15} className="text-rose-500" />
                  <span>High / Low</span>
                </div>
                <div className="mt-3">
                  <div className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatTemp(weather.current.highC)} / {formatTemp(weather.current.lowC)}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Daily temperature range
                  </p>
                </div>
              </div>

              {/* Humidity */}
              <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-4 shadow-xs flex flex-col justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <Droplets size={15} className="text-sky-500" />
                  <span>Humidity</span>
                </div>
                <div className="mt-3">
                  <div className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {Math.round(weather.current.humidity)}%
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {weather.current.humidity >= 75 ? 'Humid conditions' : weather.current.humidity >= 45 ? 'Comfortable moisture' : 'Dry air'}
                  </p>
                </div>
              </div>

              {/* Wind Speed */}
              <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-4 shadow-xs flex flex-col justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <Wind size={15} className="text-teal-500" />
                  <span>Wind Speed</span>
                </div>
                <div className="mt-3">
                  <div className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {Math.round(weather.current.windSpeedKmh)} km/h
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {weather.current.windSpeedKmh >= 30 ? 'Breezy / gusty' : 'Light surface breeze'}
                  </p>
                </div>
              </div>

              {/* UV Index */}
              <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-4 shadow-xs flex flex-col justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <ShieldAlert size={15} className="text-amber-500" />
                  <span>UV Index</span>
                </div>
                <div className="mt-3">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                      {weather.current.uvIndex.toFixed(1)}
                    </span>
                    <span className={`text-xs font-bold ${uvMeta?.colorClass}`}>
                      {uvMeta?.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Peak UV today: {(weather.daily[0]?.uvIndexMax ?? weather.current.uvIndex).toFixed(1)}
                  </p>
                </div>
              </div>

              {/* Chance of Rain */}
              <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-4 shadow-xs flex flex-col justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <Umbrella size={15} className="text-blue-500" />
                  <span>Chance of Rain</span>
                </div>
                <div className="mt-3">
                  <div className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {Math.round(weather.current.precipProb)}%
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Daily peak: {Math.round(weather.daily[0]?.precipProbMax ?? weather.current.precipProb)}%
                  </p>
                </div>
              </div>

              {/* Sunrise & Sunset */}
              <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-4 shadow-xs flex flex-col justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <Sunrise size={15} className="text-orange-500" />
                  <span>Sunrise &amp; Sunset</span>
                </div>
                <div className="mt-3 space-y-1.5 tabular-nums">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Sunrise size={13} className="text-amber-500" />
                      Sunrise
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">{weather.current.sunrise}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Sunset size={13} className="text-orange-500" />
                      Sunset
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">{weather.current.sunset}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Hourly Forecast Strip */}
          <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Clock size={16} className="text-blue-600 dark:text-blue-400" />
                <span>Hourly Forecast</span>
              </h2>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Next 24 Hours
              </span>
            </div>

            <div className="flex items-stretch gap-2.5 overflow-x-auto pb-2">
              {weather.hourly.map((pt, idx) => {
                const decoded = decodeWmoWeather(pt.weatherCode, pt.isDay);
                return (
                  <div
                    key={pt.timeIso}
                    className={`min-w-[82px] px-3 py-3 rounded-xl border text-center flex flex-col items-center justify-between gap-2 shrink-0 ${
                      idx === 0
                        ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800/70'
                        : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200/80 dark:border-[#1E293B]'
                    }`}
                  >
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                      {pt.hourLabel}
                    </span>
                    <div className="my-0.5">{decoded.icon}</div>
                    <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatTemp(pt.tempC)}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-blue-600 dark:text-blue-400 tabular-nums">
                      <Droplets size={10} />
                      {Math.round(pt.precipProb)}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5-Day Forecast */}
          <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CloudSun size={16} className="text-sky-600 dark:text-sky-400" />
                <span>5-Day Forecast</span>
              </h2>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Daily Temperature &amp; Rain Outlook
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-[#1E293B]">
              {weather.daily.map((day) => {
                const decoded = decodeWmoWeather(day.weatherCode, true);
                const leftPct = ((day.tempMinC - weeklyMin) / weeklySpan) * 100;
                const widthPct = Math.max(8, ((day.tempMaxC - day.tempMinC) / weeklySpan) * 100);

                return (
                  <div
                    key={day.dateIso}
                    className="py-3.5 grid grid-cols-2 md:grid-cols-12 items-center gap-3"
                  >
                    {/* Day & Date */}
                    <div className="md:col-span-3">
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {day.dayName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {day.dateLabel}
                      </div>
                    </div>

                    {/* Condition & Rain Chance */}
                    <div className="md:col-span-4 flex items-center justify-end md:justify-start gap-2.5">
                      {decoded.icon}
                      <div className="text-right md:text-left">
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {decoded.label}
                        </div>
                        <div className="text-[11px] text-blue-600 dark:text-blue-400 font-medium tabular-nums inline-flex items-center gap-1">
                          <Umbrella size={11} />
                          <span>{Math.round(day.precipProbMax)}% rain</span>
                        </div>
                      </div>
                    </div>

                    {/* Range Bar + Low/High */}
                    <div className="col-span-2 md:col-span-5 flex items-center gap-3 tabular-nums">
                      <span className="w-10 text-xs font-semibold text-slate-500 dark:text-slate-400 text-right">
                        {formatTemp(day.tempMinC)}
                      </span>
                      <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 relative overflow-hidden">
                        <div
                          className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-sky-400 via-amber-400 to-orange-500"
                          style={{
                            left: `${Math.max(0, Math.min(92, leftPct))}%`,
                            width: `${Math.min(100 - Math.max(0, leftPct), widthPct)}%`
                          }}
                        />
                      </div>
                      <span className="w-10 text-xs font-bold text-slate-900 dark:text-white">
                        {formatTemp(day.tempMaxC)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
};

export default WeatherSection;
