import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Cloud,
  CloudRain,
  CloudSun,
  Compass,
  Droplets,
  Eye,
  Moon,
  Navigation,
  PanelLeft,
  Plus,
  Search,
  Sparkles,
  Sun,
  Sunrise,
  Wind,
  X,
} from 'lucide-react';

type SkyAtmosphere = 'sunny' | 'coastal' | 'sunset' | 'rain' | 'night';
type WeatherIconKind = 'sun' | 'partly' | 'cloud' | 'rain' | 'moon' | 'sunset';

interface HourlySlot {
  label: string;
  icon: WeatherIconKind;
  tempF: number;
  precipChance?: number;
}

interface DailyForecast {
  day: string;
  icon: WeatherIconKind;
  precipChance?: number;
  lowF: number;
  highF: number;
}

interface CityWeather {
  id: string;
  name: string;
  subtitle: string;
  isMyLocation?: boolean;
  tempF: number;
  condition: string;
  highF: number;
  lowF: number;
  summary: string;
  atmosphere: SkyAtmosphere;
  uvIndex: number;
  uvLabel: string;
  uvAdvice: string;
  windMph: number;
  windGustMph: number;
  windDir: string;
  windDeg: number;
  humidity: number;
  dewPointF: number;
  visibilityMi: number;
  visibilityNote: string;
  aqi: number;
  aqiLabel: string;
  aqiNote: string;
  sunsetTime: string;
  sunriseTime: string;
  hourly: HourlySlot[];
  tenDay: DailyForecast[];
}

const ATMOSPHERE_STYLES: Record<SkyAtmosphere, { mainBg: string; cardBg: string }> = {
  sunny: {
    mainBg:
      'radial-gradient(circle at 75% 12%, rgba(255, 232, 145, 0.38), transparent 42%), linear-gradient(180deg, #1E78D6 0%, #3C9AE8 52%, #6AB8F7 100%)',
    cardBg: 'linear-gradient(135deg, #1D72CE 0%, #4BA3EC 100%)',
  },
  coastal: {
    mainBg:
      'radial-gradient(circle at 30% 18%, rgba(186, 230, 253, 0.30), transparent 48%), linear-gradient(180deg, #2B5E8E 0%, #4882B4 55%, #7AA7CC 100%)',
    cardBg: 'linear-gradient(135deg, #2C6294 0%, #598FB8 100%)',
  },
  sunset: {
    mainBg:
      'radial-gradient(circle at 70% 22%, rgba(251, 146, 60, 0.45), transparent 48%), linear-gradient(180deg, #2D2A6E 0%, #7C3E66 52%, #D97757 100%)',
    cardBg: 'linear-gradient(135deg, #352F78 0%, #B85D59 100%)',
  },
  rain: {
    mainBg:
      'radial-gradient(circle at 50% 10%, rgba(148, 163, 184, 0.22), transparent 50%), linear-gradient(180deg, #243242 0%, #37495C 55%, #4B6075 100%)',
    cardBg: 'linear-gradient(135deg, #263547 0%, #465B70 100%)',
  },
  night: {
    mainBg:
      'radial-gradient(circle at 78% 16%, rgba(129, 140, 248, 0.25), transparent 45%), linear-gradient(180deg, #090E24 0%, #141E42 54%, #1F2D5A 100%)',
    cardBg: 'linear-gradient(135deg, #0B122C 0%, #202F60 100%)',
  },
};

const INITIAL_CITIES: CityWeather[] = [
  {
    id: 'cupertino',
    name: 'Cupertino',
    subtitle: 'My Location',
    isMyLocation: true,
    tempF: 72,
    condition: 'Mostly Sunny',
    highF: 76,
    lowF: 54,
    summary: 'Sunny conditions will continue for the rest of the afternoon. Gentle breezes up to 8 mph.',
    atmosphere: 'sunny',
    uvIndex: 6,
    uvLabel: 'High',
    uvAdvice: 'Use sun protection until 4:30 PM.',
    windMph: 8,
    windGustMph: 14,
    windDir: 'WNW',
    windDeg: 295,
    humidity: 44,
    dewPointF: 49,
    visibilityMi: 10,
    visibilityNote: 'Perfectly clear view across Santa Clara Valley.',
    aqi: 24,
    aqiLabel: 'Good',
    aqiNote: 'Air quality index is 24, which is similar to yesterday at about this time.',
    sunsetTime: '5:04 PM',
    sunriseTime: '7:02 AM',
    hourly: [
      { label: 'Now', icon: 'sun', tempF: 72 },
      { label: '1 PM', icon: 'sun', tempF: 74 },
      { label: '2 PM', icon: 'sun', tempF: 76 },
      { label: '3 PM', icon: 'partly', tempF: 75 },
      { label: '4 PM', icon: 'partly', tempF: 72 },
      { label: '5:04PM', icon: 'sunset', tempF: 68 },
      { label: '6 PM', icon: 'moon', tempF: 64 },
      { label: '7 PM', icon: 'moon', tempF: 61 },
      { label: '8 PM', icon: 'moon', tempF: 58 },
    ],
    tenDay: [
      { day: 'Today', icon: 'sun', lowF: 54, highF: 76 },
      { day: 'Thu', icon: 'sun', lowF: 55, highF: 78 },
      { day: 'Fri', icon: 'partly', lowF: 52, highF: 73 },
      { day: 'Sat', icon: 'partly', lowF: 50, highF: 70 },
      { day: 'Sun', icon: 'sun', lowF: 53, highF: 75 },
      { day: 'Mon', icon: 'sun', lowF: 55, highF: 77 },
      { day: 'Tue', icon: 'cloud', lowF: 51, highF: 68 },
      { day: 'Wed', icon: 'rain', precipChance: 40, lowF: 49, highF: 64 },
      { day: 'Thu', icon: 'partly', lowF: 51, highF: 69 },
      { day: 'Fri', icon: 'sun', lowF: 54, highF: 74 },
    ],
  },
  {
    id: 'sf',
    name: 'San Francisco',
    subtitle: '12:42 PM',
    tempF: 64,
    condition: 'Partly Cloudy',
    highF: 67,
    lowF: 52,
    summary: 'Coastal marine breeze near the Golden Gate with sunny afternoon breaks.',
    atmosphere: 'coastal',
    uvIndex: 5,
    uvLabel: 'Moderate',
    uvAdvice: 'Moderate UV levels through mid-afternoon.',
    windMph: 15,
    windGustMph: 23,
    windDir: 'W',
    windDeg: 270,
    humidity: 68,
    dewPointF: 53,
    visibilityMi: 9,
    visibilityNote: 'Light coastal mist near Ocean Beach.',
    aqi: 19,
    aqiLabel: 'Good',
    aqiNote: 'Clean Pacific ocean breeze keeping air fresh.',
    sunsetTime: '5:03 PM',
    sunriseTime: '7:05 AM',
    hourly: [
      { label: 'Now', icon: 'partly', tempF: 64 },
      { label: '1 PM', icon: 'partly', tempF: 66 },
      { label: '2 PM', icon: 'sun', tempF: 67 },
      { label: '3 PM', icon: 'partly', tempF: 65 },
      { label: '4 PM', icon: 'cloud', tempF: 61 },
      { label: '5:03PM', icon: 'sunset', tempF: 58 },
      { label: '6 PM', icon: 'moon', tempF: 56 },
      { label: '7 PM', icon: 'moon', tempF: 54 },
    ],
    tenDay: [
      { day: 'Today', icon: 'partly', lowF: 52, highF: 67 },
      { day: 'Thu', icon: 'sun', lowF: 53, highF: 69 },
      { day: 'Fri', icon: 'partly', lowF: 51, highF: 65 },
      { day: 'Sat', icon: 'cloud', lowF: 50, highF: 62 },
      { day: 'Sun', icon: 'partly', lowF: 51, highF: 66 },
      { day: 'Mon', icon: 'sun', lowF: 53, highF: 68 },
      { day: 'Tue', icon: 'rain', precipChance: 50, lowF: 49, highF: 60 },
      { day: 'Wed', icon: 'rain', precipChance: 60, lowF: 48, highF: 59 },
      { day: 'Thu', icon: 'partly', lowF: 50, highF: 63 },
      { day: 'Fri', icon: 'sun', lowF: 52, highF: 66 },
    ],
  },
  {
    id: 'nyc',
    name: 'New York',
    subtitle: '3:42 PM',
    tempF: 58,
    condition: 'Golden Sunset',
    highF: 61,
    lowF: 46,
    summary: 'Clear autumn-winter transition sky as golden dusk settles over Manhattan.',
    atmosphere: 'sunset',
    uvIndex: 2,
    uvLabel: 'Low',
    uvAdvice: 'Low UV index for the remainder of the day.',
    windMph: 11,
    windGustMph: 18,
    windDir: 'NW',
    windDeg: 315,
    humidity: 51,
    dewPointF: 40,
    visibilityMi: 10,
    visibilityNote: 'Clear skyline views across Hudson & East River.',
    aqi: 32,
    aqiLabel: 'Good',
    aqiNote: 'Air quality is satisfactory throughout the metro area.',
    sunsetTime: '4:31 PM',
    sunriseTime: '7:01 AM',
    hourly: [
      { label: 'Now', icon: 'partly', tempF: 58 },
      { label: '4 PM', icon: 'sunset', tempF: 56 },
      { label: '5 PM', icon: 'moon', tempF: 53 },
      { label: '6 PM', icon: 'moon', tempF: 51 },
      { label: '7 PM', icon: 'moon', tempF: 49 },
      { label: '8 PM', icon: 'moon', tempF: 48 },
      { label: '9 PM', icon: 'moon', tempF: 47 },
    ],
    tenDay: [
      { day: 'Today', icon: 'partly', lowF: 46, highF: 61 },
      { day: 'Thu', icon: 'sun', lowF: 44, highF: 59 },
      { day: 'Fri', icon: 'cloud', lowF: 42, highF: 55 },
      { day: 'Sat', icon: 'rain', precipChance: 65, lowF: 41, highF: 53 },
      { day: 'Sun', icon: 'partly', lowF: 39, highF: 52 },
      { day: 'Mon', icon: 'sun', lowF: 41, highF: 56 },
      { day: 'Tue', icon: 'sun', lowF: 43, highF: 58 },
      { day: 'Wed', icon: 'partly', lowF: 44, highF: 57 },
      { day: 'Thu', icon: 'cloud', lowF: 40, highF: 52 },
      { day: 'Fri', icon: 'sun', lowF: 42, highF: 55 },
    ],
  },
  {
    id: 'london',
    name: 'London',
    subtitle: '8:42 PM',
    tempF: 52,
    condition: 'Light Rain',
    highF: 55,
    lowF: 44,
    summary: 'Passing light showers expected through midnight with mild southerly winds.',
    atmosphere: 'rain',
    uvIndex: 0,
    uvLabel: 'Low',
    uvAdvice: 'No UV protection required tonight.',
    windMph: 13,
    windGustMph: 21,
    windDir: 'SW',
    windDeg: 225,
    humidity: 84,
    dewPointF: 47,
    visibilityMi: 6,
    visibilityNote: 'Light drizzle reducing visibility slightly along the Thames.',
    aqi: 21,
    aqiLabel: 'Good',
    aqiNote: 'Rain showers keeping particulate levels very low.',
    sunsetTime: '3:56 PM',
    sunriseTime: '7:46 AM',
    hourly: [
      { label: 'Now', icon: 'rain', tempF: 52, precipChance: 70 },
      { label: '9 PM', icon: 'rain', tempF: 51, precipChance: 60 },
      { label: '10 PM', icon: 'rain', tempF: 50, precipChance: 50 },
      { label: '11 PM', icon: 'cloud', tempF: 48 },
      { label: '12 AM', icon: 'cloud', tempF: 47 },
      { label: '1 AM', icon: 'moon', tempF: 46 },
      { label: '2 AM', icon: 'moon', tempF: 45 },
    ],
    tenDay: [
      { day: 'Today', icon: 'rain', precipChance: 70, lowF: 44, highF: 55 },
      { day: 'Thu', icon: 'rain', precipChance: 55, lowF: 43, highF: 53 },
      { day: 'Fri', icon: 'cloud', lowF: 42, highF: 52 },
      { day: 'Sat', icon: 'partly', lowF: 41, highF: 54 },
      { day: 'Sun', icon: 'rain', precipChance: 60, lowF: 44, highF: 55 },
      { day: 'Mon', icon: 'partly', lowF: 40, highF: 51 },
      { day: 'Tue', icon: 'sun', lowF: 39, highF: 50 },
      { day: 'Wed', icon: 'cloud', lowF: 42, highF: 53 },
      { day: 'Thu', icon: 'rain', precipChance: 45, lowF: 43, highF: 54 },
      { day: 'Fri', icon: 'partly', lowF: 41, highF: 52 },
    ],
  },
  {
    id: 'tokyo',
    name: 'Tokyo',
    subtitle: '5:42 AM',
    tempF: 68,
    condition: 'Clear Night',
    highF: 71,
    lowF: 59,
    summary: 'Crisp starlit skies ahead of a calm, sunny morning across Tokyo Bay.',
    atmosphere: 'night',
    uvIndex: 0,
    uvLabel: 'Low',
    uvAdvice: 'UV index rises after 8:00 AM.',
    windMph: 6,
    windGustMph: 10,
    windDir: 'NNE',
    windDeg: 25,
    humidity: 52,
    dewPointF: 50,
    visibilityMi: 10,
    visibilityNote: 'Crystal-clear horizon toward Mount Fuji.',
    aqi: 27,
    aqiLabel: 'Good',
    aqiNote: 'Clean overnight air quality.',
    sunsetTime: '4:30 PM',
    sunriseTime: '6:34 AM',
    hourly: [
      { label: 'Now', icon: 'moon', tempF: 68 },
      { label: '6 AM', icon: 'moon', tempF: 66 },
      { label: '6:34AM', icon: 'sunset', tempF: 67 },
      { label: '8 AM', icon: 'sun', tempF: 69 },
      { label: '9 AM', icon: 'sun', tempF: 70 },
      { label: '10 AM', icon: 'sun', tempF: 71 },
      { label: '11 AM', icon: 'sun', tempF: 71 },
    ],
    tenDay: [
      { day: 'Today', icon: 'moon', lowF: 59, highF: 71 },
      { day: 'Thu', icon: 'sun', lowF: 58, highF: 72 },
      { day: 'Fri', icon: 'sun', lowF: 57, highF: 70 },
      { day: 'Sat', icon: 'partly', lowF: 56, highF: 68 },
      { day: 'Sun', icon: 'sun', lowF: 58, highF: 71 },
      { day: 'Mon', icon: 'partly', lowF: 55, highF: 67 },
      { day: 'Tue', icon: 'rain', precipChance: 45, lowF: 54, highF: 65 },
      { day: 'Wed', icon: 'sun', lowF: 56, highF: 69 },
      { day: 'Thu', icon: 'sun', lowF: 57, highF: 70 },
      { day: 'Fri', icon: 'partly', lowF: 56, highF: 68 },
    ],
  },
];

const EXTRA_CITY_CATALOG: CityWeather[] = [
  {
    ...INITIAL_CITIES[0],
    id: 'tahoe',
    name: 'Lake Tahoe',
    subtitle: '12:42 PM',
    isMyLocation: false,
    tempF: 48,
    condition: 'Crisp Alpine Sun',
    highF: 52,
    lowF: 29,
    summary: 'Crystal clear Sierra Nevada skies with 74-foot alpine lake visibility.',
    atmosphere: 'sunny',
  },
  {
    ...INITIAL_CITIES[2],
    id: 'paris',
    name: 'Paris',
    subtitle: '9:42 PM',
    tempF: 54,
    condition: 'Evening Glow',
    highF: 57,
    lowF: 45,
    atmosphere: 'sunset',
  },
  {
    ...INITIAL_CITIES[4],
    id: 'sydney',
    name: 'Sydney',
    subtitle: '7:42 AM',
    tempF: 75,
    condition: 'Sunny',
    highF: 79,
    lowF: 65,
    atmosphere: 'sunny',
  },
];

function renderWeatherIcon(kind: WeatherIconKind, size = 18): React.ReactNode {
  switch (kind) {
    case 'sun':
      return <Sun size={size} className="text-[#FFD60A] drop-shadow-xs" fill="#FFD60A" />;
    case 'partly':
      return <CloudSun size={size} className="text-[#FFD60A]" />;
    case 'cloud':
      return <Cloud size={size} className="text-white/90" fill="rgba(255,255,255,0.65)" />;
    case 'rain':
      return <CloudRain size={size} className="text-[#5AC8FA]" />;
    case 'sunset':
      return <Sunrise size={size} className="text-[#FF9F0A]" />;
    case 'moon':
      return <Moon size={size} className="text-sky-100" fill="rgba(224,242,254,0.85)" />;
  }
}

export const WeatherApp: React.FC = () => {
  const [cities, setCities] = useState<CityWeather[]>(INITIAL_CITIES);
  const [selectedCityId, setSelectedCityId] = useState<string>('cupertino');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [unit, setUnit] = useState<'F' | 'C'>('F');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const activeCity = useMemo(
    () => cities.find((c) => c.id === selectedCityId) ?? cities[0],
    [cities, selectedCityId]
  );

  const fmtTemp = (tempF: number): number =>
    unit === 'F' ? tempF : Math.round(((tempF - 32) * 5) / 9);

  const filteredExistingCities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return cities;
    return cities.filter(
      (c) => c.name.toLowerCase().includes(q) || c.condition.toLowerCase().includes(q)
    );
  }, [cities, searchQuery]);

  const addableSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const catalogMatches = EXTRA_CITY_CATALOG.filter(
      (cand) =>
        cand.name.toLowerCase().includes(q) &&
        !cities.some((existing) => existing.id === cand.id)
    );
    return catalogMatches;
  }, [cities, searchQuery]);

  const handleAddCustomCity = (cityObj?: CityWeather) => {
    if (cityObj) {
      setCities((prev) => [...prev, cityObj]);
      setSelectedCityId(cityObj.id);
      setSearchQuery('');
      return;
    }
    const clean = searchQuery.trim();
    if (!clean) return;
    const existing = cities.find((c) => c.name.toLowerCase() === clean.toLowerCase());
    if (existing) {
      setSelectedCityId(existing.id);
      setSearchQuery('');
      return;
    }
    const newId = `city-${Date.now()}`;
    const customCity: CityWeather = {
      ...INITIAL_CITIES[0],
      id: newId,
      name: clean,
      subtitle: 'Local Time',
      isMyLocation: false,
      tempF: 69,
      condition: 'Mostly Clear',
      highF: 73,
      lowF: 55,
      atmosphere: 'coastal',
    };
    setCities((prev) => [...prev, customCity]);
    setSelectedCityId(newId);
    setSearchQuery('');
  };

  // Compute global min/max across 10-day forecast for accurate temperature range bar scaling
  const tenDayBounds = useMemo(() => {
    const lows = activeCity.tenDay.map((d) => d.lowF);
    const highs = activeCity.tenDay.map((d) => d.highF);
    const min = Math.min(...lows);
    const max = Math.max(...highs);
    return { min, max, span: Math.max(1, max - min) };
  }, [activeCity.tenDay]);

  const sky = ATMOSPHERE_STYLES[activeCity.atmosphere];

  return (
    <div
      className="h-full w-full flex overflow-hidden text-white text-[13px] relative transition-all duration-500"
      style={{ background: sky.mainBg }}
    >
      {/* Subtle Ambient Stars for Night or Rain Streaks for Rain */}
      {activeCity.atmosphere === 'night' && (
        <div
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              'radial-gradient(1.5px 1.5px at 18% 22%, #fff, transparent), radial-gradient(1px 1px at 42% 14%, #fff, transparent), radial-gradient(1.5px 1.5px at 66% 28%, #fff, transparent), radial-gradient(1px 1px at 84% 19%, #fff, transparent), radial-gradient(1.2px 1.2px at 55% 42%, #fff, transparent)',
          }}
        />
      )}

      {/* Collapsible Left City List Sidebar */}
      {sidebarOpen && (
        <aside className="w-[248px] m-2 mr-0 rounded-[14px] bg-black/22 backdrop-blur-2xl border border-white/18 p-2.5 flex flex-col gap-2.5 shrink-0 z-10">
          {/* Search / Add City Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAddCustomCity();
            }}
            className="h-[30px] px-2.5 rounded-[9px] bg-white/14 border border-white/16 flex items-center gap-1.5"
          >
            <Search size={13} className="text-white/70 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search or add city…"
              className="flex-1 bg-transparent outline-none text-[12px] placeholder:text-white/60 min-w-0"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-white/65 hover:text-white"
              >
                <X size={12} />
              </button>
            )}
          </form>

          {/* Search Add City Suggestions */}
          {searchQuery.trim() && (
            <div className="space-y-1">
              {addableSuggestions.map((sug) => (
                <button
                  key={sug.id}
                  type="button"
                  onClick={() => handleAddCustomCity(sug)}
                  className="w-full px-2.5 py-1.5 rounded-[9px] bg-white/15 hover:bg-white/25 flex items-center justify-between text-[12px] font-medium"
                >
                  <span>Add {sug.name}</span>
                  <Plus size={13} />
                </button>
              ))}
              {addableSuggestions.length === 0 &&
                !cities.some((c) => c.name.toLowerCase() === searchQuery.trim().toLowerCase()) && (
                  <button
                    type="button"
                    onClick={() => handleAddCustomCity()}
                    className="w-full px-2.5 py-1.5 rounded-[9px] bg-white/15 hover:bg-white/25 flex items-center justify-between text-[12px] font-medium"
                  >
                    <span className="truncate">Add “{searchQuery.trim()}”</span>
                    <Plus size={13} className="shrink-0" />
                  </button>
                )}
            </div>
          )}

          {/* City Cards List */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
            {filteredExistingCities.map((city) => {
              const selected = city.id === activeCity.id;
              const cardStyle = ATMOSPHERE_STYLES[city.atmosphere].cardBg;
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => setSelectedCityId(city.id)}
                  style={{ background: cardStyle }}
                  className={`w-full p-3 rounded-[13px] text-left transition relative overflow-hidden shadow-sm ${
                    selected
                      ? 'ring-2 ring-white/85 shadow-md'
                      : 'opacity-90 hover:opacity-100 border border-white/15'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-semibold text-[15px] leading-tight">{city.name}</div>
                      <div className="text-[10.5px] text-white/80 font-medium flex items-center gap-1 mt-0.5">
                        {city.isMyLocation && <Navigation size={9} fill="currentColor" />}
                        <span>{city.subtitle}</span>
                      </div>
                    </div>
                    <div className="text-[30px] font-light leading-none tabular-nums tracking-tight">
                      {fmtTemp(city.tempF)}°
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-white/85 font-medium mt-3">
                    <span>{city.condition}</span>
                    <span className="tabular-nums">
                      H:{fmtTemp(city.highF)}° L:{fmtTemp(city.lowF)}°
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      )}

      {/* Right Atmospheric Forecast Canvas */}
      <div className="flex-1 flex flex-col min-w-0 z-10">
        {/* Subtle Translucent Top Bar */}
        <header className="h-[42px] px-4 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title="Toggle City List"
            className="p-1.5 rounded-[8px] bg-white/12 hover:bg-white/20 transition"
          >
            <PanelLeft size={15} />
          </button>

          <div className="flex items-center gap-1 p-0.5 rounded-[8px] bg-black/20 border border-white/15 text-[11.5px] font-semibold">
            <button
              type="button"
              onClick={() => setUnit('F')}
              className={`px-2 py-0.5 rounded-[6px] transition ${
                unit === 'F' ? 'bg-white text-[#1C1C1E]' : 'text-white/75'
              }`}
            >
              °F
            </button>
            <button
              type="button"
              onClick={() => setUnit('C')}
              className={`px-2 py-0.5 rounded-[6px] transition ${
                unit === 'C' ? 'bg-white text-[#1C1C1E]' : 'text-white/75'
              }`}
            >
              °C
            </button>
          </div>
        </header>

        {/* Scrollable Weather Content */}
        <div className="flex-1 overflow-y-auto px-6 pb-8">
          <div className="max-w-[760px] mx-auto space-y-4">
            {/* Thin 64px Apple Temperature Hero Readout */}
            <div className="text-center py-4 drop-shadow-xs">
              {activeCity.isMyLocation && (
                <div className="text-[11px] uppercase tracking-widest font-semibold text-white/85 flex items-center justify-center gap-1 mb-0.5">
                  <Navigation size={10} fill="currentColor" /> My Location
                </div>
              )}
              <h1 className="text-[28px] font-normal tracking-tight leading-tight">
                {activeCity.name}
              </h1>
              <div className="text-[64px] font-extralight tracking-tight leading-none tabular-nums my-1">
                {fmtTemp(activeCity.tempF)}°
              </div>
              <div className="text-[16px] font-medium text-white/92">{activeCity.condition}</div>
              <div className="text-[14px] font-medium text-white/85 tabular-nums mt-0.5">
                H:{fmtTemp(activeCity.highF)}° &nbsp; L:{fmtTemp(activeCity.lowF)}°
              </div>
            </div>

            {/* Frosted Glass Hourly Forecast Ribbon */}
            <section className="rounded-[16px] bg-black/18 backdrop-blur-2xl border border-white/18 p-4 shadow-lg">
              <p className="text-[12.5px] text-white/90 pb-2.5 mb-3 border-b border-white/15 leading-snug">
                {activeCity.summary}
              </p>
              <div className="flex items-center justify-between gap-4 overflow-x-auto pb-1">
                <div className="hidden" aria-hidden="true">
                  <Clock size={12} />
                </div>
                {activeCity.hourly.map((slot) => (
                  <div
                    key={slot.label}
                    className="flex flex-col items-center gap-2 min-w-[52px] shrink-0"
                  >
                    <span className="text-[12px] font-semibold text-white/90">{slot.label}</span>
                    <div className="h-7 flex flex-col items-center justify-center">
                      {renderWeatherIcon(slot.icon, 20)}
                      {slot.precipChance && (
                        <span className="text-[10px] font-bold text-[#5AC8FA] leading-none mt-0.5">
                          {slot.precipChance}%
                        </span>
                      )}
                    </div>
                    <span className="text-[15px] font-medium tabular-nums">
                      {fmtTemp(slot.tempF)}°
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* 10-Day Forecast + Bento Cards Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* 10-Day Forecast with Color-Gradient Range Bars */}
              <section className="lg:col-span-6 rounded-[16px] bg-black/18 backdrop-blur-2xl border border-white/18 p-4 shadow-lg">
                <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-semibold text-white/65 pb-2 border-b border-white/15">
                  <Calendar size={12} />
                  <span>10-Day Forecast</span>
                </div>

                <div className="divide-y divide-white/12">
                  {activeCity.tenDay.map((dayRow, idx) => {
                    const leftPct =
                      ((dayRow.lowF - tenDayBounds.min) / tenDayBounds.span) * 100;
                    const widthPct = Math.max(
                      12,
                      ((dayRow.highF - dayRow.lowF) / tenDayBounds.span) * 100
                    );
                    const currentDotPct =
                      idx === 0
                        ? Math.min(
                            98,
                            Math.max(
                              2,
                              ((activeCity.tempF - tenDayBounds.min) / tenDayBounds.span) * 100
                            )
                          )
                        : null;

                    return (
                      <div
                        key={`${dayRow.day}-${idx}`}
                        className="py-2 flex items-center gap-2.5 text-[13.5px]"
                      >
                        <span className="w-12 font-semibold truncate">{dayRow.day}</span>

                        <div className="w-9 flex flex-col items-center justify-center shrink-0">
                          {renderWeatherIcon(dayRow.icon, 17)}
                          {dayRow.precipChance && (
                            <span className="text-[9.5px] font-bold text-[#5AC8FA] leading-none">
                              {dayRow.precipChance}%
                            </span>
                          )}
                        </div>

                        <span className="w-8 text-right text-white/65 tabular-nums font-medium">
                          {fmtTemp(dayRow.lowF)}°
                        </span>

                        {/* Apple Color-Gradient Temperature Range Track */}
                        <div className="flex-1 h-[5px] rounded-full bg-black/28 relative overflow-hidden">
                          <div
                            className="absolute top-0 bottom-0 rounded-full"
                            style={{
                              left: `${leftPct}%`,
                              width: `${widthPct}%`,
                              background:
                                'linear-gradient(90deg, #38BDF8 0%, #34D399 35%, #FACC15 70%, #FB923C 100%)',
                            }}
                          />
                          {currentDotPct !== null && (
                            <span
                              className="absolute top-1/2 -translate-y-1/2 -ml-1 w-2 h-2 rounded-full bg-white ring-2 ring-black/40"
                              style={{ left: `${currentDotPct}%` }}
                            />
                          )}
                        </div>

                        <span className="w-8 text-right tabular-nums font-medium">
                          {fmtTemp(dayRow.highF)}°
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Bento Metric Cards (UV Index, Wind, Humidity, Visibility, Air Quality, Sunset) */}
              <div className="lg:col-span-6 grid grid-cols-2 gap-3.5">
                {/* 1. UV Index */}
                <div className="rounded-[16px] bg-black/18 backdrop-blur-2xl border border-white/18 p-3.5 flex flex-col justify-between min-h-[144px]">
                  <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-semibold text-white/65">
                    <Sun size={12} /> UV Index
                  </div>
                  <div>
                    <div className="text-[28px] font-medium leading-tight tabular-nums">
                      {activeCity.uvIndex}
                    </div>
                    <div className="text-[14px] font-semibold">{activeCity.uvLabel}</div>
                    <div
                      className="h-1.5 rounded-full my-2 relative"
                      style={{
                        background:
                          'linear-gradient(90deg, #34C759 0%, #FFD60A 35%, #FF9500 65%, #FF3B30 85%, #AF52DE 100%)',
                      }}
                    >
                      <span
                        className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white shadow ring-2 ring-black/30"
                        style={{ left: `${Math.min(92, activeCity.uvIndex * 9)}%` }}
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-white/80 leading-snug">{activeCity.uvAdvice}</p>
                </div>

                {/* 2. Wind */}
                <div className="rounded-[16px] bg-black/18 backdrop-blur-2xl border border-white/18 p-3.5 flex flex-col justify-between min-h-[144px]">
                  <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-semibold text-white/65">
                    <Wind size={12} /> Wind
                  </div>
                  <div className="flex items-center justify-between gap-2 my-1">
                    <div className="space-y-1">
                      <div>
                        <span className="text-[24px] font-medium tabular-nums">
                          {activeCity.windMph}
                        </span>{' '}
                        <span className="text-[12px] text-white/75">mph {activeCity.windDir}</span>
                      </div>
                      <div className="text-[11.5px] text-white/75 border-t border-white/12 pt-1">
                        Gusts: <strong>{activeCity.windGustMph} mph</strong>
                      </div>
                    </div>

                    {/* Mini Compass Ring */}
                    <div className="w-14 h-14 rounded-full border border-white/30 flex items-center justify-center relative shrink-0 text-[9px] font-bold text-white/65">
                      <span className="absolute top-0.5">N</span>
                      <span className="absolute bottom-0.5">S</span>
                      <span className="absolute left-1">W</span>
                      <span className="absolute right-1">E</span>
                      <Compass
                        size={20}
                        className="text-white"
                        style={{ transform: `rotate(${activeCity.windDeg}deg)` }}
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-white/75">Steady {activeCity.windDir} flow</p>
                </div>

                {/* 3. Humidity */}
                <div className="rounded-[16px] bg-black/18 backdrop-blur-2xl border border-white/18 p-3.5 flex flex-col justify-between min-h-[136px]">
                  <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-semibold text-white/65">
                    <Droplets size={12} /> Humidity
                  </div>
                  <div className="text-[30px] font-medium tabular-nums">{activeCity.humidity}%</div>
                  <p className="text-[11.5px] text-white/80 leading-snug">
                    The dew point is {fmtTemp(activeCity.dewPointF)}° right now.
                  </p>
                </div>

                {/* 4. Visibility */}
                <div className="rounded-[16px] bg-black/18 backdrop-blur-2xl border border-white/18 p-3.5 flex flex-col justify-between min-h-[136px]">
                  <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-semibold text-white/65">
                    <Eye size={12} /> Visibility
                  </div>
                  <div className="text-[30px] font-medium tabular-nums">
                    {activeCity.visibilityMi} mi
                  </div>
                  <p className="text-[11.5px] text-white/80 leading-snug">
                    {activeCity.visibilityNote}
                  </p>
                </div>

                {/* 5. Air Quality (Full 2-col Span Bento Card) */}
                <div className="col-span-2 rounded-[16px] bg-black/18 backdrop-blur-2xl border border-white/18 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-semibold text-white/65">
                      <Sparkles size={12} /> Air Quality
                    </div>
                    <span className="text-[11.5px] text-white/75">
                      Sunrise {activeCity.sunriseTime} • Sunset {activeCity.sunsetTime}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-[26px] font-medium tabular-nums">{activeCity.aqi}</span>
                    <span className="text-[15px] font-semibold">— {activeCity.aqiLabel}</span>
                  </div>
                  <div
                    className="h-1.5 rounded-full relative"
                    style={{
                      background:
                        'linear-gradient(90deg, #34C759 0%, #FFD60A 32%, #FF9500 58%, #FF3B30 80%, #AF52DE 100%)',
                    }}
                  >
                    <span
                      className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white shadow ring-2 ring-black/30"
                      style={{ left: `${Math.min(95, Math.max(3, activeCity.aqi / 2))}%` }}
                    />
                  </div>
                  <p className="text-[11.5px] text-white/80 pt-0.5">{activeCity.aqiNote}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
