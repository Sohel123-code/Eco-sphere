import { useState, useMemo } from 'react';
import SectionHeader from '../SectionHeader/SectionHeader';
import './ClimateTrends.css';

/* --- Simulated Climate History Database for Indian Cities --- */
const CITIES = [
    { id: 'delhi', name: 'Delhi', region: 'North' },
    { id: 'mumbai', name: 'Mumbai', region: 'West' },
    { id: 'kolkata', name: 'Kolkata', region: 'East' },
    { id: 'chennai', name: 'Chennai', region: 'South' },
    { id: 'bengaluru', name: 'Bengaluru', region: 'South' },
    { id: 'hyderabad', name: 'Hyderabad', region: 'South' },
    { id: 'jaipur', name: 'Jaipur', region: 'West' },
    { id: 'srinagar', name: 'Srinagar', region: 'North' },
];

const METRICS = [
    { id: 'temp', label: 'Temperature Rise', unit: '°C', color: '#ef4444', desc: 'Average annual temperature trend' },
    { id: 'rainfall', label: 'Rainfall Deviation', unit: '%', color: '#3b82f6', desc: 'Deviation from historical mean precipitation' },
    { id: 'heatwave', label: 'Heatwave Frequency', unit: ' days', color: '#f59e0b', desc: 'Days per year exceeding 40°C' },
    { id: 'water', label: 'Water Scarcity Index', unit: '/10', color: '#06b6d4', desc: 'Composite groundwater and reservoir stress level' },
];

// Helper to generate simulated trend data from 1980 to 2026
const generateTrendData = (cityId, metricId) => {
    const years = Array.from({ length: 10 }, (_, i) => 1980 + i * 5).concat([2026]);
    
    // Seeded random helper based on city + metric
    const seed = cityId.charCodeAt(0) + metricId.charCodeAt(0);
    const random = (idx) => {
        const x = Math.sin(seed + idx) * 10000;
        return x - Math.floor(x);
    };

    let base, growth, noise;
    if (metricId === 'temp') {
        // Temperature starts between 20°C and 27°C, grows by 1.2 to 2.2 degrees
        base = cityId === 'srinagar' ? 13.5 : cityId === 'bengaluru' ? 22.0 : 25.5;
        growth = 1.2 + random(0) * 1.0;
        noise = 0.3;
    } else if (metricId === 'rainfall') {
        // Rainfall deviation starts near 0, fluctuates and shows irregular extreme spikes
        base = 0;
        growth = 5 + random(1) * 15; // Shift in precipitation patterns
        noise = 12.0;
    } else if (metricId === 'heatwave') {
        // Heatwave frequency starts low (e.g. 10 days), rises to 30-50 days
        base = cityId === 'srinagar' ? 0 : cityId === 'bengaluru' ? 2 : cityId === 'delhi' || cityId === 'jaipur' ? 25 : 12;
        growth = cityId === 'srinagar' ? 4 : cityId === 'bengaluru' ? 8 : 22 + random(2) * 15;
        noise = 5.0;
    } else {
        // Water scarcity starts low (2/10), escalates rapidly to high stress (7-9/10)
        base = cityId === 'srinagar' ? 1.5 : 3.0;
        growth = 4.5 + random(3) * 2.0;
        noise = 0.5;
    }

    return years.map((year, i) => {
        const progress = i / (years.length - 1);
        let val;
        if (metricId === 'temp') {
            val = base + progress * growth + (random(i) - 0.5) * noise;
        } else if (metricId === 'rainfall') {
            val = base + (progress - 0.2) * growth + (random(i) - 0.5) * noise * 2;
        } else if (metricId === 'heatwave') {
            val = Math.max(0, Math.round(base + progress * growth + (random(i) - 0.5) * noise));
        } else {
            val = Math.min(10, base + progress * growth + (random(i) - 0.5) * noise);
        }
        return { year, value: parseFloat(val.toFixed(2)) };
    });
};

/* --- Specific commentaries for each combination --- */
const getAgentAnalysis = (city, metric) => {
    const cityName = city.name;
    const metricName = metric.label;

    if (metric.id === 'temp') {
        if (city.id === 'delhi' || city.id === 'jaipur') {
            return `The **Climate Analysis Agent** notes that **${cityName}** shows a severe warming slope. Rapid urban sprawl (Urban Heat Island effect), reduction in Aravalli forest buffers, and high concrete densities have accelerated surface heating, contributing to a net temperature increase of over **+1.8°C** since 1980.`;
        }
        if (city.id === 'srinagar') {
            return `The **Climate Analysis Agent** highlights that glacial retreat and reduced winter snow cover in the western Himalayas have triggered a temperature increase of **+1.5°C** in **Srinagar**. This impacts local horticulture and hydrology schedules severely.`;
        }
        return `The **Climate Analysis Agent** notes a steady warming trend in **${cityName}** (+1.2°C to +1.4°C since 1980), primarily attributed to increased carbon aerosols and macro-climatic changes across the Indian peninsula.`;
    }

    if (metric.id === 'rainfall') {
        if (city.id === 'mumbai' || city.id === 'kolkata' || city.id === 'chennai') {
            return `Monsoon trajectory shifts are highly evident in coastal **${cityName}**. The data shows erratic rainfall anomalies, characterized by fewer overall rainy days but extreme high-intensity deluge events. This coastal warming increases ocean moisture flux, exacerbating urban flash flood vulnerabilities.`;
        }
        return `Precipitation patterns in **${cityName}** indicate high instability. Prolonged dry spells followed by sudden heavy cloudbursts suggest an alteration in the conventional monsoon circulation dynamics due to warming air currents.`;
    }

    if (metric.id === 'heatwave') {
        if (city.id === 'delhi' || city.id === 'jaipur') {
            return `Extreme heat alerts are escalating in **${cityName}**. The annual count of days surpassing 40°C has risen from ~25 to over 50. Persistent dry winds from the Thar desert combined with high global emissions sustain these dry heat domes for longer periods.`;
        }
        if (city.id === 'bengaluru') {
            return `Historically temperate **Bengaluru** is showing a marked increase in heat occurrences. Days exceeding comfort limits are rising, with extreme heat days climbing from nearly zero in 1980 to over 10-12 days annually, disrupting local micro-climates.`;
        }
        return `Heatwave indices indicate a lengthening of summer peaks in **${cityName}**. The risk assessment agent flags these trends as critical threats to labor productivity and public health infrastructure.`;
    }

    // Water scarcity
    if (city.id === 'chennai' || city.id === 'delhi' || city.id === 'hyderabad') {
        return `Severe ground water depletion is documented in **${cityName}**. Excessive urbanization, lake encroachments, and delayed monsoons have led to critical water stress (scoring **8.5/10** on our index). Rainwater harvesting and aquifer recharge policies are urgently required.`;
    }
    return `Aquifer drawdown rates in **${cityName}** indicate increasing vulnerability. Local reservoir storage capacities fluctuate heavily, reflecting high vulnerability during extended dry seasons.`;
};

export default function ClimateTrends() {
    const [selectedCity, setSelectedCity] = useState(CITIES[0]);
    const [selectedMetric, setSelectedMetric] = useState(METRICS[0]);
    const [hoveredData, setHoveredData] = useState(null);

    const trendData = useMemo(() => {
        return generateTrendData(selectedCity.id, selectedMetric.id);
    }, [selectedCity, selectedMetric]);

    const analysis = useMemo(() => {
        return getAgentAnalysis(selectedCity, selectedMetric);
    }, [selectedCity, selectedMetric]);

    // SVG Layout dimensions
    const chartLayout = useMemo(() => {
        const width = 800;
        const height = 300;
        const paddingLeft = 60;
        const paddingRight = 40;
        const paddingTop = 40;
        const paddingBottom = 40;

        const values = trendData.map(d => d.value);
        const maxVal = Math.max(...values) * 1.1;
        const minVal = Math.min(0, Math.min(...values) * 0.9);
        const range = maxVal - minVal || 1;

        const points = trendData.map((d, i) => {
            const x = paddingLeft + (i / (trendData.length - 1)) * (width - paddingLeft - paddingRight);
            const y = height - paddingBottom - ((d.value - minVal) / range) * (height - paddingTop - paddingBottom);
            return { x, y, value: d.value, year: d.year };
        });

        const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

        return { width, height, paddingLeft, paddingRight, paddingTop, paddingBottom, points, linePath, minVal, maxVal };
    }, [trendData]);

    return (
        <div className="climate-trends">
            <div className="container">
                <SectionHeader
                    tag="Climate Analytics"
                    title="Historical Climate Trends"
                    description="Analyze historical climate variables in Indian cities from 1980 to 2026."
                />

                {/* Filters Row */}
                <div className="trends__filters">
                    <div className="trends__filter-group">
                        <label className="trends__filter-label">Select City</label>
                        <div className="trends__select-wrap">
                            <select
                                className="trends__select"
                                value={selectedCity.id}
                                onChange={(e) => {
                                    const city = CITIES.find(c => c.id === e.target.value);
                                    if (city) setSelectedCity(city);
                                }}
                            >
                                {CITIES.map(c => (
                                    <option key={c.id} value={c.id}>{c.name} ({c.region} India)</option>
                                ))}
                            </select>
                            <svg className="select-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="6 9 12 15 18 9" />
                            </svg>
                        </div>
                    </div>

                    <div className="trends__filter-group">
                        <label className="trends__filter-label">Select Variable</label>
                        <div className="trends__select-wrap">
                            <select
                                className="trends__select"
                                value={selectedMetric.id}
                                onChange={(e) => {
                                    const metric = METRICS.find(m => m.id === e.target.value);
                                    if (metric) setSelectedMetric(metric);
                                }}
                            >
                                {METRICS.map(m => (
                                    <option key={m.id} value={m.id}>{m.label}</option>
                                ))}
                            </select>
                            <svg className="select-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="6 9 12 15 18 9" />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* Chart and Analysis Panel */}
                <div className="trends__dashboard">
                    {/* SVG Chart */}
                    <div className="trends__chart-card">
                        <div className="trends__chart-header">
                            <div>
                                <h3 className="trends__chart-title">{selectedMetric.label} Trend</h3>
                                <p className="trends__chart-subtitle">{selectedMetric.desc} — {selectedCity.name}</p>
                            </div>
                            <div className="trends__metric-badge" style={{ background: selectedMetric.color + '15', color: selectedMetric.color }}>
                                {trendData[trendData.length - 1].value}{selectedMetric.unit} (Current)
                            </div>
                        </div>

                        <div className="trends__svg-container">
                            <svg viewBox={`0 0 ${chartLayout.width} ${chartLayout.height}`} width="100%" height="100%">
                                <defs>
                                    <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor={selectedMetric.color} stopOpacity="0.2" />
                                        <stop offset="100%" stopColor={selectedMetric.color} stopOpacity="0.0" />
                                    </linearGradient>
                                </defs>

                                {/* Gridlines */}
                                <line x1={chartLayout.paddingLeft} y1={chartLayout.paddingTop} x2={chartLayout.width - chartLayout.paddingRight} y2={chartLayout.paddingTop} stroke="var(--color-border-light)" strokeWidth="1" />
                                <line x1={chartLayout.paddingLeft} y1={(chartLayout.height) / 2} x2={chartLayout.width - chartLayout.paddingRight} y2={(chartLayout.height) / 2} stroke="var(--color-border-light)" strokeWidth="1" />
                                <line x1={chartLayout.paddingLeft} y1={chartLayout.height - chartLayout.paddingBottom} x2={chartLayout.width - chartLayout.paddingRight} y2={chartLayout.height - chartLayout.paddingBottom} stroke="var(--color-border-light)" strokeWidth="1" />

                                {/* Area under line */}
                                <path
                                    d={`${chartLayout.linePath} L ${chartLayout.points[chartLayout.points.length-1].x} ${chartLayout.height - chartLayout.paddingBottom} L ${chartLayout.points[0].x} ${chartLayout.height - chartLayout.paddingBottom} Z`}
                                    fill="url(#trendGrad)"
                                />

                                {/* Trend line */}
                                <path
                                    d={chartLayout.linePath}
                                    fill="none"
                                    stroke={selectedMetric.color}
                                    strokeWidth="3.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />

                                {/* Interactive circles */}
                                {chartLayout.points.map((pt, idx) => (
                                    <g key={idx} onMouseEnter={() => setHoveredData(pt)} onMouseLeave={() => setHoveredData(null)}>
                                        <circle
                                            cx={pt.x}
                                            cy={pt.y}
                                            r={hoveredData?.year === pt.year ? 7 : 4.5}
                                            fill={selectedMetric.color}
                                            stroke="#ffffff"
                                            strokeWidth="2.5"
                                            style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
                                        />
                                        {/* Large hover trigger */}
                                        <rect
                                            x={pt.x - 20}
                                            y={chartLayout.paddingTop}
                                            width="40"
                                            height={chartLayout.height - chartLayout.paddingTop - chartLayout.paddingBottom}
                                            fill="transparent"
                                            style={{ cursor: 'pointer' }}
                                        />
                                    </g>
                                ))}

                                {/* Y-Axis Text */}
                                <text x={chartLayout.paddingLeft - 10} y={chartLayout.paddingTop + 5} textAnchor="end" fontSize="10" fontWeight="600" fill="var(--color-text-secondary)">{chartLayout.maxVal.toFixed(1)}{selectedMetric.unit}</text>
                                <text x={chartLayout.paddingLeft - 10} y={chartLayout.height - chartLayout.paddingBottom + 5} textAnchor="end" fontSize="10" fontWeight="600" fill="var(--color-text-secondary)">{chartLayout.minVal.toFixed(1)}{selectedMetric.unit}</text>

                                {/* X-Axis labels */}
                                {chartLayout.points.map((pt, idx) => (
                                    <text
                                        key={idx}
                                        x={pt.x}
                                        y={chartLayout.height - chartLayout.paddingBottom + 22}
                                        textAnchor="middle"
                                        fontSize="10"
                                        fontWeight="600"
                                        fill="var(--color-text-secondary)"
                                    >
                                        {pt.year}
                                    </text>
                                ))}
                            </svg>

                            {/* Chart Tooltip */}
                            {hoveredData && (
                                <div
                                    className="trends__tooltip"
                                    style={{
                                        left: `${(hoveredData.x / chartLayout.width) * 100}%`,
                                        top: `${hoveredData.y - 30}px`,
                                        borderColor: selectedMetric.color
                                    }}
                                >
                                    <strong>{hoveredData.year}</strong>: {hoveredData.value}{selectedMetric.unit}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* AI Agent Analysis Box */}
                    <div className="trends__analysis-card">
                        <div className="trends__agent-header">
                            <div className="trends__agent-avatar">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="10" />
                                    <line x1="12" y1="16" x2="12" y2="12" />
                                    <line x1="12" y1="8" x2="12.01" y2="8" />
                                </svg>
                            </div>
                            <div>
                                <h4 className="trends__agent-title">Climate Analysis Agent</h4>
                                <span className="trends__agent-subtitle">Multi-Agent Intelligence Core</span>
                            </div>
                        </div>

                        <div
                            className="trends__agent-body"
                            dangerouslySetInnerHTML={{
                                __html: analysis.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                            }}
                        />

                        <div className="trends__agent-guideline">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-warning)" strokeWidth="2">
                                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                                <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
                            </svg>
                            <p>This graph isolates macro climate change indicators and municipal urbanization indices. Source simulations are compiled from meteorological models and remote sensing proxies.</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
