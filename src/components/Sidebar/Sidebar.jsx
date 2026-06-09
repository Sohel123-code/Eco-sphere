import { useEffect } from 'react';
import './Sidebar.css';

const navItems = [
    {
        id: 'home',
        label: 'Home',
        icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
        ),
    },
    {
        id: 'dashboard',
        label: 'Dashboard',
        icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
                <rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" />
            </svg>
        ),
    },
    {
        id: 'weather-map',
        label: 'Weather Map',
        icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
                <line x1="8" y1="2" x2="8" y2="18" />
                <line x1="16" y1="6" x2="16" y2="22" />
            </svg>
        ),
    },
    {
        id: 'prediction',
        label: 'Prediction',
        icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
        ),
    },
    {
        id: 'climate-trends',
        label: 'Climate Trends',
        icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
        ),
    },
    {
        id: 'reports',
        label: 'Reports',
        icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" />
            </svg>
        ),
    },
    {
        id: 'awareness',
        label: 'Awareness',
        icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" />
            </svg>
        ),
    },
];

export default function Sidebar({ isOpen, onClose, activePage, onNavigate }) {
    // Close on escape
    useEffect(() => {
        const handleEscape = (e) => {
            if (e.key === 'Escape') onClose();
        };
        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
            document.body.style.overflow = 'hidden';
        }
        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = '';
        };
    }, [isOpen, onClose]);

    return (
        <>
            <div
                className={`sidebar-overlay ${isOpen ? 'active' : ''}`}
                onClick={onClose}
            />
            <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
                <div className="sidebar__header">
                    <div className="sidebar__logo">
                        <svg className="sidebar__logo-icon" viewBox="0 0 40 40" fill="none">
                            <circle cx="20" cy="20" r="18" stroke="url(#sGrad)" strokeWidth="2.5" fill="none" />
                            <path d="M20 8 C14 14, 10 18, 10 24 C10 29.5 14.5 32 20 32 C25.5 32 30 29.5 30 24 C30 18 26 14 20 8Z" fill="url(#sGrad)" opacity="0.2" stroke="url(#sGrad)" strokeWidth="1.5" />
                            <circle cx="20" cy="22" r="4" fill="url(#sGrad)" />
                            <defs>
                                <linearGradient id="sGrad" x1="0" y1="0" x2="40" y2="40">
                                    <stop offset="0%" stopColor="#0ea5e9" />
                                    <stop offset="100%" stopColor="#06b6d4" />
                                </linearGradient>
                            </defs>
                        </svg>
                        <span className="sidebar__title">EcoSphere</span>
                    </div>
                    <button className="sidebar__close" onClick={onClose} aria-label="Close sidebar">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                <nav className="sidebar__nav">
                    {navItems.map((item, i) => (
                        <a
                            key={item.id}
                            href="#"
                            className={`sidebar__link ${activePage === item.id ? 'active' : ''}`}
                            style={{ animationDelay: isOpen ? `${i * 0.05}s` : '0s' }}
                            onClick={(e) => {
                                e.preventDefault();
                                onNavigate(item.id);
                                setTimeout(onClose, 250);
                            }}
                        >
                            {item.icon}
                            <span>{item.label}</span>
                            {activePage === item.id && <div className="sidebar__link-indicator" />}
                        </a>
                    ))}
                </nav>

                <div className="sidebar__footer">
                    <div className="sidebar__sdg">
                        <div className="sidebar__sdg-badge">SDG 13</div>
                        <span className="sidebar__sdg-text">Climate Action</span>
                    </div>
                </div>
            </aside>
        </>
    );
}
