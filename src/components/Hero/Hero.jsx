import { useInView, useCounter } from '../../hooks/useAnimations';
import './Hero.css';

function StatCounter({ target, suffix = '', label }) {
    const [ref, isInView] = useInView({ threshold: 0.5 });
    const count = useCounter(target, 2000, isInView);

    return (
        <div className="hero__stat" ref={ref}>
            <span className="hero__stat-value">{count}{suffix}</span>
            <span className="hero__stat-label">{label}</span>
        </div>
    );
}

export default function Hero() {
    const [ref, isInView] = useInView();

    return (
        <section className="hero" id="hero">
            <div className="hero__bg">
                <img src="/assets/homepage1.webp" alt="Climate landscape" className="hero__bg-img" />
                <div className="hero__bg-overlay" />
            </div>
            <div ref={ref} className={`hero__content ${isInView ? 'visible' : ''}`}>
                <div className="hero__badge">Agentic AI-Powered Platform</div>
                <h1 className="hero__title">
                    Climate Awareness &<br />
                    <span className="hero__title-accent">Risk Assessment</span><br />
                    for Indian Cities
                </h1>
                <p className="hero__subtitle">
                    Combining real-time weather data with multi-agent AI to analyze conditions,
                    assess risks, and provide personalized recommendations for sustainable living.
                </p>
                <div className="hero__actions">
                    <button className="btn btn--primary" onClick={() => {
                        document.getElementById('features')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}>
                        Explore Platform
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="5" y1="12" x2="19" y2="12" />
                            <polyline points="12 5 19 12 12 19" />
                        </svg>
                    </button>
                    <button className="btn btn--secondary" onClick={() => {
                        document.getElementById('overview')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}>
                        Learn More
                    </button>
                </div>
                <div className="hero__stats">
                    <StatCounter target={6} label="AI Agents" />
                    <div className="hero__stat-divider" />
                    <StatCounter target={50} suffix="+" label="Cities Covered" />
                    <div className="hero__stat-divider" />
                    <StatCounter target={24} suffix="/7" label="Monitoring" />
                </div>
            </div>
        </section>
    );
}
