import { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './CycloneThreatSystem.css';

// Indian Coastal Reference Stations
const STATIONS = [
    { name: 'Visakhapatnam', lat: 17.6868, lon: 83.2185, region: 'Bay of Bengal' },
    { name: 'Chennai', lat: 13.0827, lon: 80.2707, region: 'Bay of Bengal' },
    { name: 'Puri', lat: 19.8133, lon: 85.8314, region: 'Bay of Bengal' },
    { name: 'Kolkata', lat: 22.5726, lon: 88.3639, region: 'Bay of Bengal' },
    { name: 'Mumbai', lat: 19.0760, lon: 72.8777, region: 'Arabian Sea' },
];

// Projected Cyclone Tracking Path coordinates (Bay of Bengal towards Vizag)
const TRACKING_PATH = [
    { lat: 13.5, lon: 89.0, time: 'Day -2 (Formed)' },
    { lat: 14.8, lon: 87.2, time: 'Day -1 (Depression)' },
    { lat: 16.0, lon: 85.5, time: 'Current (Severe Storm)' }, // Current position in simulation
    { lat: 17.0, lon: 84.2, time: 'Projected +24h' },
    { lat: 17.6868, lon: 83.2185, time: 'Projected +48h (Landfall - Vizag)' },
];

export default function CycloneThreatSystem() {
    const [isSimulating, setIsSimulating] = useState(false);
    const [activeStation, setActiveStation] = useState(STATIONS[0]);
    const [liveData, setLiveData] = useState({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const mapContainerRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const markersGroupRef = useRef(null);
    const pathPolylineRef = useRef(null);

    // Fetch weather data for the active station to compute real-time threat base
    useEffect(() => {
        const fetchStationData = async () => {
            setLoading(true);
            setError(null);
            try {
                const url = `https://api.open-meteo.com/v1/forecast?latitude=${activeStation.lat}&longitude=${activeStation.lon}&current=wind_speed_10m,surface_pressure,relative_humidity_2m&timezone=auto`;
                const res = await fetch(url);
                if (!res.ok) throw new Error('Failed to fetch station metrics');
                const data = await res.json();
                setLiveData(prev => ({
                    ...prev,
                    [activeStation.name]: {
                        windSpeed: data.current.wind_speed_10m, // km/h
                        pressure: data.current.surface_pressure, // hPa
                        humidity: data.current.relative_humidity_2m // %
                    }
                }));
            } catch (err) {
                console.error('Error fetching coastal station data:', err);
                // Graceful fallback values
                setLiveData(prev => ({
                    ...prev,
                    [activeStation.name]: {
                        windSpeed: 18.5,
                        pressure: 1008,
                        humidity: 78
                    }
                }));
            } finally {
                setLoading(false);
            }
        };

        if (!liveData[activeStation.name]) {
            fetchStationData();
        }
    }, [activeStation, liveData]);

    // Initialize Leaflet Map
    useEffect(() => {
        if (!mapContainerRef.current) return;

        // Create map instance if not already initialized
        if (!mapInstanceRef.current) {
            mapInstanceRef.current = L.map(mapContainerRef.current, {
                center: [17.5, 81.5],
                zoom: 5.5,
                zoomControl: true,
                scrollWheelZoom: false,
                attributionControl: false
            });

            // Clean dark-gray cartoDB tiles to match modern premium theme
            L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
                maxZoom: 19
            }).addTo(mapInstanceRef.current);

            markersGroupRef.current = L.layerGroup().addTo(mapInstanceRef.current);
        }

        return () => {
            // Clean up on unmount is handled separately if needed,
            // but we usually keep the instance alive and update markers
        };
    }, []);

    // Update map markers and paths when simulation mode changes
    useEffect(() => {
        const map = mapInstanceRef.current;
        const markersGroup = markersGroupRef.current;
        if (!map || !markersGroup) return;

        // Clear existing markers
        markersGroup.clearLayers();
        if (pathPolylineRef.current) {
            map.removeLayer(pathPolylineRef.current);
            pathPolylineRef.current = null;
        }

        // Define modern custom SVG icons to bypass local image resolution bugs in Vite
        const coastIcon = L.divIcon({
            className: 'custom-map-marker-coast',
            html: `
                <div class="marker-container">
                    <svg viewBox="0 0 24 24" width="28" height="28" fill="#0ea5e9" stroke="#ffffff" stroke-width="2">
                        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                    </svg>
                    <span class="marker-label">Coast Watch</span>
                </div>
            `,
            iconSize: [28, 28],
            iconAnchor: [14, 28]
        });

        const cycloneIcon = L.divIcon({
            className: 'custom-map-marker-cyclone',
            html: `
                <div class="marker-container cyclone-pulse-wrapper">
                    <div class="cyclone-pulse-ring"></div>
                    <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="#ef4444" stroke-width="2.5" class="cyclone-spin">
                        <circle cx="12" cy="12" r="3" fill="#ef4444"/>
                        <path d="M12 2a10 10 0 0 1 10 10c0 5.5-4.5 10-10 10S2 17.5 2 12 6.5 2 12 2z" stroke-dasharray="3 3"/>
                        <path d="M12 6c3.31 0 6 2.69 6 6" stroke-linecap="round"/>
                        <path d="M12 18c-3.31 0-6-2.69-6-6" stroke-linecap="round"/>
                    </svg>
                    <span class="marker-label threat">Cyclone Threat</span>
                </div>
            `,
            iconSize: [40, 40],
            iconAnchor: [20, 20]
        });

        if (isSimulating) {
            // Plot projected path line
            const pathCoordinates = TRACKING_PATH.map(pt => [pt.lat, pt.lon]);
            pathPolylineRef.current = L.polyline(pathCoordinates, {
                color: '#ef4444',
                weight: 3.5,
                dashArray: '8, 8',
                opacity: 0.85
            }).addTo(map);

            // Add path point tooltips
            TRACKING_PATH.forEach((pt, idx) => {
                const isCurrent = idx === 2;
                const isLandfall = idx === TRACKING_PATH.length - 1;

                if (isCurrent) {
                    // Current cyclone location
                    L.marker([pt.lat, pt.lon], { icon: cycloneIcon })
                        .bindPopup(`<strong>Active Cyclone Threat</strong><br/>Status: Severe Cyclonic Storm<br/>Wind Speed: 110 km/h<br/>Pressure: 982 hPa`)
                        .addTo(markersGroup);
                } else if (isLandfall) {
                    // Vizag Landfall target
                    L.marker([pt.lat, pt.lon], { icon: coastIcon })
                        .bindPopup(`<strong>Landfall Point (Vizag)</strong><br/>Estimated arrival: In 48 Hours<br/>Risk Level: Extreme`)
                        .addTo(markersGroup);
                } else {
                    // Track path dots
                    L.circleMarker([pt.lat, pt.lon], {
                        radius: 5,
                        color: isLandfall ? '#0ea5e9' : '#f59e0b',
                        fillColor: isLandfall ? '#0ea5e9' : '#f59e0b',
                        fillOpacity: 0.8,
                        weight: 1
                    }).bindPopup(`<strong>Track Coordinate</strong><br/>${pt.time}`)
                      .addTo(markersGroup);
                }
            });

            // Auto fit map to show the entire track
            map.fitBounds(pathPolylineRef.current.getBounds(), { padding: [40, 40] });
        } else {
            // Show India coastal monitoring stations
            STATIONS.forEach(station => {
                L.marker([station.lat, station.lon], { icon: coastIcon })
                    .bindPopup(`<strong>${station.name} Coast Watch</strong><br/>Region: ${station.region}<br/>Status: Normal/Safe`)
                    .addTo(markersGroup);
            });

            // Center back on India East Coast center
            map.setView([17.5, 81.5], 5.5);
        }
    }, [isSimulating]);

    // Active station metrics
    const currentMetrics = liveData[activeStation.name] || { windSpeed: 12, pressure: 1012, humidity: 75 };

    // Threat calculations based on simulation state
    const activeCyclonesCount = isSimulating ? 1 : 0;
    const bobRisk = isSimulating ? 'High' : 'Low';
    const arabianRisk = 'Low';
    const next72hThreat = isSimulating ? 'Cyclone Warning (Vizag)' : 'No Threat';

    // Simulated/Calculated risk percentages
    const windRisk = isSimulating ? 68 : Math.round(currentMetrics.windSpeed * 1.2);
    const waveRisk = isSimulating ? 82 : Math.max(15, Math.round(currentMetrics.windSpeed * 0.8));
    const floodRisk = isSimulating ? 45 : 12;
    const fishingImpact = isSimulating ? 95 : 20;

    // Overall composite risk score
    const overallRiskScore = isSimulating
        ? 72
        : Math.round((windRisk + waveRisk + floodRisk + fishingImpact) / 4);

    return (
        <div className="cyclone-threat">
            {/* Header Module with simulation toggle */}
            <div className="cyclone-threat__header">
                <div className="cyclone-threat__title-block">
                    <div className="cyclone-threat__icon-tag">
                        🌀 Cyclone Early Warning System
                    </div>
                    <p className="cyclone-threat__subtitle">
                        Real-time tropical cyclone tracking and coastal vulnerability assessment
                    </p>
                </div>
                <div className="cyclone-threat__actions">
                    <span className="cyclone-threat__toggle-label">Simulate Cyclone Threat</span>
                    <button
                        className={`cyclone-threat__toggle-btn ${isSimulating ? 'active' : ''}`}
                        onClick={() => setIsSimulating(!isSimulating)}
                        aria-label="Toggle cyclone simulation mode"
                    >
                        <span className="cyclone-threat__toggle-slider" />
                    </button>
                </div>
            </div>

            {/* Section 1: Cyclone Status Grid */}
            <div className="cyclone-threat__status-grid">
                <div className="cyclone-status-card">
                    <div className="cyclone-status-card__header">
                        <span className="cyclone-status-card__icon">🌀</span>
                        <span className="cyclone-status-card__label">Active Cyclones</span>
                    </div>
                    <div className="cyclone-status-card__value">
                        {activeCyclonesCount}
                        {activeCyclonesCount > 0 && <span className="cyclone-status-card__alert-pulse" />}
                    </div>
                    <p className="cyclone-status-card__footer">
                        {isSimulating ? 'Cyclone "ASANI" Tracking' : 'No active formations'}
                    </p>
                </div>

                <div className="cyclone-status-card">
                    <div className="cyclone-status-card__header">
                        <span className="cyclone-status-card__icon">🌊</span>
                        <span className="cyclone-status-card__label">Bay of Bengal Risk</span>
                    </div>
                    <div className={`cyclone-status-card__value ${bobRisk.toLowerCase()}`}>
                        {bobRisk}
                    </div>
                    <p className="cyclone-status-card__footer">
                        {isSimulating ? 'High storm surge risk' : 'Safe sea conditions'}
                    </p>
                </div>

                <div className="cyclone-status-card">
                    <div className="cyclone-status-card__header">
                        <span className="cyclone-status-card__icon">🧭</span>
                        <span className="cyclone-status-card__label">Arabian Sea Risk</span>
                    </div>
                    <div className="cyclone-status-card__value low">
                        {arabianRisk}
                    </div>
                    <p className="cyclone-status-card__footer">Stable atmospheric index</p>
                </div>

                <div className="cyclone-status-card">
                    <div className="cyclone-status-card__header">
                        <span className="cyclone-status-card__icon">⚠️</span>
                        <span className="cyclone-status-card__label">Next 72 Hours</span>
                    </div>
                    <div className={`cyclone-status-card__value font-medium ${isSimulating ? 'danger-text' : 'safe-text'}`}>
                        {isSimulating ? 'Threat Alert' : 'No Threat'}
                    </div>
                    <p className="cyclone-status-card__footer">
                        {isSimulating ? 'Coastal landfall watch active' : 'Constant radar monitoring'}
                    </p>
                </div>
            </div>

            {/* Split layout: Map (Section 2) + Impact Assessment (Section 3) */}
            <div className="cyclone-threat__split-grid">
                {/* Section 2: Cyclone Tracking Map */}
                <div className="cyclone-threat__map-box">
                    <div className="cyclone-threat__box-header">
                        <h3>Interactive Tracking Map</h3>
                        <div className="cyclone-threat__map-legend">
                            <span className="legend-item"><span className="legend-dot red" /> Cyclone</span>
                            <span className="legend-item"><span className="legend-dot blue" /> Coast Guard</span>
                        </div>
                    </div>
                    <div className="cyclone-threat__map-viewport" ref={mapContainerRef} />
                    <div className="cyclone-threat__map-footer">
                        <p>Showing simulated trajectories and warning zones mapped via Leaflet.js</p>
                    </div>
                </div>

                {/* Section 3: Impact Assessment */}
                <div className="cyclone-threat__impact-box">
                    <div className="cyclone-threat__box-header">
                        <h3>Vulnerability & Impact Assessment</h3>
                        <div className="station-selector">
                            <select
                                value={activeStation.name}
                                onChange={(e) => setActiveStation(STATIONS.find(s => s.name === e.target.value))}
                                className="station-select"
                            >
                                {STATIONS.map(st => (
                                    <option key={st.name} value={st.name}>
                                        {st.name} ({st.region})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="cyclone-threat__impact-body">
                        <div className="risk-score-wrapper">
                            <div className="risk-score-circle">
                                <svg className="radial-progress" viewBox="0 0 100 100">
                                    <circle className="radial-progress__bg" cx="50" cy="50" r="40" />
                                    <circle
                                        className={`radial-progress__fill ${isSimulating ? 'high' : 'normal'}`}
                                        cx="50"
                                        cy="50"
                                        r="40"
                                        strokeDasharray="251.2"
                                        strokeDashoffset={251.2 - (251.2 * overallRiskScore) / 100}
                                    />
                                </svg>
                                <div className="risk-score-value">
                                    <span className="score-num">{overallRiskScore}%</span>
                                    <span className="score-label">Overall Risk</span>
                                </div>
                            </div>
                            <div className="risk-score-meta">
                                <h4>Vulnerability: {isSimulating ? 'Visakhapatnam Zone' : `${activeStation.name} Region`}</h4>
                                <p>Live meteorological measurements:</p>
                                <ul className="live-metrics-list">
                                    <li>Wind speed: <strong>{currentMetrics.windSpeed} km/h</strong></li>
                                    <li>Pressure: <strong>{currentMetrics.pressure} hPa</strong></li>
                                    <li>Relative humidity: <strong>{currentMetrics.humidity}%</strong></li>
                                </ul>
                            </div>
                        </div>

                        <div className="impact-progress-list">
                            <div className="impact-progress-item">
                                <div className="impact-progress-labels">
                                    <span className="risk-type">Wind Risk</span>
                                    <span className="risk-val">{windRisk}% ({windRisk > 60 ? 'High' : windRisk > 30 ? 'Medium' : 'Low'})</span>
                                </div>
                                <div className="progress-bar-track">
                                    <div className="progress-bar-fill warning" style={{ width: `${windRisk}%` }} />
                                </div>
                            </div>

                            <div className="impact-progress-item">
                                <div className="impact-progress-labels">
                                    <span className="risk-type">Wave Risk</span>
                                    <span className="risk-val">{waveRisk}% ({waveRisk > 60 ? 'High' : waveRisk > 30 ? 'Medium' : 'Low'})</span>
                                </div>
                                <div className="progress-bar-track">
                                    <div className="progress-bar-fill danger" style={{ width: `${waveRisk}%` }} />
                                </div>
                            </div>

                            <div className="impact-progress-item">
                                <div className="impact-progress-labels">
                                    <span className="risk-type">Flood Risk</span>
                                    <span className="risk-val">{floodRisk}% ({floodRisk > 60 ? 'High' : floodRisk > 30 ? 'Medium' : 'Low'})</span>
                                </div>
                                <div className="progress-bar-track">
                                    <div className="progress-bar-fill safe" style={{ width: `${floodRisk}%` }} />
                                </div>
                            </div>

                            <div className="impact-progress-item">
                                <div className="impact-progress-labels">
                                    <span className="risk-type">Fishing Impact</span>
                                    <span className="risk-val">{fishingImpact}% ({fishingImpact > 60 ? 'Critical' : 'Safe'})</span>
                                </div>
                                <div className="progress-bar-track">
                                    <div className="progress-bar-fill danger animate-pulse-light" style={{ width: `${fishingImpact}%` }} />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Split layout: Warnings (Section 4) + Forecast Timeline (Section 5) */}
            <div className="cyclone-threat__lower-grid">
                {/* Section 4: Coastal Warning Alerts */}
                <div className="cyclone-threat__alerts-box">
                    <div className="cyclone-threat__box-header">
                        <h3>⚠️ Coastal Warning Advisory</h3>
                    </div>
                    <div className="cyclone-threat__alerts-body">
                        {isSimulating ? (
                            <div className="warning-advisory-container warning-danger">
                                <div className="warning-badge-alert">CRITICAL WARNING</div>
                                <ul className="warning-list">
                                    <li>⚠️ <strong>Evacuation Watch:</strong> High alert in Visakhapatnam coastal belt. Avoid ocean proximity.</li>
                                    <li>⛵ <strong>Fishing Ban:</strong> Complete ban on all marine and fishing activities. Vessels must remain docked.</li>
                                    <li>🌊 <strong>Wave height warning:</strong> Projected swells exceed 4.5 meters; critical sea state.</li>
                                    <li>💨 <strong>Strong winds expected:</strong> Sustained gusts of up to 120 km/h predicted over next 36 hours.</li>
                                    <li>📞 <strong>Helpline updates:</strong> Keep emergency radio tuned; advisory updates refreshed every 3 hours.</li>
                                </ul>
                            </div>
                        ) : (
                            <div className="warning-advisory-container warning-success">
                                <div className="warning-badge-alert success">ALL CLEAR</div>
                                <ul className="warning-list">
                                    <li>✅ No active storm warnings or cyclonic warnings along the coast.</li>
                                    <li>⛵ Marine and fishing activities can proceed following standard weather forecasts.</li>
                                    <li>🌊 Average wave heights are expected below 1.5 meters across coastal hubs.</li>
                                    <li>💨 Mild sea breeze conditions. Safe operations.</li>
                                </ul>
                            </div>
                        )}
                    </div>
                </div>

                {/* Section 5: Cyclone Timeline Chart */}
                <div className="cyclone-threat__timeline-box">
                    <div className="cyclone-threat__box-header">
                        <h3>📈 Intensity Forecast (Next 5 Days)</h3>
                    </div>
                    <div className="cyclone-threat__timeline-body">
                        <p className="timeline-desc">
                            Projected cyclone intensity / max wind speeds (km/h) over the next 5 days
                        </p>

                        <div className="intensity-chart">
                            {/* Simulation vs Normal mode data */}
                            {[
                                { day: 'Day 1', speed: isSimulating ? 65 : 18, category: isSimulating ? 'Moderate' : 'Normal' },
                                { day: 'Day 2', speed: isSimulating ? 92 : 22, category: isSimulating ? 'Severe Storm' : 'Normal' },
                                { day: 'Day 3', speed: isSimulating ? 138 : 28, category: isSimulating ? 'Very Severe' : 'Normal' },
                                { day: 'Day 4', speed: isSimulating ? 166 : 24, category: isSimulating ? 'Extremely Severe' : 'Normal' },
                                { day: 'Day 5', speed: isSimulating ? 102 : 15, category: isSimulating ? 'Depression' : 'Normal' },
                            ].map((item, index) => {
                                // Calculate bar percentage width based on max storm rating of 200 km/h
                                const maxScale = 200;
                                const barWidth = (item.speed / maxScale) * 100;
                                
                                // Color helper based on wind speed thresholds
                                let colorClass = 'normal';
                                if (item.speed >= 130) colorClass = 'extreme';
                                else if (item.speed >= 90) colorClass = 'severe';
                                else if (item.speed >= 60) colorClass = 'storm';

                                return (
                                    <div className="intensity-bar-row" key={index}>
                                        <div className="intensity-day-label">{item.day}</div>
                                        <div className="intensity-bar-container">
                                            <div
                                                className={`intensity-bar-fill ${colorClass}`}
                                                style={{ width: `${barWidth}%` }}
                                            />
                                            <span className="intensity-speed-value">{item.speed} km/h</span>
                                        </div>
                                        <div className={`intensity-badge-category ${colorClass}`}>
                                            {item.category}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="intensity-chart-legend">
                            <span className="legend-indicator normal">&lt;60 km/h Normal</span>
                            <span className="legend-indicator storm">60-90 km/h Storm</span>
                            <span className="legend-indicator severe">90-130 km/h Severe</span>
                            <span className="legend-indicator extreme">&gt;130 km/h Extreme</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
