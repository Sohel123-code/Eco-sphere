import { useState, useRef } from 'react';
import { useInView } from '../../hooks/useAnimations';
import './FeatureCard.css';

export default function FeatureCard({ icon, title, description, index = 0 }) {
    const [ref, isInView] = useInView();
    const [isHovered, setIsHovered] = useState(false);
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
    const cardRef = useRef(null);

    const handleMouseMove = (e) => {
        if (!cardRef.current) return;
        const rect = cardRef.current.getBoundingClientRect();
        setMousePos({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        });
    };

    return (
        <div
            ref={(el) => {
                cardRef.current = el;
                ref.current = el;
            }}
            className={`feature-card ${isInView ? 'visible' : ''} ${isHovered ? 'hovered' : ''}`}
            style={{
                animationDelay: `${index * 0.08}s`,
                '--mouse-x': `${mousePos.x}px`,
                '--mouse-y': `${mousePos.y}px`,
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onMouseMove={handleMouseMove}
        >
            <div className="feature-card__glow" />
            <div className="feature-card__border" />
            <div className="feature-card__content">
                <div className="feature-card__icon">
                    {icon}
                </div>
                <h3 className="feature-card__title">{title}</h3>
                <p className="feature-card__desc">{description}</p>
                <div className="feature-card__arrow">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                    </svg>
                </div>
            </div>
        </div>
    );
}
