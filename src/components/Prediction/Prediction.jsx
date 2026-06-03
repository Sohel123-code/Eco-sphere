import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import WeatherAnimation from '../WeatherAnimations/WeatherAnimations';
import SectionHeader from '../SectionHeader/SectionHeader';
import { useInView } from '../../hooks/useAnimations';
import {
    fetchWeatherByCity,
    fetchWeatherByCoords,
    getUserLocation,
    getWeatherType,
    assessRiskLevel,
    searchCities,
} from '../../services/weatherApi';
import './Prediction.css';

/* --- SVG Icons --- */
const icons = {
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
    humidity: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
        </svg>
    ),
    wind: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2" />
        </svg>
    ),
    agent: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="10" rx="2" />
            <circle cx="12" cy="5" r="2" />
            <path d="M12 7v4M8 16h.01M16 16h.01" />
        </svg>
    ),
};

const weatherBgs = {
    clear: 'linear-gradient(135deg, #fef9c3 0%, #fde68a 50%, #fbbf24 100%)',
    clouds: 'linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 50%, #94a3b8 100%)',
    rain: 'linear-gradient(135deg, #bfdbfe 0%, #93c5fd 50%, #60a5fa 100%)',
    drizzle: 'linear-gradient(135deg, #c7d2fe 0%, #a5b4fc 50%, #818cf8 100%)',
    thunderstorm: 'linear-gradient(135deg, #475569 0%, #334155 50%, #1e293b 100%)',
    snow: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 50%, #cbd5e1 100%)',
    fog: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 50%, #d1d5db 100%)',
};

const weatherTextColors = {
    clear: '#92400e',
    clouds: '#334155',
    rain: '#1e3a5f',
    drizzle: '#312e81',
    thunderstorm: '#e2e8f0',
    snow: '#475569',
    fog: '#4b5563',
};

export default function Prediction() {
    const [city, setCity] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [forecastData, setForecastData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [locating, setLocating] = useState(false);
    const [selectedDayIdx, setSelectedDayIdx] = useState(0);
    const [hoveredPoint, setHoveredPoint] = useState(null);

    const wrapperRef = useRef(null);

    // Auto-search recommendations with debounce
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

    // Load initial city (Delhi) on mount if none loaded
    useEffect(() => {
        if (!forecastData) {
            setLoading(true);
            fetchWeatherByCity('Delhi')
                .then(data => {
                    setForecastData(data);
                    setCity('Delhi');
                })
                .catch(err => {
                    setError('Could not fetch default forecast: ' + err.message);
                })
                .finally(() => {
                    setLoading(false);
                });
        }
    }, [forecastData]);

    // Group 3-hour intervals into 5 distinct days
    const groupedDays = useMemo(() => {
        if (!forecastData) return [];
        const daysMap = {};
        forecastData.list.forEach((item) => {
            const dateStr = item.dt_txt.split(' ')[0];
            if (!daysMap[dateStr]) {
                daysMap[dateStr] = [];
            }
            daysMap[dateStr].push(item);
        });

        return Object.keys(daysMap).slice(0, 5).map((dateStr) => {
            const list = daysMap[dateStr];
            let maxTemp = -999;
            let minTemp = 999;
            let totalHumidity = 0;
            const weatherFreq = {};

            list.forEach((item) => {
                if (item.main.temp_max > maxTemp) maxTemp = item.main.temp_max;
                if (item.main.temp_min < minTemp) minTemp = item.main.temp_min;
                totalHumidity += item.main.humidity;

                const type = getWeatherType(item.weather[0].id);
                weatherFreq[type] = (weatherFreq[type] || 0) + 1;
            });

            // Find most frequent weather condition
            let primaryWeather = 'clear';
            let maxFreq = 0;
            Object.keys(weatherFreq).forEach((type) => {
                if (weatherFreq[type] > maxFreq) {
                    maxFreq = weatherFreq[type];
                    primaryWeather = type;
                }
            });

            // Use middle description of day
            const middleIdx = Math.floor(list.length / 2);
            const description = list[middleIdx]?.weather[0].description || list[0].weather[0].description;
            const mainName = list[middleIdx]?.weather[0].main || list[0].weather[0].main;

            const date = new Date(dateStr);
            const weekday = date.toLocaleDateString('en-IN', { weekday: 'short' });
            const dayMonth = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

            // Assess risks based on middle element (or aggregate)
            const riskAssessment = assessRiskLevel(list[middleIdx]);

            return {
                dateStr,
                weekday,
                dayMonth,
                maxTemp,
                minTemp,
                avgHumidity: Math.round(totalHumidity / list.length),
                primaryWeather,
                description,
                mainName,
                risk: riskAssessment,
                hours: list.map(h => ({
                    time: h.dt_txt.split(' ')[1].substring(0, 5),
                    temp: h.main.temp,
                    humidity: h.main.humidity,
                    wind: h.wind.speed,
                    precipitation: h.precipitation || 0,
                    precipitationProbability: h.precipitation_probability || 0,
                    uvIndex: h.uv_index || 0,
                    description: h.weather[0].description,
                    type: getWeatherType(h.weather[0].id)
                }))
            };
        });
    }, [forecastData]);

    const handleSearch = useCallback(async (e) => {
        e?.preventDefault();
        if (!city.trim()) return;
        setLoading(true);
        setError('');
        setShowSuggestions(false);
        try {
            const data = await fetchWeatherByCity(city.trim());
            setForecastData(data);
            setSelectedDayIdx(0);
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
            setForecastData(data);
            setSelectedDayIdx(0);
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
            setForecastData(data);
            setCity(data.name || '');
            setSelectedDayIdx(0);
        } catch (err) {
            setError(err.message);
        } finally {
            setLocating(false);
            setLoading(false);
        }
    }, []);

    const selectedDay = groupedDays[selectedDayIdx];
    const bannerWeatherType = selectedDay?.primaryWeather || 'clear';
    const bgStyle = selectedDay ? weatherBgs[bannerWeatherType] : 'linear-gradient(135deg, #f0f9ff, #e0f2fe, #bae6fd)';
    const textColor = selectedDay ? weatherTextColors[bannerWeatherType] : '#1e3a5f';

    // Agent Forecast Commentary
    const agentCommentary = useMemo(() => {
        if (!selectedDay) return '';
        const tempDiff = Math.round(selectedDay.maxTemp - selectedDay.minTemp);
        const cityText = forecastData?.name || 'the city';

        let analysis = `Based on current meteorological indices for ${cityText}, the **Climate Prediction Agent** reports a diurnal temperature variation of ${tempDiff}°C on ${selectedDay.dayMonth}. `;

        if (selectedDay.primaryWeather === 'rain' || selectedDay.primaryWeather === 'thunderstorm') {
            analysis += `We project persistent low-pressure troughs triggers, resulting in heavy convective precipitation. Wind vectors suggest relative instability with gusts up to ${Math.max(...selectedDay.hours.map(h => h.wind))} km/h. Citizen advisory status: Elevated precautions advised for waterlogging and power disruptions.`;
        } else if (selectedDay.maxTemp >= 40) {
            analysis += `An intense solar radiation surge will trigger severe heatwave alerts. Relative humidity is projected at ${selectedDay.avgHumidity}%, keeping the heat index exceptionally high. Risk Mitigation: We recommend curtailing thermal exposure between 12:00 and 15:00.`;
        } else if (selectedDay.primaryWeather === 'clouds') {
            analysis += `Stratocumulus cloud deck configurations will restrict net solar radiation absorption, maintaining moderate conditions. Humidity levels remain comfortable at ${selectedDay.avgHumidity}%. This provides highly stable atmospheric conditions with negligible risk quotients.`;
        } else {
            analysis += `Anticyclonic circulation guarantees clear skies and maximum incoming solar radiation. Thermal comfort remains high, though UV indices will peak around solar noon. Recommended Action: Keep hydrated and apply sunscreen.`;
        }
        return analysis;
    }, [selectedDay, forecastData]);

    // Create SVG path points for selected day's hours
    const chartPoints = useMemo(() => {
        if (!selectedDay) return { tempPath: '', humPath: '', coords: [] };
        const width = 800;
        const height = 150;
        const paddingLeft = 50;
        const paddingRight = 50;
        const paddingTop = 30;
        const paddingBottom = 30;

        const hours = selectedDay.hours;
        if (hours.length === 0) return { tempPath: '', humPath: '', coords: [] };

        const temps = hours.map(h => h.temp);
        const hums = hours.map(h => h.humidity);

        const maxT = Math.max(...temps, 30);
        const minT = Math.min(...temps, 15);
        const tempRange = (maxT - minT) || 1;

        const coords = hours.map((h, i) => {
            const x = paddingLeft + (i / (hours.length - 1)) * (width - paddingLeft - paddingRight);
            const yTemp = height - paddingBottom - ((h.temp - minT) / tempRange) * (height - paddingTop - paddingBottom);
            const yHum = height - paddingBottom - (h.humidity / 100) * (height - paddingTop - paddingBottom);
            return {
                x, yTemp, yHum,
                temp: h.temp,
                humidity: h.humidity,
                wind: h.wind,
                precipitation: h.precipitation,
                precipitationProbability: h.precipitationProbability,
                uvIndex: h.uvIndex,
                time: h.time,
                type: h.type,
                desc: h.description
            };
        });

        // Path generators
        const tempPath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.yTemp}`).join(' ');
        const humPath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.yHum}`).join(' ');

        return { tempPath, humPath, coords };
    }, [selectedDay]);

    return (
        <div className="prediction">
            {/* Weather Banner Background */}
            <div className="prediction__banner" style={{ background: bgStyle }}>
                <WeatherAnimation type={bannerWeatherType} />
                <div className="prediction__banner-content" style={{ color: textColor }}>
                    {/* Search Panel with Autocomplete */}
                    <div className="prediction__search-area" ref={wrapperRef}>
                        <form className="prediction__search-form" onSubmit={handleSearch}>
                            <div className="prediction__search-input-wrap">
                                {icons.search}
                                <input
                                    id="city-forecast-input"
                                    type="text"
                                    className="prediction__search-input"
                                    placeholder="Search forecast (e.g., Kolkata, Jaipur, Chennai)..."
                                    value={city}
                                    onChange={(e) => {
                                        setCity(e.target.value);
                                        setShowSuggestions(true);
                                    }}
                                    onFocus={() => setShowSuggestions(true)}
                                    autoComplete="off"
                                />
                            </div>
                            <button type="submit" className="prediction__search-btn" disabled={loading}>
                                {loading ? 'Searching...' : 'Search'}
                            </button>
                            <button
                                type="button"
                                className="prediction__gps-btn"
                                onClick={handleGPSDetect}
                                disabled={locating}
                            >
                                {icons.gps}
                                <span>{locating ? 'Locating...' : 'My Location'}</span>
                            </button>
                        </form>

                        {/* Autocomplete suggestions dropdown */}
                        {showSuggestions && suggestions.length > 0 && (
                            <ul className="prediction__suggestions">
                                {suggestions.map((s) => (
                                    <li
                                        key={`${s.latitude}-${s.longitude}`}
                                        className="prediction__suggestion-item"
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

                        {error && <div className="prediction__error">{error}</div>}
                    </div>

                    {/* Quick City Status */}
                    {forecastData && (
                        <div className="prediction__city-overview">
                            <div className="prediction__city-name">
                                {icons.location}
                                <span>{forecastData.name}, {forecastData.sys?.country}</span>
                            </div>
                            <p className="prediction__city-coord">
                                Coordinates: {forecastData.coord?.lat?.toFixed(2)}°N, {forecastData.coord?.lon?.toFixed(2)}°E
                            </p>
                        </div>
                    )}
                </div>
            </div>


            {/* Main Body */}
            {forecastData && (
                <div className="prediction__body">
                    <div className="container">
                        <SectionHeader
                            tag="5-Day Outlook"
                            title="Interactive Weather Prediction"
                            description={`Comprehensive multi-day meteorological projection for ${forecastData.name}`}
                        />

                        {/* 5-Day Card Grid */}
                        <div className="prediction__cards">
                            {groupedDays.map((day, i) => (
                                <div
                                    key={day.dateStr}
                                    className={`prediction-card ${selectedDayIdx === i ? 'active' : ''}`}
                                    onClick={() => setSelectedDayIdx(i)}
                                >
                                    <div className="prediction-card__date">
                                        <span className="prediction-card__weekday">{day.weekday}</span>
                                        <span className="prediction-card__day">{day.dayMonth}</span>
                                    </div>
                                    <div className="prediction-card__icon-wrap">
                                        <WeatherMiniIcon type={day.primaryWeather} />
                                    </div>
                                    <div className="prediction-card__temp">
                                        <span className="prediction-card__temp-max">{Math.round(day.maxTemp)}°</span>
                                        <span className="prediction-card__temp-min">{Math.round(day.minTemp)}°</span>
                                    </div>
                                    <div className="prediction-card__desc">
                                        {day.description.charAt(0).toUpperCase() + day.description.slice(1)}
                                    </div>
                                    <div
                                        className="prediction-card__risk"
                                        style={{ color: day.risk.color, borderColor: day.risk.color }}
                                    >
                                        {day.risk.level} Risk
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Analysis Grid */}
                        {selectedDay && (
                            <div className="prediction__analysis-grid">
                                {/* Agent Commentary Card */}
                                <div className="agent-analysis-card">
                                    <div className="agent-analysis-card__header">
                                        <div className="agent-analysis-card__avatar">
                                            {icons.agent}
                                        </div>
                                        <div>
                                            <h4 className="agent-analysis-card__agent-name">Climate Prediction Agent</h4>
                                            <p className="agent-analysis-card__agent-role">Specialized Multi-Agent Framework</p>
                                        </div>
                                    </div>
                                    <div
                                        className="agent-analysis-card__body"
                                        dangerouslySetInnerHTML={{
                                            __html: agentCommentary
                                                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                                        }}
                                    />
                                    <div className="agent-analysis-card__metrics">
                                        <div className="agent-analysis-card__metric">
                                            {icons.humidity}
                                            <div>
                                                <span className="label">Avg Humidity</span>
                                                <span className="value">{selectedDay.avgHumidity}%</span>
                                            </div>
                                        </div>
                                        <div className="agent-analysis-card__metric">
                                            {icons.wind}
                                            <div>
                                                <span className="label">Max Wind</span>
                                                <span className="value">{Math.max(...selectedDay.hours.map(h => h.wind)).toFixed(1)} km/h</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Hourly Timeline Chart */}
                                <div className="timeline-chart-card">
                                    <h4 className="timeline-chart-card__title">
                                        Hourly Prognosis — {selectedDay.weekday}, {selectedDay.dayMonth}
                                    </h4>
                                    <p className="timeline-chart-card__subtitle">
                                        Hover over data points to review specific atmospheric values
                                    </p>

                                    <div className="chart-wrapper">
                                        <svg viewBox="0 0 800 170" width="100%" height="100%">
                                            <defs>
                                                <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="0%" stopColor="rgba(239, 68, 68, 0.25)" />
                                                    <stop offset="100%" stopColor="rgba(239, 68, 68, 0.0)" />
                                                </linearGradient>
                                                <linearGradient id="humGrad" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="0%" stopColor="rgba(59, 130, 246, 0.2)" />
                                                    <stop offset="100%" stopColor="rgba(59, 130, 246, 0.0)" />
                                                </linearGradient>
                                            </defs>

                                            {/* Gridlines */}
                                            <line x1="50" y1="30" x2="750" y2="30" stroke="var(--color-border-light)" strokeWidth="1" />
                                            <line x1="50" y1="80" x2="750" y2="80" stroke="var(--color-border-light)" strokeWidth="1" />
                                            <line x1="50" y1="130" x2="750" y2="130" stroke="var(--color-border-light)" strokeWidth="1" />

                                            {/* Humidity Area & Line */}
                                            <path
                                                d={`${chartPoints.humPath} L ${chartPoints.coords[chartPoints.coords.length-1]?.x} 130 L ${chartPoints.coords[0]?.x} 130 Z`}
                                                fill="url(#humGrad)"
                                            />
                                            <path
                                                d={chartPoints.humPath}
                                                fill="none"
                                                stroke="#3b82f6"
                                                strokeWidth="2"
                                                strokeDasharray="4 4"
                                                opacity="0.8"
                                            />

                                            {/* Temperature Area & Line */}
                                            <path
                                                d={`${chartPoints.tempPath} L ${chartPoints.coords[chartPoints.coords.length-1]?.x} 130 L ${chartPoints.coords[0]?.x} 130 Z`}
                                                fill="url(#tempGrad)"
                                            />
                                            <path
                                                d={chartPoints.tempPath}
                                                fill="none"
                                                stroke="#ef4444"
                                                strokeWidth="3.5"
                                            />

                                            {/* Interaction Circles */}
                                            {chartPoints.coords.map((pt, idx) => (
                                                <g key={idx} onMouseEnter={() => setHoveredPoint(pt)} onMouseLeave={() => setHoveredPoint(null)}>
                                                    <circle
                                                        cx={pt.x}
                                                        cy={pt.yTemp}
                                                        r={hoveredPoint?.x === pt.x ? 7 : 4}
                                                        fill="#ef4444"
                                                        stroke="#ffffff"
                                                        strokeWidth="2"
                                                        style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
                                                    />
                                                    <circle
                                                        cx={pt.x}
                                                        cy={pt.yHum}
                                                        r={hoveredPoint?.x === pt.x ? 6 : 3}
                                                        fill="#3b82f6"
                                                        stroke="#ffffff"
                                                        strokeWidth="1.5"
                                                        style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
                                                    />
                                                    {/* Invisible larger hover trigger */}
                                                    <rect
                                                        x={pt.x - 20}
                                                        y="10"
                                                        width="40"
                                                        height="130"
                                                        fill="transparent"
                                                        style={{ cursor: 'pointer' }}
                                                    />
                                                </g>
                                            ))}

                                            {/* X-Axis labels */}
                                            {chartPoints.coords.map((pt, idx) => (
                                                <text
                                                    key={idx}
                                                    x={pt.x}
                                                    y="155"
                                                    textAnchor="middle"
                                                    fontSize="10"
                                                    fill="var(--color-text-secondary)"
                                                    fontWeight="500"
                                                >
                                                    {pt.time}
                                                </text>
                                            ))}
                                        </svg>

                                        {/* Tooltip Popup */}
                                        {hoveredPoint && (
                                            <div
                                                className="chart-tooltip"
                                                style={{
                                                    left: `${(hoveredPoint.x / 800) * 100}%`,
                                                    top: `${Math.min(hoveredPoint.yTemp, hoveredPoint.yHum) - 35}px`
                                                }}
                                            >
                                                <div className="tooltip-time">{hoveredPoint.time} hrs</div>
                                                <div className="tooltip-value temp"><span className="dot temp"></span>Temp: <strong>{Math.round(hoveredPoint.temp)}°C</strong></div>
                                                <div className="tooltip-value hum"><span className="dot hum"></span>Humidity: <strong>{hoveredPoint.humidity}%</strong></div>
                                                <div className="tooltip-value wind"><span className="dot" style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: '#06b6d4', marginRight: '5px' }}></span>Wind: <strong>{hoveredPoint.wind?.toFixed(1)} km/h</strong></div>
                                                <div className="tooltip-value uv"><span className="dot" style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: '#ea580c', marginRight: '5px' }}></span>UV Index: <strong>{hoveredPoint.uvIndex?.toFixed(1)}</strong></div>
                                                {hoveredPoint.precipitation > 0 && (
                                                    <div className="tooltip-value precip"><span className="dot" style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: '#3b82f6', marginRight: '5px' }}></span>Rain: <strong>{hoveredPoint.precipitation?.toFixed(1)} mm ({hoveredPoint.precipitationProbability}%)</strong></div>
                                                )}
                                                <div className="tooltip-desc">{hoveredPoint.desc}</div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Legends */}
                                    <div className="chart-legends">
                                        <div className="chart-legend">
                                            <span className="legend-line temp" />
                                            <span>Temperature (°C)</span>
                                        </div>
                                        <div className="chart-legend">
                                            <span className="legend-line hum" />
                                            <span>Humidity (%)</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

/* --- Inline Mini SVG weather icons helper --- */
function WeatherMiniIcon({ type }) {
    switch (type) {
        case 'clear':
            return (
                <svg className="mini-icon mini-icon--clear" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2">
                    <circle cx="12" cy="12" r="5" />
                    <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                    <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
                    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
            );
        case 'clouds':
            return (
                <svg className="mini-icon mini-icon--clouds" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
                    <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
                </svg>
            );
        case 'rain':
        case 'drizzle':
            return (
                <svg className="mini-icon mini-icon--rain" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2">
                    <path d="M16 13a4 4 0 0 1-8 0" />
                    <path d="M12 2v4" />
                    <path d="M12 14v6" />
                    <path d="M8 17v4" />
                    <path d="M16 17v4" />
                    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h.5" />
                </svg>
            );
        case 'thunderstorm':
            return (
                <svg className="mini-icon mini-icon--thunder" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#1e293b" strokeWidth="2">
                    <path d="M19 16.9A5 5 0 0 0 18 7h-1.26a8 8 0 1 0-11.62 8.58" />
                    <polyline points="13 11 9 17 12 17 11 23 15 17 12 17 13 11" />
                </svg>
            );
        case 'snow':
            return (
                <svg className="mini-icon mini-icon--snow" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#0ea5e9" strokeWidth="2">
                    <line x1="2" y1="12" x2="22" y2="12" /><line x1="12" y1="2" x2="12" y2="22" />
                    <path d="M20 16l-4-4 4-4M4 8l4 4-4 4M16 4l-4 4-4-4M8 20l4-4 4 4" />
                </svg>
            );
        default:
            return (
                <svg className="mini-icon mini-icon--clear" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2">
                    <circle cx="12" cy="12" r="5" />
                    <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                    <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
                    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
            );
    }
}
