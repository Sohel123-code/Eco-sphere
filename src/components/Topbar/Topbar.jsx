import { useScrollPosition } from '../../hooks/useAnimations';
import './Topbar.css';

export default function Topbar({ onMenuClick, activePage }) {
    const scrollY = useScrollPosition();
    const isScrolled = scrollY > 50;
    const isHome = activePage === 'home' || !activePage;

    // On the ocean/dashboard page, use a dark transparent topbar so it blends
    const isOceanPage = activePage === 'dashboard';

    const scrollToSection = (id) => {
        const el = document.getElementById(id);
        if (el) {
            const top = el.getBoundingClientRect().top + window.scrollY - 80;
            window.scrollTo({ top, behavior: 'smooth' });
        }
    };

    return (
        <header className={`topbar ${isScrolled ? 'scrolled' : ''} ${isOceanPage ? 'topbar--ocean' : ''}`}>
            <button className="topbar__hamburger" onClick={onMenuClick} aria-label="Open navigation menu">
                <span /><span /><span />
            </button>
            <div className="topbar__brand">
                <svg className="topbar__logo" viewBox="0 0 40 40" fill="none">
                    <circle cx="20" cy="20" r="18" stroke="url(#tGrad)" strokeWidth="2.5" fill="none" />
                    <path d="M20 8 C14 14, 10 18, 10 24 C10 29.5 14.5 32 20 32 C25.5 32 30 29.5 30 24 C30 18 26 14 20 8Z" fill="url(#tGrad)" opacity="0.2" stroke="url(#tGrad)" strokeWidth="1.5" />
                    <circle cx="20" cy="22" r="4" fill="url(#tGrad)" />
                    <defs>
                        <linearGradient id="tGrad" x1="0" y1="0" x2="40" y2="40">
                            <stop offset="0%" stopColor="#0ea5e9" /><stop offset="100%" stopColor="#06b6d4" />
                        </linearGradient>
                    </defs>
                </svg>
                <span>EcoSphere</span>
            </div>

            {/* Only show home nav links on the home page */}
            {isHome && (
                <>
                    <nav className="topbar__nav">
                        <button className="topbar__link" onClick={() => scrollToSection('overview')}>Overview</button>
                        <button className="topbar__link" onClick={() => scrollToSection('features')}>Features</button>
                        <button className="topbar__link" onClick={() => scrollToSection('agents')}>AI Agents</button>
                        <button className="topbar__link" onClick={() => scrollToSection('objective')}>Objective</button>
                    </nav>
                    <button className="topbar__cta" onClick={() => scrollToSection('features')}>
                        Get Started
                    </button>
                </>
            )}
        </header>
    );
}
