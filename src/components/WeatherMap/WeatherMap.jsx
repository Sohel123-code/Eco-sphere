import { useState, useRef, useEffect, useCallback } from 'react';
import './WeatherMap.css';
import CycloneThreatSystem from './CycloneThreatSystem';

const PRESETS = [
    { label: 'India', lat: 22.5, lon: 78.9, zoom: 5 },
    { label: 'Delhi', lat: 28.61, lon: 77.23, zoom: 9 },
    { label: 'Mumbai', lat: 19.07, lon: 72.87, zoom: 9 },
    { label: 'Bangalore', lat: 12.97, lon: 77.59, zoom: 9 },
    { label: 'Chennai', lat: 13.08, lon: 80.27, zoom: 9 },
    { label: 'Kolkata', lat: 22.57, lon: 88.36, zoom: 9 },
    { label: 'Hyderabad', lat: 17.38, lon: 78.49, zoom: 9 },
];

export default function WeatherMap() {
    const [activePreset, setActivePreset] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const iframeRef = useRef(null);
    const mapContainerRef = useRef(null);

    const apiKey = import.meta.env.VITE_WINDY_API_KEY || 'nSGBpqBw6lojA8oRSPV5LE9nwae2QhJw';

    const currentPreset = PRESETS[activePreset];

    const windyUrl = `https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=mm&metricTemp=°C&metricWind=km/h&zoom=${currentPreset.zoom}&lat=${currentPreset.lat}&lon=${currentPreset.lon}&overlay=wind&product=ecmwf&level=surface&key=${apiKey}`;

    useEffect(() => {
        setIsLoading(true);
    }, [activePreset]);

    // Listen for fullscreen changes (e.g. user presses Escape)
    useEffect(() => {
        const handleFsChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };
        document.addEventListener('fullscreenchange', handleFsChange);
        return () => document.removeEventListener('fullscreenchange', handleFsChange);
    }, []);

    const handleIframeLoad = () => {
        setIsLoading(false);
    };

    const toggleFullscreen = useCallback(async () => {
        try {
            if (!document.fullscreenElement) {
                await mapContainerRef.current?.requestFullscreen();
            } else {
                await document.exitFullscreen();
            }
        } catch (err) {
            console.warn('Fullscreen not supported:', err);
        }
    }, []);

    return (
        <div className="weather-map">
            {/* Header */}
            <div className="weather-map__header">
                <div className="weather-map__header-content">
                    <div className="weather-map__title-group">
                        <div className="weather-map__icon-wrapper">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="10" />
                                <line x1="2" y1="12" x2="22" y2="12" />
                                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                            </svg>
                        </div>
                        <div>
                            <h1 className="weather-map__title">Forecast Weather Map</h1>
                            <p className="weather-map__subtitle">
                                Interactive weather visualization powered by Windy
                            </p>
                        </div>
                    </div>
                    <div className="weather-map__header-actions">
                        <div className="weather-map__live-badge">
                            <span className="weather-map__live-dot" />
                            LIVE
                        </div>
                        <button
                            className="weather-map__fullscreen-btn"
                            onClick={toggleFullscreen}
                            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                        >
                            {isFullscreen ? (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="4 14 10 14 10 20" />
                                    <polyline points="20 10 14 10 14 4" />
                                    <line x1="14" y1="10" x2="21" y2="3" />
                                    <line x1="3" y1="21" x2="10" y2="14" />
                                </svg>
                            ) : (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="15 3 21 3 21 9" />
                                    <polyline points="9 21 3 21 3 15" />
                                    <line x1="21" y1="3" x2="14" y2="10" />
                                    <line x1="3" y1="21" x2="10" y2="14" />
                                </svg>
                            )}
                            {isFullscreen ? 'Exit' : 'Fullscreen'}
                        </button>
                    </div>
                </div>
            </div>

            {/* Location Presets Bar */}
            <div className="weather-map__presets-bar">
                <div className="weather-map__presets-scroll">
                    {PRESETS.map((preset, i) => (
                        <button
                            key={preset.label}
                            className={`weather-map__preset-chip ${activePreset === i ? 'active' : ''}`}
                            onClick={() => setActivePreset(i)}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                                <circle cx="12" cy="10" r="3" />
                            </svg>
                            {preset.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Main Content Area */}
            <div className="weather-map__body" ref={mapContainerRef}>
                {/* Map Container */}
                <div className="weather-map__map-wrapper">
                    {isLoading && (
                        <div className="weather-map__loader">
                            <div className="weather-map__loader-spinner" />
                            <p>Loading weather data...</p>
                        </div>
                    )}
                    <iframe
                        ref={iframeRef}
                        key={`${activePreset}`}
                        className="weather-map__iframe"
                        src={windyUrl}
                        frameBorder="0"
                        title="Windy Weather Map"
                        onLoad={handleIframeLoad}
                        allow="fullscreen"
                    />
                </div>
            </div>

            {/* Bottom Info Bar */}
            <div className="weather-map__info-bar">
                <div className="weather-map__info-item">
                    <span className="weather-map__info-label">Location</span>
                    <span className="weather-map__info-value">{currentPreset.label}</span>
                </div>
                <div className="weather-map__info-divider" />
                <div className="weather-map__info-item">
                    <span className="weather-map__info-label">Coordinates</span>
                    <span className="weather-map__info-value">
                        {currentPreset.lat.toFixed(2)}°N, {currentPreset.lon.toFixed(2)}°E
                    </span>
                </div>
                <div className="weather-map__info-divider" />
                <div className="weather-map__info-item">
                    <span className="weather-map__info-label">Source</span>
                    <span className="weather-map__info-value">ECMWF</span>
                </div>
            </div>

            {/* Cyclone Threat Alert System */}
            <CycloneThreatSystem />
        </div>
    );
}
