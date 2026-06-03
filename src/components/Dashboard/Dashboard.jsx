import { useState, useEffect, useCallback, useRef } from 'react';
import WeatherAnimation from '../WeatherAnimations/WeatherAnimations';
import WeatherCard from '../WeatherCard/WeatherCard';
import SectionHeader from '../SectionHeader/SectionHeader';
import { useInView } from '../../hooks/useAnimations';
import {
    fetchWeatherByCity,
    fetchWeatherByCoords,
    getUserLocation,
    getWeatherType,
    assessRiskLevel,
    getRecommendations,
    searchCities,
} from '../../services/weatherApi';
import './Dashboard.css';

/* --- SVG Icons (no emojis in metric labels) --- */
const icons = {
    temperature: (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
        </svg>
    ),
    humidity: (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
        </svg>
    ),
    wind: (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2" />
        </svg>
    ),
    pressure: (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
        </svg>
    ),
    risk: (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
    ),
    feelsLike: (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
    ),
    location: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
        </svg>
    ),
    search: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
    ),
    gps: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="4" />
            <line x1="1.05" y1="12" x2="7" y2="12" /><line x1="17.01" y1="12" x2="22.96" y2="12" />
            <line x1="12" y1="1.05" x2="12" y2="7" /><line x1="12" y1="17.01" x2="12" y2="22.96" />
        </svg>
    ),
    condition: (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
        </svg>
    ),
    shield: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
    ),
    precipitation: (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 13a4 4 0 0 1-8 0" />
            <path d="M8 17v4" />
            <path d="M12 15v6" />
            <path d="M16 17v4" />
            <path d="M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25" />
        </svg>
    ),
    uvIndex: (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
    ),
};

/* --- Weather background color map --- */
const weatherBgMap = {
    clear: 'linear-gradient(135deg, #fef9c3 0%, #fde68a 50%, #fbbf24 100%)',
    clouds: 'linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 50%, #94a3b8 100%)',
    rain: 'linear-gradient(135deg, #bfdbfe 0%, #93c5fd 50%, #60a5fa 100%)',
    drizzle: 'linear-gradient(135deg, #c7d2fe 0%, #a5b4fc 50%, #818cf8 100%)',
    thunderstorm: 'linear-gradient(135deg, #475569 0%, #334155 50%, #1e293b 100%)',
    snow: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 50%, #cbd5e1 100%)',
    fog: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 50%, #d1d5db 100%)',
};

const weatherTextColor = {
    clear: '#92400e',
    clouds: '#334155',
    rain: '#1e3a5f',
    drizzle: '#312e81',
    thunderstorm: '#e2e8f0',
    snow: '#475569',
    fog: '#4b5563',
};

export default function Dashboard() {
    const [city, setCity] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [weatherData, setWeatherData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [locating, setLocating] = useState(false);
    
    const wrapperRef = useRef(null);

    // Auto-search recommendations with 250ms debounce
    useEffect(() => {
        if (!city.trim() || city.trim().length < 2) {
            setSuggestions([]);
            return;
        }

        const debounceTimer = setTimeout(async () => {
            try {
                const results = await searchCities(city);
                setSuggestions(results);
            } catch (err) {
                console.error('Failed to retrieve suggestions', err);
            }
        }, 250);

        return () => clearTimeout(debounceTimer);
    }, [city]);

    // Close suggestions dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setShowSuggestions(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Load Delhi by default on mount
    useEffect(() => {
        const loadDefault = async () => {
            setLoading(true);
            try {
                const data = await fetchWeatherByCity('Delhi');
                setWeatherData(data);
                setCity('Delhi');
            } catch (err) {
                setError('Failed to load initial city data: ' + err.message);
            } finally {
                setLoading(false);
            }
        };
        loadDefault();
    }, []);

    // Derived state
    const weatherType = weatherData ? getWeatherType(weatherData.weather[0].id) : 'clear';
    const risk = weatherData ? assessRiskLevel(weatherData) : null;
    const recommendations = weatherData ? getRecommendations(weatherData) : [];

    const handleSearchSubmit = useCallback(async (e) => {
        e?.preventDefault();
        if (!city.trim()) return;
        setLoading(true);
        setError('');
        setShowSuggestions(false);
        try {
            const data = await fetchWeatherByCity(city.trim());
            setWeatherData(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [city]);

    const handleSelectSuggestion = useCallback(async (s) => {
        setCity(s.name);
        setSuggestions([]);
        setShowSuggestions(false);
        setLoading(true);
        setError('');
        try {
            const data = await fetchWeatherByCoords(s.latitude, s.longitude, s.name, s.country);
            setWeatherData(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    const handleGPSDetect = useCallback(async () => {
        setLocating(true);
        setError('');
        setShowSuggestions(false);
        try {
            const { lat, lon } = await getUserLocation();
            setLoading(true);
            const data = await fetchWeatherByCoords(lat, lon);
            setWeatherData(data);
            setCity(data.name || '');
        } catch (err) {
            setError(err.message);
        } finally {
            setLocating(false);
            setLoading(false);
        }
    }, []);

    const bgStyle = weatherData ? weatherBgMap[weatherType] : 'linear-gradient(135deg, #f0f9ff, #e0f2fe, #bae6fd)';
    const textColor = weatherData ? weatherTextColor[weatherType] : '#1e3a5f';

    return (
        <div className="dashboard">
            {/* Weather Animation Banner */}
            <div className="dashboard__banner" style={{ background: bgStyle }}>
                <WeatherAnimation type={weatherType} />
                <div className="dashboard__banner-content" style={{ color: textColor }}>
                    {/* Location Search with Autocomplete suggestions */}
                    <div className="dashboard__search-area" ref={wrapperRef}>
                        <form className="dashboard__search-form" onSubmit={handleSearchSubmit}>
                            <div className="dashboard__search-input-wrap">
                                {icons.search}
                                <input
                                    id="city-search-input"
                                    type="text"
                                    className="dashboard__search-input"
                                    placeholder="Search city (e.g., Mumbai, Delhi, Chennai)..."
                                    value={city}
                                    onChange={(e) => {
                                        setCity(e.target.value);
                                        setShowSuggestions(true);
                                    }}
                                    onFocus={() => setShowSuggestions(true)}
                                    autoComplete="off"
                                />
                            </div>
                            <button type="submit" className="dashboard__search-btn" disabled={loading}>
                                {loading ? 'Searching...' : 'Search'}
                            </button>
                            <button
                                type="button"
                                className="dashboard__gps-btn"
                                onClick={handleGPSDetect}
                                disabled={locating}
                                title="Detect my location"
                            >
                                {icons.gps}
                                <span>{locating ? 'Detecting...' : 'My Location'}</span>
                            </button>
                        </form>

                        {/* Recommendations suggestions dropdown */}
                        {showSuggestions && suggestions.length > 0 && (
                            <ul className="dashboard__suggestions">
                                {suggestions.map((s) => (
                                    <li
                                        key={`${s.latitude}-${s.longitude}`}
                                        className="dashboard__suggestion-item"
                                        onClick={() => handleSelectSuggestion(s)}
                                    >
                                        <span className="suggestion-name">{s.name}</span>
                                        <span className="suggestion-meta">
                                            {s.admin1 ? `${s.admin1}, ` : ''}{s.country}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}

                        {error && (
                            <div className="dashboard__error">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                                </svg>
                                {error}
                            </div>
                        )}
                    </div>

                    {/* Current Weather Overview */}
                    {weatherData && (
                        <div className="dashboard__current">
                            <div className="dashboard__location">
                                {icons.location}
                                <span className="dashboard__city">{weatherData.name}</span>
                                {weatherData.sys?.country && (
                                    <span className="dashboard__country">{weatherData.sys.country}</span>
                                )}
                            </div>
                            <div className="dashboard__temp-main">
                                <span className="dashboard__temp-value">
                                    {Math.round(weatherData.main.temp)}
                                </span>
                                <span className="dashboard__temp-unit">C</span>
                            </div>
                            <div className="dashboard__condition">
                                {weatherData.weather[0].description.charAt(0).toUpperCase() +
                                    weatherData.weather[0].description.slice(1)}
                            </div>
                            <div className="dashboard__feels-like">
                                Feels like {Math.round(weatherData.main.feels_like)}C
                            </div>
                        </div>
                    )}

                    {!weatherData && !loading && (
                        <div className="dashboard__placeholder">
                            <h2 className="dashboard__placeholder-title">Weather Dashboard</h2>
                            <p className="dashboard__placeholder-text">
                                Search for a city or use GPS to get real-time weather data with live animations
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Metrics Section */}
            {weatherData && (
                <div className="dashboard__body">
                    <div className="container">
                        {/* Weather Metric Cards */}
                        <section className="dashboard__section">
                            <SectionHeader
                                tag="Live Data"
                                title="Weather Metrics"
                                description={`Current weather conditions in ${weatherData.name}, ${weatherData.sys?.country || ''}`}
                            />
                            <div className="dashboard__cards-grid">
                                <WeatherCard
                                    icon={icons.temperature}
                                    label="Temperature"
                                    value={Math.round(weatherData.main.temp)}
                                    unit="C"
                                    accentColor="#ef4444"
                                    index={0}
                                    subtitle={`Min ${Math.round(weatherData.main.temp_min)}C / Max ${Math.round(weatherData.main.temp_max)}C`}
                                />
                                <WeatherCard
                                    icon={icons.humidity}
                                    label="Humidity"
                                    value={weatherData.main.humidity}
                                    unit="%"
                                    accentColor="#3b82f6"
                                    index={1}
                                    subtitle={weatherData.main.humidity >= 70 ? 'High moisture level' : 'Comfortable range'}
                                />
                                <WeatherCard
                                    icon={icons.wind}
                                    label="Wind Speed"
                                    value={weatherData.wind.speed.toFixed(1)}
                                    unit="km/h"
                                    accentColor="#06b6d4"
                                    index={2}
                                    subtitle={`Gusts: ${weatherData.wind.gusts?.toFixed(1) || '0.0'} km/h | Dir: ${getWindDirection(weatherData.wind.deg)}`}
                                />
                                <WeatherCard
                                    icon={icons.precipitation}
                                    label="Precipitation"
                                    value={weatherData.precipitation?.toFixed(1) || 0.0}
                                    unit="mm"
                                    accentColor="#2563eb"
                                    index={3}
                                    subtitle={`Probability: ${weatherData.precipitationProbability || 0}%`}
                                />
                            </div>
                        </section>

                        {/* 7-Day Forecast Section */}
                        <section className="dashboard__section">
                            <SectionHeader
                                tag="7-Day Outlook"
                                title="7-Day Weather Forecast"
                                description="Extended forecast projections complete with daily temperatures and weather states."
                            />
                            <div className="dashboard__forecast-row">
                                {weatherData.daily.map((day, idx) => (
                                    <div key={idx} className="forecast-mini-card" style={{ animationDelay: `${idx * 0.05}s` }}>
                                        <span className="forecast-mini-card__day">{day.weekday}</span>
                                        <span className="forecast-mini-card__emoji">{day.emoji}</span>
                                        <div className="forecast-mini-card__temp">
                                            <span className="max">{day.temp_max}°C</span>
                                            <span className="min">{day.temp_min}°C</span>
                                        </div>
                                        <span className="forecast-mini-card__desc">{day.description}</span>
                                    </div>
                                ))}
                            </div>
                        </section>

                        {/* Additional Metrics */}
                        <section className="dashboard__section">
                            <div className="dashboard__cards-grid">
                                <WeatherCard
                                    icon={icons.feelsLike}
                                    label="Feels Like"
                                    value={Math.round(weatherData.main.feels_like)}
                                    unit="C"
                                    accentColor="#f59e0b"
                                    index={4}
                                    subtitle={Math.round(weatherData.main.feels_like) >= 38 ? 'High heat index' : 'Stable thermal range'}
                                />
                                <WeatherCard
                                    icon={icons.pressure}
                                    label="Pressure"
                                    value={weatherData.main.pressure}
                                    unit="hPa"
                                    accentColor="#8b5cf6"
                                    index={5}
                                    subtitle={weatherData.main.pressure < 1010 ? 'Low pressure system' : 'High pressure system'}
                                />
                                <WeatherCard
                                    icon={icons.uvIndex}
                                    label="UV Index"
                                    value={weatherData.uvIndex?.toFixed(1) || '0.0'}
                                    unit=""
                                    accentColor="#ea580c"
                                    index={6}
                                    subtitle={`UV Level: ${weatherData.uvIndex >= 8 ? 'Very High' : weatherData.uvIndex >= 6 ? 'High' : weatherData.uvIndex >= 3 ? 'Moderate' : 'Low'}`}
                                />
                                <WeatherCard
                                    icon={icons.risk}
                                    label="Risk Level"
                                    value={risk.level}
                                    unit=""
                                    accentColor={risk.color}
                                    index={7}
                                    subtitle={`Score: ${risk.score}/10`}
                                />
                            </div>
                        </section>

                        {/* Risk Details */}
                        {risk.risks.length > 0 && (
                            <section className="dashboard__section">
                                <RiskDetails risk={risk} />
                            </section>
                        )}

                        {/* Recommendations */}
                        <section className="dashboard__section">
                            <SectionHeader
                                tag="Safety"
                                title="Citizen Recommendations"
                                description="Personalized safety and sustainability guidance based on current conditions"
                            />
                            <div className="dashboard__recommendations-grid">
                                {recommendations.map((rec, i) => (
                                    <RecommendationCard key={i} title={rec.title} text={rec.text} index={i} />
                                ))}
                            </div>
                        </section>
                    </div>
                </div>
            )}
        </div>
    );
}

/* --- Risk Details Sub-Component --- */
function RiskDetails({ risk }) {
    const [ref, isInView] = useInView();

    return (
        <div ref={ref} className={`risk-details ${isInView ? 'visible' : ''}`}>
            <div className="risk-details__header">
                <div className="risk-details__level" style={{ background: risk.color }}>
                    {risk.level} Risk
                </div>
                <span className="risk-details__score">Risk Score: {risk.score}/10</span>
            </div>
            <div className="risk-details__items">
                {risk.risks.map((r, i) => (
                    <div key={i} className="risk-details__item">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={risk.color} strokeWidth="2">
                            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                            <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
                        </svg>
                        <span>{r}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

/* --- Recommendation Card Sub-Component --- */
function RecommendationCard({ title, text, index }) {
    const [ref, isInView] = useInView();
    const [isHovered, setIsHovered] = useState(false);

    return (
        <div
            ref={ref}
            className={`rec-card ${isInView ? 'visible' : ''} ${isHovered ? 'hovered' : ''}`}
            style={{ animationDelay: `${index * 0.08}s` }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <div className="rec-card__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
            </div>
            <div className="rec-card__content">
                <h4 className="rec-card__title">{title}</h4>
                <p className="rec-card__text">{text}</p>
            </div>
        </div>
    );
}

/* --- Utility --- */
function getWindDirection(deg) {
    const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return dirs[Math.round(deg / 22.5) % 16];
}
