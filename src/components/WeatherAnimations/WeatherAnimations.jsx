import { useMemo } from 'react';
import './WeatherAnimations.css';

/**
 * Generates rain drops with randomized positions and delays
 */
function RainAnimation({ intensity = 'normal' }) {
    const count = intensity === 'heavy' ? 80 : intensity === 'light' ? 25 : 50;
    const drops = useMemo(() =>
        Array.from({ length: count }, (_, i) => ({
            id: i,
            left: Math.random() * 100,
            delay: Math.random() * 2,
            duration: 0.6 + Math.random() * 0.4,
            size: intensity === 'heavy' ? 2 + Math.random() * 2 : 1 + Math.random() * 1.5,
        })),
    [count, intensity]);

    return (
        <div className="weather-anim weather-anim--rain">
            {drops.map(d => (
                <div
                    key={d.id}
                    className="rain-drop"
                    style={{
                        left: `${d.left}%`,
                        animationDelay: `${d.delay}s`,
                        animationDuration: `${d.duration}s`,
                        width: `${d.size}px`,
                    }}
                />
            ))}
        </div>
    );
}

/**
 * Drizzle - lighter, slower rain with smaller drops
 */
function DrizzleAnimation() {
    const drops = useMemo(() =>
        Array.from({ length: 30 }, (_, i) => ({
            id: i,
            left: Math.random() * 100,
            delay: Math.random() * 3,
            duration: 1.2 + Math.random() * 0.8,
        })),
    []);

    return (
        <div className="weather-anim weather-anim--drizzle">
            {drops.map(d => (
                <div
                    key={d.id}
                    className="drizzle-drop"
                    style={{
                        left: `${d.left}%`,
                        animationDelay: `${d.delay}s`,
                        animationDuration: `${d.duration}s`,
                    }}
                />
            ))}
        </div>
    );
}

/**
 * Thunderstorm - rain + lightning flashes
 */
function ThunderstormAnimation() {
    const bolts = useMemo(() =>
        Array.from({ length: 3 }, (_, i) => ({
            id: i,
            left: 15 + Math.random() * 70,
            delay: 2 + Math.random() * 6,
        })),
    []);

    return (
        <div className="weather-anim weather-anim--thunderstorm">
            <RainAnimation intensity="heavy" />
            <div className="lightning-layer">
                {bolts.map(b => (
                    <div
                        key={b.id}
                        className="lightning-flash"
                        style={{
                            left: `${b.left}%`,
                            animationDelay: `${b.delay}s`,
                        }}
                    />
                ))}
            </div>
            <div className="thunder-overlay" />
        </div>
    );
}

/**
 * Snow - falling white flakes
 */
function SnowAnimation() {
    const flakes = useMemo(() =>
        Array.from({ length: 50 }, (_, i) => ({
            id: i,
            left: Math.random() * 100,
            delay: Math.random() * 5,
            duration: 4 + Math.random() * 4,
            size: 3 + Math.random() * 6,
            drift: -20 + Math.random() * 40,
        })),
    []);

    return (
        <div className="weather-anim weather-anim--snow">
            {flakes.map(f => (
                <div
                    key={f.id}
                    className="snow-flake"
                    style={{
                        left: `${f.left}%`,
                        animationDelay: `${f.delay}s`,
                        animationDuration: `${f.duration}s`,
                        width: `${f.size}px`,
                        height: `${f.size}px`,
                        '--drift': `${f.drift}px`,
                    }}
                />
            ))}
        </div>
    );
}

/**
 * Clear / Sunny - bright glow with animated rays
 */
function ClearAnimation() {
    return (
        <div className="weather-anim weather-anim--clear">
            <div className="sun">
                <div className="sun__core" />
                <div className="sun__halo" />
                {Array.from({ length: 12 }, (_, i) => (
                    <div
                        key={i}
                        className="sun__ray"
                        style={{ transform: `rotate(${i * 30}deg)` }}
                    />
                ))}
            </div>
            <div className="clear-glow" />
        </div>
    );
}

/**
 * Clouds - drifting cloud shapes
 */
function CloudsAnimation() {
    const clouds = useMemo(() => [
        { id: 0, top: 10, size: 1, duration: 25, delay: 0, opacity: 0.6 },
        { id: 1, top: 25, size: 0.7, duration: 30, delay: 5, opacity: 0.45 },
        { id: 2, top: 45, size: 0.85, duration: 22, delay: 10, opacity: 0.5 },
        { id: 3, top: 15, size: 0.6, duration: 35, delay: 15, opacity: 0.35 },
        { id: 4, top: 55, size: 0.75, duration: 28, delay: 3, opacity: 0.4 },
    ], []);

    return (
        <div className="weather-anim weather-anim--clouds">
            {clouds.map(c => (
                <div
                    key={c.id}
                    className="cloud"
                    style={{
                        top: `${c.top}%`,
                        animationDuration: `${c.duration}s`,
                        animationDelay: `${c.delay}s`,
                        transform: `scale(${c.size})`,
                        opacity: c.opacity,
                    }}
                />
            ))}
        </div>
    );
}

/**
 * Fog / Mist - drifting translucent horizontal layers
 */
function FogAnimation() {
    const layers = useMemo(() =>
        Array.from({ length: 5 }, (_, i) => ({
            id: i,
            top: 10 + i * 18,
            duration: 8 + Math.random() * 6,
            delay: Math.random() * 4,
            opacity: 0.15 + Math.random() * 0.2,
        })),
    []);

    return (
        <div className="weather-anim weather-anim--fog">
            {layers.map(l => (
                <div
                    key={l.id}
                    className="fog-layer"
                    style={{
                        top: `${l.top}%`,
                        animationDuration: `${l.duration}s`,
                        animationDelay: `${l.delay}s`,
                        opacity: l.opacity,
                    }}
                />
            ))}
        </div>
    );
}

/**
 * Main weather animation dispatcher
 */
export default function WeatherAnimation({ type = 'clear' }) {
    switch (type) {
        case 'rain':
            return <RainAnimation />;
        case 'drizzle':
            return <DrizzleAnimation />;
        case 'thunderstorm':
            return <ThunderstormAnimation />;
        case 'snow':
            return <SnowAnimation />;
        case 'clear':
            return <ClearAnimation />;
        case 'clouds':
            return <CloudsAnimation />;
        case 'fog':
            return <FogAnimation />;
        default:
            return <ClearAnimation />;
    }
}
