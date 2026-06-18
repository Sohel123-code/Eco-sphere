import { useState } from 'react';
import Sidebar from './components/Sidebar/Sidebar';
import Topbar from './components/Topbar/Topbar';
import Hero from './components/Hero/Hero';
import SectionHeader from './components/SectionHeader/SectionHeader';
import FeatureCard from './components/FeatureCard/FeatureCard';
import AgentCard from './components/AgentCard/AgentCard';
import Dashboard from './components/Dashboard/Dashboard';
import Prediction from './components/Prediction/Prediction';
import ClimateTrends from './components/ClimateTrends/ClimateTrends';
import Reports from './components/Reports/Reports';
import Awareness from './components/Awareness/Awareness';
import WeatherMap from './components/WeatherMap/WeatherMap';
import { useInView } from './hooks/useAnimations';
import './App.css';

/* ---- Data ---- */
const features = [
    {
        title: 'Real-Time Weather Monitoring',
        description: 'Continuous tracking of temperature, humidity, pressure, and wind speed across Indian cities with live data feeds.',
        icon: (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
            </svg>
        ),
    },
    {
        title: 'Multi-Agent AI Architecture',
        description: 'Six specialized AI agents working in concert to provide comprehensive climate analysis and actionable recommendations.',
        icon: (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="4" width="16" height="16" rx="2" ry="2" />
                <rect x="9" y="9" width="6" height="6" />
                <line x1="9" y1="1" x2="9" y2="4" /><line x1="15" y1="1" x2="15" y2="4" />
                <line x1="9" y1="20" x2="9" y2="23" /><line x1="15" y1="20" x2="15" y2="23" />
                <line x1="20" y1="9" x2="23" y2="9" /><line x1="20" y1="14" x2="23" y2="14" />
                <line x1="1" y1="9" x2="4" y2="9" /><line x1="1" y1="14" x2="4" y2="14" />
            </svg>
        ),
    },
    {
        title: 'City-Based Climate Analysis',
        description: 'Localized climate insights for Indian cities, enabling residents to understand and respond to their specific environmental conditions.',
        icon: (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
            </svg>
        ),
    },
    {
        title: 'Climate Risk Assessment',
        description: 'Evaluates risk levels (Low, Moderate, High) for heatwaves, drought conditions, and other environmental concerns.',
        icon: (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
        ),
    },
    {
        title: 'Water Conservation',
        description: 'Intelligent recommendations for water conservation based on local climate data, seasonal patterns, and usage trends.',
        icon: (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
        ),
    },
    {
        title: 'Environmental Awareness',
        description: 'Curated guidance on sustainable practices, environmental protection, and community-level climate action strategies.',
        icon: (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
        ),
    },
    {
        title: 'Detailed Climate Reports',
        description: 'Comprehensive reports combining all agent analyses into actionable documents for citizens and decision-makers.',
        icon: (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
            </svg>
        ),
    },
    {
        title: 'Intelligent API Management',
        description: 'Smart failover support ensures uninterrupted service with automatic API switching and resilient data pipelines.',
        icon: (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
        ),
    },
];

const agents = [
    { number: '01', name: 'Location Agent', description: 'Identifies the user\'s city through manual input or location services.' },
    { number: '02', name: 'Weather Agent', description: 'Collects real-time weather information from weather APIs.' },
    { number: '03', name: 'Climate Analysis Agent', description: 'Analyzes environmental conditions and interprets weather patterns.' },
    { number: '04', name: 'Risk Assessment Agent', description: 'Evaluates climate-related risks such as heatwaves, drought, and environmental concerns.' },
    { number: '05', name: 'Recommendation Agent', description: 'Generates personalized suggestions for citizens, communities, and sustainable resource usage.' },
    { number: '06', name: 'Report Agent', description: 'Compiles all findings into a detailed climate awareness report.' },
];

const highlights = [
    'Real-time data processing',
    'Multi-agent AI architecture',
    'Personalized climate reports',
    'Actionable sustainability insights',
];

/* ---- Overview Section ---- */
function OverviewSection() {
    const [imgRef, imgInView] = useInView();
    const [textRef, textInView] = useInView();

    return (
        <section className="section" id="overview">
            <div className="container">
                <SectionHeader
                    tag="About the Platform"
                    title="Project Overview"
                    description="Climate change is one of the most pressing challenges facing communities today. EcoSphere AI addresses this through intelligent, AI-driven climate awareness."
                />
                <div className="overview-grid">
                    <div ref={textRef} className={`overview-content ${textInView ? 'visible' : ''}`}>
                        <p className="overview-text">
                            <strong>EcoSphere </strong> is an intelligent climate awareness platform powered by{' '}
                            <strong>Agentic AI</strong> that helps users understand environmental conditions and
                            climate-related risks in their cities. By combining real-time weather data with multiple
                            specialized AI agents, the system analyzes current conditions, assesses potential risks,
                            and provides personalized recommendations for sustainable living.
                        </p>
                        <p className="overview-text">
                            The platform automatically retrieves weather information such as temperature, humidity,
                            pressure, and wind speed, and processes this data through a network of AI agents. Users
                            can simply enter a city name or share their location to receive a comprehensive climate
                            report with actionable insights.
                        </p>
                        <div className="overview-highlights">
                            {highlights.map((text, i) => (
                                <HighlightItem key={i} text={text} index={i} />
                            ))}
                        </div>
                    </div>
                    <div ref={imgRef} className={`overview-image ${imgInView ? 'visible' : ''}`}>
                        <img src="/assets/homepage2.jpeg" alt="Blue sky representing climate monitoring" />
                        <div className="overview-image__badge">
                            <span className="overview-image__badge-label">AI</span>
                            <span className="overview-image__badge-text">Powered by Agentic Intelligence</span>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

function HighlightItem({ text, index }) {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <div
            className={`highlight-item ${isHovered ? 'hovered' : ''}`}
            style={{ animationDelay: `${index * 0.1}s` }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <div className="highlight-item__icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
            </div>
            <span>{text}</span>
        </div>
    );
}

/* ---- Features Section ---- */
function FeaturesSection() {
    return (
        <section className="section section--alt" id="features">
            <div className="container">
                <SectionHeader
                    tag="Capabilities"
                    title="Key Features"
                    description="A comprehensive suite of tools designed to monitor, analyze, and respond to climate challenges across Indian cities."
                />
                <div className="features-grid">
                    {features.map((f, i) => (
                        <FeatureCard key={i} index={i} icon={f.icon} title={f.title} description={f.description} />
                    ))}
                </div>
            </div>
        </section>
    );
}

/* ---- Agents Section ---- */
function AgentsSection() {
    return (
        <section className="section" id="agents">
            <div className="container">
                <SectionHeader
                    tag="Intelligence Layer"
                    title="AI Agents"
                    description="Six specialized AI agents orchestrate seamlessly to deliver end-to-end climate intelligence from data collection to actionable reports."
                />
                <div className="agents-grid">
                    {agents.map((a, i) => (
                        <AgentCard
                            key={i}
                            index={i}
                            number={a.number}
                            name={a.name}
                            description={a.description}
                            isLast={i === agents.length - 1}
                        />
                    ))}
                </div>
            </div>
        </section>
    );
}

/* ---- Objective / CTA Section ---- */
function ObjectiveSection() {
    const [ref, isInView] = useInView();
    const [sdgHovered, setSdgHovered] = useState(false);

    return (
        <section className="section section--cta" id="objective">
            <div className="cta__bg">
                <img src="/assets/homepage3.jpeg" alt="Lightning storm representing urgency of climate action" className="cta__bg-img" />
                <div className="cta__bg-overlay" />
            </div>
            <div ref={ref} className={`container cta__content ${isInView ? 'visible' : ''}`}>
                <SectionHeader
                    tag="Our Mission"
                    title="Project Objective"
                    description=""
                    light
                />
                <p className="cta__desc">
                    The primary objective of EcoSphere is to promote climate awareness, help citizens understand
                    local environmental conditions, and encourage sustainable practices through intelligent AI-driven insights.
                    The platform aims to support informed decision-making and contribute toward a more environmentally conscious society.
                </p>
                <div className="cta__sdg">
                    <div
                        className={`sdg-card ${sdgHovered ? 'hovered' : ''}`}
                        onMouseEnter={() => setSdgHovered(true)}
                        onMouseLeave={() => setSdgHovered(false)}
                    >
                        <div className="sdg-card__number">SDG 13</div>
                        <div className="sdg-card__title">Climate Action</div>
                        <p className="sdg-card__desc">
                            EcoSphere  supports climate action by increasing public awareness, encouraging sustainable practices,
                            and providing accessible climate intelligence through modern AI technologies.
                        </p>
                    </div>
                </div>
                <button className="btn btn--primary btn--lg" onClick={() => {
                    document.getElementById('features')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}>
                    Start Exploring
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                    </svg>
                </button>
            </div>
        </section>
    );
}

/* ---- Footer ---- */
function Footer() {
    return (
        <footer className="footer">
            <div className="container">
                <div className="footer__grid">
                    <div className="footer__brand">
                        <div className="footer__logo">
                            <svg className="footer__logo-icon" viewBox="0 0 40 40" fill="none">
                                <circle cx="20" cy="20" r="18" stroke="url(#fGrad)" strokeWidth="2.5" fill="none" />
                                <path d="M20 8 C14 14, 10 18, 10 24 C10 29.5 14.5 32 20 32 C25.5 32 30 29.5 30 24 C30 18 26 14 20 8Z" fill="url(#fGrad)" opacity="0.2" stroke="url(#fGrad)" strokeWidth="1.5" />
                                <circle cx="20" cy="22" r="4" fill="url(#fGrad)" />
                                <defs>
                                    <linearGradient id="fGrad" x1="0" y1="0" x2="40" y2="40">
                                        <stop offset="0%" stopColor="#0ea5e9" /><stop offset="100%" stopColor="#06b6d4" />
                                    </linearGradient>
                                </defs>
                            </svg>
                            <span>EcoSphere</span>
                        </div>
                        <p className="footer__tagline">
                            Agentic AI-Based Climate Awareness and Risk Assessment System.
                        </p>
                    </div>
                    <div className="footer__links">
                        <h4 className="footer__heading">Platform</h4>
                        <a href="#">Dashboard</a><a href="#">Predictions</a>
                        <a href="#">Climate Trends</a><a href="#">Reports</a>
                    </div>
                    <div className="footer__links">
                        <h4 className="footer__heading">Resources</h4>
                        <a href="#">Documentation</a><a href="#">API Reference</a>
                        <a href="#">AI Agents</a><a href="#">Awareness Guide</a>
                    </div>
                    <div className="footer__links">
                        <h4 className="footer__heading">About</h4>
                        <a href="#">SDG 13</a><a href="#">Our Mission</a>
                        <a href="#">Contact</a><a href="#">Privacy Policy</a>
                    </div>
                </div>
                <div className="footer__bottom">
                    <p>2026 EcoSphere. Built for a sustainable future.</p>
                </div>
            </div>
        </footer>
    );
}

/* ---- Page Placeholder ---- */
function ComingSoon({ title }) {
    return (
        <div className="coming-soon">
            <div className="coming-soon__content">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                </svg>
                <h2 className="coming-soon__title">{title}</h2>
                <p className="coming-soon__text">This module is under development and will be available soon.</p>
            </div>
        </div>
    );
}

/* ---- Home Page ---- */
function HomePage() {
    return (
        <>
            <Hero />
            <OverviewSection />
            <FeaturesSection />
            <AgentsSection />
            <ObjectiveSection />
            <Footer />
        </>
    );
}

/* ---- Page Router ---- */
function PageContent({ activePage }) {
    switch (activePage) {
        case 'home':
            return <HomePage />;
        case 'dashboard':
            return <Dashboard />;
        case 'weather-map':
            return <WeatherMap />;
        case 'prediction':
            return <Prediction />;
        case 'climate-trends':
            return <ClimateTrends />;
        case 'reports':
            return <Reports />;
        case 'awareness':
            return <Awareness />;
        default:
            return <HomePage />;
    }
}

/* ---- Main App ---- */
export default function App() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [activePage, setActivePage] = useState('home');

    const handleNavigate = (page) => {
        setActivePage(page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <>
            <Sidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
                activePage={activePage}
                onNavigate={handleNavigate}
            />
            <main className="main-content">
                <Topbar onMenuClick={() => setSidebarOpen(true)} activePage={activePage} />
                <PageContent activePage={activePage} />
            </main>
        </>
    );
}
