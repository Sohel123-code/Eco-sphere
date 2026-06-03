import { useState } from 'react';
import { useInView } from '../../hooks/useAnimations';
import './AgentCard.css';

export default function AgentCard({ number, name, description, index = 0, isLast = false }) {
    const [ref, isInView] = useInView();
    const [isExpanded, setIsExpanded] = useState(false);

    return (
        <div
            ref={ref}
            className={`agent-card ${isInView ? 'visible' : ''} ${isExpanded ? 'expanded' : ''}`}
            style={{ animationDelay: `${index * 0.1}s` }}
            onClick={() => setIsExpanded(!isExpanded)}
        >
            <div className="agent-card__pulse" />
            <div className="agent-card__header">
                <div className="agent-card__number">{number}</div>
                <div className="agent-card__status">
                    <span className="agent-card__dot" />
                    <span className="agent-card__status-text">Active</span>
                </div>
            </div>
            <h3 className="agent-card__name">{name}</h3>
            <p className="agent-card__desc">{description}</p>
            <div className="agent-card__expand-hint">
                <span>{isExpanded ? 'Click to collapse' : 'Click to learn more'}</span>
                <svg
                    className={`agent-card__chevron ${isExpanded ? 'rotated' : ''}`}
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <polyline points="6 9 12 15 18 9" />
                </svg>
            </div>
            {isExpanded && (
                <div className="agent-card__details">
                    <div className="agent-card__detail-item">
                        <span className="agent-card__detail-label">Type</span>
                        <span className="agent-card__detail-value">Autonomous Agent</span>
                    </div>
                    <div className="agent-card__detail-item">
                        <span className="agent-card__detail-label">Pipeline Step</span>
                        <span className="agent-card__detail-value">{number} of 06</span>
                    </div>
                    <div className="agent-card__detail-item">
                        <span className="agent-card__detail-label">Status</span>
                        <span className="agent-card__detail-value agent-card__detail-value--active">Operational</span>
                    </div>
                </div>
            )}
            {!isLast && (
                <div className="agent-card__connector">
                    <svg width="40" height="20" viewBox="0 0 40 20">
                        <path
                            d="M0 10 L30 10 M25 5 L30 10 L25 15"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            fill="none"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                </div>
            )}
        </div>
    );
}
