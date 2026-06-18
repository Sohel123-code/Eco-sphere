import { useState, useEffect, useRef, useCallback } from 'react';
import { fetchMarineData, getSeaCondition } from '../../services/weatherApi';
import './OceanIntelligence.css';

/* ---- Coastal reference cities ---- */
const COASTAL_CITIES = [
    { name: 'Mumbai',             lat: 18.9667,  lon: 72.8333,  label: 'Mumbai (Arabian Sea)' },
    { name: 'Chennai',            lat: 13.0827,  lon: 80.2707,  label: 'Chennai (Bay of Bengal)' },
    { name: 'Visakhapatnam',      lat: 17.6868,  lon: 83.2185,  label: 'Visakhapatnam (Bay of Bengal)' },
    { name: 'Kochi',              lat: 9.9312,   lon: 76.2673,  label: 'Kochi (Arabian Sea)' },
    { name: 'Panaji',             lat: 15.4909,  lon: 73.8278,  label: 'Panaji / Goa (Arabian Sea)' },
    { name: 'Kolkata',            lat: 21.5000,  lon: 88.1000,  label: 'Kolkata / Sundarbans Coast' },
    { name: 'Thiruvananthapuram', lat: 8.5241,   lon: 76.9366,  label: 'Thiruvananthapuram (Arabian Sea)' },
    { name: 'Mangaluru',          lat: 12.9141,  lon: 74.8560,  label: 'Mangaluru (Arabian Sea)' },
    { name: 'Puri',               lat: 19.8133,  lon: 85.8314,  label: 'Puri (Bay of Bengal)' },
    { name: 'Port Blair',         lat: 11.6234,  lon: 92.7265,  label: 'Port Blair (Andaman Sea)' },
];

/* ---- SVG Icons ---- */
const Icon = {
    wave: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 12C2 12 5.5 8 9 12C12.5 16 16 12 16 12C16 12 19.5 8 22 12" />
            <path d="M2 18C2 18 5.5 14 9 18C12.5 22 16 18 16 18C16 18 19.5 14 22 18" />
            <path d="M2 6C2 6 5.5 2 9 6C12.5 10 16 6 16 6C16 6 19.5 2 22 6" />
        </svg>
    ),
    temp: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
        </svg>
    ),
    current: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14" /><path d="M12 5l7 7-7 7" />
        </svg>
    ),
    tide: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 18h18" />
            <path d="M3 14c.83-.5 2.5-.5 3 0s2.17.5 3 0 2.17-.5 3 0 2.17.5 3 0" />
            <path d="M3 10c.83-.5 2.5-.5 3 0s2.17.5 3 0 2.17-.5 3 0 2.17.5 3 0" />
        </svg>
    ),
    shield: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
    ),
    location: (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
        </svg>
    ),
    info: (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="8.01" /><line x1="12" y1="12" x2="12" y2="16" />
        </svg>
    ),
};

/* ---- Compass direction helper ---- */
function degToCompass(deg) {
    if (deg == null) return 'N/A';
    const dirs = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
    return dirs[Math.round(deg / 22.5) % 16];
}

/* ---- Compass Arrow SVG ---- */
function CompassArrow({ deg, color }) {
    return (
        <svg className="ocean-compass__arrow" viewBox="0 0 18 18" fill="none">
            <g transform={`rotate(${deg || 0}, 9, 9)`}>
                <polygon points="9,2 12,14 9,11 6,14" fill={color || '#38bdf8'} opacity="0.9" />
            </g>
        </svg>
    );
}

/* ---- 24-hr Wave Trend Bar Chart ---- */
function WaveTrendChart({ trend }) {
    const [hoveredIdx, setHoveredIdx] = useState(null);
    if (!trend || trend.length === 0) return null;

    const validWaves = trend.map(t => t.wave_height).filter(v => v !== null && v !== undefined);
    const maxH = validWaves.length > 0 ? Math.max(...validWaves) : 1;
    const minH = validWaves.length > 0 ? Math.min(...validWaves) : 0;
    const range = maxH - minH || 1;

    return (
        <div className="ocean-trend-chart">
            <div className="ocean-trend-chart__bars">
                {trend.slice(0, 24).map((point, i) => {
                    const h = point.wave_height;
                    const heightPct = h !== null ? Math.max(5, ((h - minH) / range) * 90) : 5;
                    const cond = getSeaCondition(h);
                    const timeStr = point.time ? point.time.split('T')[1]?.slice(0, 5) : '';
                    return (
                        <div
                            key={i}
                            className="ocean-trend-bar"
                            style={{
                                height: `${heightPct}%`,
                                background: h !== null
                                    ? `linear-gradient(180deg, ${cond.color}cc 0%, ${cond.color}44 100%)`
                                    : 'rgba(56,189,248,0.1)',
                                border: `1px solid ${h !== null ? cond.color + '55' : 'transparent'}`,
                            }}
                            onMouseEnter={() => setHoveredIdx(i)}
                            onMouseLeave={() => setHoveredIdx(null)}
                        >
                            {hoveredIdx === i && h !== null && (
                                <div className="ocean-trend-bar__tooltip">
                                    {timeStr}<br />{h.toFixed(2)} m
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
            <div className="ocean-trend-chart__labels">
                {trend.slice(0, 24).map((point, i) => {
                    const timeStr = point.time ? point.time.split('T')[1]?.slice(0, 5) : '';
                    return (
                        <div key={i} className="ocean-trend-label">
                            {i % 4 === 0 ? timeStr : ''}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

/* ---- KPI Card ---- */
function OceanKpiCard({ label, value, unit, sub, icon, accentColor, children }) {
    return (
        <div
            className="ocean-kpi-card"
            style={{
                '--oi-card-accent': `linear-gradient(90deg, ${accentColor}cc, ${accentColor}44)`,
                '--oi-card-glow': `${accentColor}10`,
                '--oi-card-icon-bg': `${accentColor}18`,
                '--oi-card-icon-border': `${accentColor}30`,
                '--oi-card-icon-color': accentColor,
                '--oi-card-icon-bg-hover': `${accentColor}30`,
            }}
        >
            <div className="ocean-kpi-card__icon-wrap">{icon}</div>
            <div className="ocean-kpi-card__label">{label}</div>
            <div className="ocean-kpi-card__value-row">
                {value !== null && value !== undefined
                    ? <><span className="ocean-kpi-card__value">{value}</span>{unit && <span className="ocean-kpi-card__unit">{unit}</span>}</>
                    : <span className="ocean-kpi-card__na">N/A</span>
                }
            </div>
            {sub && <div className="ocean-kpi-card__sub">{sub}</div>}
            {children}
        </div>
    );
}

/* ================================================================
   Main Component
   ================================================================ */
export default function OceanIntelligence() {
    const [marineData, setMarineData]     = useState(null);
    const [loading, setLoading]           = useState(true);
    const [error, setError]               = useState(null);
    const [activeCity, setActiveCity]     = useState(COASTAL_CITIES[0]);
    const videoRef = useRef(null);

    /* ---- Single-step fetch — no intermediary state chains ---- */
    const loadData = useCallback(async (city) => {
        setLoading(true);
        setError(null);
        try {
            const data = await fetchMarineData(city.lat, city.lon);
            setMarineData(data);
        } catch (err) {
            setError(`Unable to load marine data for ${city.label}: ${err.message}`);
        } finally {
            setLoading(false);
        }
    }, []);

    /* Fetch on mount with default city (Mumbai) */
    useEffect(() => {
        loadData(COASTAL_CITIES[0]);
    }, []);

    /* Fetch when user switches city */
    const handleCityChange = (e) => {
        const found = COASTAL_CITIES.find(c => c.name === e.target.value);
        if (found) {
            setActiveCity(found);
            loadData(found);
        }
    };

    /* Video autoplay safety */
    useEffect(() => {
        videoRef.current?.play().catch(() => {});
    }, []);

    const condition = marineData ? getSeaCondition(marineData.waveHeight) : null;

    return (
        <section className="ocean-intel" id="ocean-intelligence" aria-label="Ocean Intelligence Dashboard">

            {/* ---- Full-screen video background ---- */}
            <div className="ocean-intel__video-wrap" aria-hidden="true">
                <video
                    ref={videoRef}
                    className="ocean-intel__video"
                    src="/assets/ocean.mp4"
                    autoPlay loop muted playsInline preload="auto"
                />
            </div>
            <div className="ocean-intel__overlay" aria-hidden="true" />
            <div className="ocean-intel__edge-fade" aria-hidden="true" />

            {/* ---- Hero strip: full-viewport, centered ---- */}
            <div className="ocean-intel__hero">
                <div className="container">

                    {/* Live badge */}
                    <div className="ocean-intel__badge">
                        <span className="ocean-intel__badge-dot" />
                        Live Ocean Telemetry · Open-Meteo Marine API
                    </div>

                    {/* Giant two-line title */}
                    <h1 className="ocean-intel__title">
                        Ocean <span>Intelligence</span><br />
                        <span className="ocean-intel__title-sub">Dashboard</span>
                    </h1>

                    <p className="ocean-intel__subtitle">
                        Real-time marine intelligence — wave conditions, sea surface temperature,
                        ocean currents &amp; tide data, sourced live every 15 minutes from the
                        Open-Meteo Marine API at no cost.
                    </p>

                    {/* Feature capability pills */}
                    <div className="ocean-hero__pills">
                        {[
                            { icon: '🌊', label: 'Wave Height' },
                            { icon: '🌡️', label: 'Sea Surface Temp' },
                            { icon: '〰️', label: 'Ocean Currents' },
                            { icon: '🌙', label: 'Tide Information' },
                            { icon: '⛵', label: 'Sea Conditions' },
                        ].map((p, i) => (
                            <div key={i} className="ocean-hero__pill" style={{ animationDelay: `${0.3 + i * 0.07}s` }}>
                                <span className="ocean-hero__pill-icon">{p.icon}</span>
                                <span>{p.label}</span>
                            </div>
                        ))}
                    </div>


                    {/* City selector */}
                    <div className="ocean-intel__coast-selector">
                        <span className="ocean-intel__coast-label">{Icon.location}&nbsp;Select coast:</span>
                        <select
                            className="ocean-intel__coast-select"
                            value={activeCity.name}
                            onChange={handleCityChange}
                            id="coastal-city-select"
                            aria-label="Select coastal city"
                        >
                            {COASTAL_CITIES.map(c => (
                                <option key={c.name} value={c.name}>{c.label}</option>
                            ))}
                        </select>
                    </div>

                    {/* Scroll hint */}
                    <div className="ocean-intel__scroll-hint" aria-hidden="true">
                        <span>Scroll to explore</span>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="6 9 12 15 18 9" />
                        </svg>
                    </div>
                </div>
            </div>

            {/* ---- Data panel (scrolls below the hero) ---- */}
            <div className="ocean-intel__panel">
                <div className="container">

                    {/* Loading */}
                    {loading && (
                        <div className="ocean-intel__loading">
                            <div className="ocean-intel__spinner" />
                            <div className="ocean-intel__loading-text">Fetching live ocean telemetry…</div>
                        </div>
                    )}

                    {/* Error */}
                    {!loading && error && (
                        <div className="ocean-intel__error">⚠️ {error}</div>
                    )}

                    {/* Data */}
                    {!loading && !error && marineData && (
                        <>
                            {/* KPI Cards */}
                            <div className="ocean-intel__kpi-grid">

                                {/* Wave Height */}
                                <OceanKpiCard
                                    label="Wave Height"
                                    value={marineData.waveHeight !== null ? marineData.waveHeight.toFixed(2) : null}
                                    unit="m"
                                    icon={Icon.wave}
                                    accentColor="#38bdf8"
                                    sub={marineData.waveHeight !== null
                                        ? <span>Wind wave: <strong>{marineData.windWaveHeight?.toFixed(2) ?? 'N/A'} m</strong> · Swell: <strong>{marineData.swellWaveHeight?.toFixed(2) ?? 'N/A'} m</strong></span>
                                        : null
                                    }
                                >
                                    {marineData.wavePeriod !== null && (
                                        <div className="ocean-compass">
                                            <CompassArrow deg={marineData.waveDirection} color="#38bdf8" />
                                            <span>{degToCompass(marineData.waveDirection)} · Period: {marineData.wavePeriod?.toFixed(1)}s</span>
                                        </div>
                                    )}
                                </OceanKpiCard>

                                {/* Sea Surface Temp */}
                                <OceanKpiCard
                                    label="Sea Surface Temp"
                                    value={marineData.seaSurfaceTemp !== null ? marineData.seaSurfaceTemp.toFixed(1) : null}
                                    unit="°C"
                                    icon={Icon.temp}
                                    accentColor="#f97316"
                                    sub={marineData.seaSurfaceTemp !== null
                                        ? <span>{marineData.seaSurfaceTemp > 28 ? '🔴 Warm — coral bleaching risk' : marineData.seaSurfaceTemp > 24 ? '🟡 Moderate — tropical range' : '🔵 Cool — safe conditions'}</span>
                                        : null
                                    }
                                />

                                {/* Ocean Currents */}
                                <OceanKpiCard
                                    label="Ocean Currents"
                                    value={marineData.currentVelocity !== null ? marineData.currentVelocity.toFixed(2) : null}
                                    unit="m/s"
                                    icon={Icon.current}
                                    accentColor="#a78bfa"
                                    sub={marineData.currentDirection !== null
                                        ? <span>Direction: <strong>{degToCompass(marineData.currentDirection)} ({marineData.currentDirection?.toFixed(0)}°)</strong></span>
                                        : null
                                    }
                                >
                                    {marineData.currentDirection !== null && (
                                        <div className="ocean-compass">
                                            <CompassArrow deg={marineData.currentDirection} color="#a78bfa" />
                                            <span>Flow: {degToCompass(marineData.currentDirection)}</span>
                                        </div>
                                    )}
                                </OceanKpiCard>

                                {/* Tide */}
                                <OceanKpiCard
                                    label="Tide / Sea Level"
                                    value={marineData.seaLevelHeight !== null ? marineData.seaLevelHeight.toFixed(2) : null}
                                    unit="m MSL"
                                    icon={Icon.tide}
                                    accentColor="#34d399"
                                    sub={marineData.seaLevelHeight !== null
                                        ? <span>{marineData.seaLevelHeight > 0 ? <>⬆️ <strong>Above MSL</strong> — rising</> : <>⬇️ <strong>Below MSL</strong> — falling</>}</span>
                                        : null
                                    }
                                />

                                {/* Sea Condition */}
                                <OceanKpiCard
                                    label="Sea Condition"
                                    value={null}
                                    icon={Icon.shield}
                                    accentColor={condition?.color || '#64748b'}
                                >
                                    {condition && (
                                        <>
                                            <div className="ocean-condition-badge" style={{
                                                background: condition.color + '22',
                                                borderColor: condition.color + '55',
                                                color: condition.color,
                                            }}>
                                                <span>{condition.icon}</span>
                                                <span>{condition.label}</span>
                                            </div>
                                            <div className="ocean-kpi-card__sub" style={{ marginTop: 10 }}>
                                                WMO Douglas Scale · {marineData.waveHeight !== null ? `Hs: ${marineData.waveHeight.toFixed(2)} m` : ''}
                                            </div>
                                        </>
                                    )}
                                </OceanKpiCard>
                            </div>

                            {/* 24-hr Trend */}
                            {marineData.waveTrend?.length > 0 && (
                                <div className="ocean-intel__trend-section">
                                    <div className="ocean-intel__trend-header">
                                        <span className="ocean-intel__trend-title">24-Hour Wave Height Trend</span>
                                        <span className="ocean-intel__trend-tag">Hourly Forecast · {activeCity.label}</span>
                                    </div>
                                    <WaveTrendChart trend={marineData.waveTrend} />
                                </div>
                            )}

                            {/* Info Row */}
                            <div className="ocean-intel__info-row">
                                <div className="ocean-info-card">
                                    <div className="ocean-info-card__title">{Icon.wave} Wave Details</div>
                                    {[
                                        ['Significant Wave Height', marineData.waveHeight !== null ? `${marineData.waveHeight.toFixed(2)} m` : 'N/A'],
                                        ['Wave Period',            marineData.wavePeriod !== null ? `${marineData.wavePeriod.toFixed(1)} s` : 'N/A'],
                                        ['Wave Direction',         marineData.waveDirection !== null ? `${degToCompass(marineData.waveDirection)} (${marineData.waveDirection.toFixed(0)}°)` : 'N/A'],
                                        ['Wind Wave Height',       marineData.windWaveHeight !== null ? `${marineData.windWaveHeight.toFixed(2)} m` : 'N/A'],
                                        ['Swell Wave Height',      marineData.swellWaveHeight !== null ? `${marineData.swellWaveHeight.toFixed(2)} m` : 'N/A'],
                                    ].map(([k, v]) => (
                                        <div key={k} className="ocean-info-card__row">
                                            <span className="ocean-info-card__key">{k}</span>
                                            <span className="ocean-info-card__val">{v}</span>
                                        </div>
                                    ))}
                                </div>

                                <div className="ocean-info-card">
                                    <div className="ocean-info-card__title">{Icon.current} Currents &amp; Temperature</div>
                                    {[
                                        ['Current Velocity',  marineData.currentVelocity !== null ? `${marineData.currentVelocity.toFixed(2)} m/s` : 'N/A'],
                                        ['Current Direction', marineData.currentDirection !== null ? `${degToCompass(marineData.currentDirection)} (${marineData.currentDirection.toFixed(0)}°)` : 'N/A'],
                                        ['Sea Surface Temp',  marineData.seaSurfaceTemp !== null ? `${marineData.seaSurfaceTemp.toFixed(1)} °C` : 'N/A'],
                                        ['SST Status',        marineData.seaSurfaceTemp !== null ? (marineData.seaSurfaceTemp > 28 ? '🔴 Warm' : marineData.seaSurfaceTemp > 24 ? '🟡 Moderate' : '🔵 Cool') : 'N/A'],
                                        ['Active Location',   activeCity.label],
                                    ].map(([k, v]) => (
                                        <div key={k} className="ocean-info-card__row">
                                            <span className="ocean-info-card__key">{k}</span>
                                            <span className="ocean-info-card__val">{v}</span>
                                        </div>
                                    ))}
                                </div>

                                <div className="ocean-info-card">
                                    <div className="ocean-info-card__title">{Icon.tide} Tide &amp; Conditions</div>
                                    {[
                                        ['Sea Level Height', marineData.seaLevelHeight !== null ? `${marineData.seaLevelHeight.toFixed(3)} m` : 'N/A'],
                                        ['Tide Status',      marineData.seaLevelHeight !== null ? (marineData.seaLevelHeight > 0 ? '⬆️ Rising' : '⬇️ Falling') : 'N/A'],
                                        ['Sea Condition',    condition ? `${condition.icon} ${condition.label}` : 'N/A'],
                                        ['Data Source',      'Open-Meteo Marine API'],
                                        ['Model Refresh',    '15-minute intervals'],
                                    ].map(([k, v]) => (
                                        <div key={k} className="ocean-info-card__row">
                                            <span className="ocean-info-card__key">{k}</span>
                                            <span className="ocean-info-card__val" style={k === 'Sea Condition' ? { color: condition?.color } : {}}>{v}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Disclaimer */}
                            <div className="ocean-intel__disclaimer">
                                {Icon.info}&nbsp; Marine data from the Open-Meteo Marine API (free · no API key). Copernicus Marine model at ≈8 km resolution. Sea level heights are MSL-referenced and not suitable for coastal navigation.
                            </div>
                        </>
                    )}
                </div>
            </div>
        </section>
    );
}
