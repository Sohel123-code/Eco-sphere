import { useState } from 'react';
import { useInView } from '../../hooks/useAnimations';
import './WeatherCard.css';

export default function WeatherCard({ icon, label, value, unit, accentColor, index = 0, subtitle }) {
    const [ref, isInView] = useInView();
    const [isHovered, setIsHovered] = useState(false);

    return (
        <div
            ref={ref}
            className={`weather-card ${isInView ? 'visible' : ''} ${isHovered ? 'hovered' : ''}`}
            style={{
                animationDelay: `${index * 0.1}s`,
                '--accent': accentColor || 'var(--color-primary)',
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <div className="weather-card__accent-bar" />
            <div className="weather-card__icon-wrap">
                {icon}
            </div>
            <div className="weather-card__info">
                <span className="weather-card__label">{label}</span>
                <div className="weather-card__value-row">
                    <span className="weather-card__value">{value}</span>
                    {unit && <span className="weather-card__unit">{unit}</span>}
                </div>
                {subtitle && <span className="weather-card__subtitle">{subtitle}</span>}
            </div>
            <div className="weather-card__shimmer" />
        </div>
    );
}
