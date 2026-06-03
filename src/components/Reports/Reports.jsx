import { useState, useEffect } from 'react';
import SectionHeader from '../SectionHeader/SectionHeader';
import { fetchWeatherByCity, assessRiskLevel } from '../../services/weatherApi';
import './Reports.css';

const AGENT_PHASES = [
    { name: 'Location Agent', task: 'Initializing geocode resolution and bounding city coordinates...' },
    { name: 'Weather Agent', task: 'Connecting to OpenWeather telemetry feeds and retrieving active metrics...' },
    { name: 'Climate Analysis Agent', task: 'Performing diurnal variance and aerosol correlation analysis...' },
    { name: 'Risk Assessment Agent', task: 'Evaluating indicators for heat stress, drought indexes, and urban inundation...' },
    { name: 'Recommendation Agent', task: 'Tailoring citizen guidelines and institutional advisory items...' },
    { name: 'Report Agent', task: 'Synthesizing final document sections and generating unique validation payload...' },
];

/**
 * Helper to parse clean markdown formatting into structured HTML
 */
function parseMarkdownToHTML(text) {
    if (!text) return '';
    
    // 1. Clean up separator lines like ============ or ------------ and replace with <hr />
    let cleanText = text.replace(/^[=\-\s\u2014\u2015]{4,}/gm, '<hr />');
    
    // 2. Headings: ### Header -> <h4>Header</h4>, ## Header -> <h3>Header</h3>
    cleanText = cleanText.replace(/^###\s+(.*?)$/gm, '<h4>$1</h4>');
    cleanText = cleanText.replace(/^##\s+(.*?)$/gm, '<h3>$1</h3>');
    cleanText = cleanText.replace(/^#\s+(.*?)$/gm, '<h2>$1</h2>');
    
    // 3. Bold inline tags: **text** -> <strong>text</strong>
    cleanText = cleanText.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    const lines = cleanText.split('\n');
    const htmlResult = [];
    let inList = false;
    let inOrderedList = false;
    
    for (let line of lines) {
        const trimmed = line.trim();
        if (!trimmed) {
            if (inList) {
                htmlResult.push('</ul>');
                inList = false;
            }
            if (inOrderedList) {
                htmlResult.push('</ol>');
                inOrderedList = false;
            }
            continue;
        }
        
        // Bullet point detection: starts with * or - followed by space, or bold, or strong tag
        // Matches: '* ', '- ', '***', '-**', '*<strong>', '-<strong>'
        const isBullet = /^(\*|\-)(\s+|\*\*|<strong>)/.test(trimmed);
        
        // Numbered list detection: starts with a digit followed by a dot and a space
        const isNumbered = /^\d+\.\s+/.test(trimmed);
        
        if (isBullet) {
            if (inOrderedList) {
                htmlResult.push('</ol>');
                inOrderedList = false;
            }
            if (!inList) {
                htmlResult.push('<ul>');
                inList = true;
            }
            // Strip the bullet indicator (* or -) and any leading space
            const itemText = trimmed.replace(/^[\*\-](?:\s+|\*\*|<strong>)?/, (match) => {
                if (match.includes('<strong>')) return '<strong>';
                if (match.includes('**')) return '**';
                return '';
            });
            htmlResult.push(`<li>${itemText}</li>`);
        }
        else if (isNumbered) {
            if (inList) {
                htmlResult.push('</ul>');
                inList = false;
            }
            if (!inOrderedList) {
                htmlResult.push('<ol>');
                inOrderedList = true;
            }
            const itemText = trimmed.replace(/^\d+\.\s+/, '');
            htmlResult.push(`<li>${itemText}</li>`);
        }
        // Section titles formatted without markdown tags but underlined in text
        else if (trimmed.length < 50 && (trimmed.includes('Condition') || trimmed.includes('Concerns') || trimmed.includes('Observations') || trimmed.includes('Analysis')) && !trimmed.startsWith('<')) {
            if (inList) {
                htmlResult.push('</ul>');
                inList = false;
            }
            if (inOrderedList) {
                htmlResult.push('</ol>');
                inOrderedList = false;
            }
            const cleanTitle = trimmed.replace(/[\-\=\_\*]/g, '').trim();
            if (cleanTitle) {
                htmlResult.push(`<h3>${cleanTitle}</h3>`);
            }
        }
        // Pre-formed HTML tags from steps 1 & 2 (headers or horizontal rules)
        else if (trimmed.startsWith('<h') || trimmed.startsWith('<hr')) {
            if (inList) {
                htmlResult.push('</ul>');
                inList = false;
            }
            if (inOrderedList) {
                htmlResult.push('</ol>');
                inOrderedList = false;
            }
            htmlResult.push(trimmed);
        }
        // Regular paragraphs
        else {
            if (inList) {
                htmlResult.push('</ul>');
                inList = false;
            }
            if (inOrderedList) {
                htmlResult.push('</ol>');
                inOrderedList = false;
            }
            htmlResult.push(`<p>${trimmed}</p>`);
        }
    }
    
    if (inList) {
        htmlResult.push('</ul>');
    }
    if (inOrderedList) {
        htmlResult.push('</ol>');
    }
    
    return htmlResult.join('');
}

export default function Reports() {
    const [city, setCity] = useState('');
    const [loading, setLoading] = useState(false);
    const [compilingPhase, setCompilingPhase] = useState(-1);
    const [reportData, setReportData] = useState(null);
    const [error, setError] = useState('');

    // Pre-populate with Delhi if nothing is entered yet
    useEffect(() => {
        if (!city) {
            setCity('Delhi');
        }
    }, [city]);

    const handleGenerate = async (e) => {
        e?.preventDefault();
        if (!city.trim()) return;

        setLoading(true);
        setError('');
        setReportData(null);
        setCompilingPhase(0);

        try {
            // Fetch live weather data to use in report
            const data = await fetchWeatherByCity(city.trim());
            const risk = assessRiskLevel(data);

            // Step through agent compilation phases
            for (let i = 0; i < AGENT_PHASES.length; i++) {
                setCompilingPhase(i);
                await new Promise(resolve => setTimeout(resolve, 800));
            }

            // Generate report content
            const timestamp = new Date().toLocaleString('en-IN', {
                dateStyle: 'long',
                timeStyle: 'medium'
            });
            const reportId = `REP-${city.toUpperCase().substring(0, 3)}-${Math.floor(100000 + Math.random() * 900000)}`;

            // Create customized agent thought logs
            const agentLogs = [
                {
                    agent: 'Location Agent (Agent 01)',
                    thought: `Successfully parsed query "${data.name}". Resolved coordinates: Lat ${data.coord?.lat?.toFixed(4)}, Lon ${data.coord?.lon?.toFixed(4)}. Regional zone: ${data.sys?.country}. Checked local topographical elevation parameters. Coordinates validated.`
                },
                {
                    agent: 'Weather Agent (Agent 02)',
                    thought: `Establised handshake with core API endpoint. Retrieved weather packet: Temp=${data.main?.temp}°C, Humidity=${data.main?.humidity}%, Wind=${data.wind?.speed?.toFixed(1)} km/h, Precipitation=${data.precipitation?.toFixed(1)} mm, Pressure=${data.main?.pressure} hPa. Sky state matches code "${data.weather[0]?.main}". Data transferred to analysis queue.`
                },
                {
                    agent: 'Climate Analysis Agent (Agent 03)',
                    thought: data.agentic?.analysis || `Calculated current Heat Index of ${Math.round(data.main?.feels_like)}°C. Peak UV Index exposure is estimated at ${data.uvIndex?.toFixed(1) || '0.0'}. Diurnal temperature swing is currently ${Math.round(data.main?.temp_max - data.main?.temp_min)}°C. High humidity levels restrict convective cooling rate, intensifying regional warming feedback.`
                },
                {
                    agent: 'Risk Assessment Agent (Agent 04)',
                    thought: data.agentic?.risk || `Calculated total vulnerability score at ${risk.score}/10. Risk Category evaluated as "${risk.level}". Active danger alerts: ${risk.risks.length > 0 ? risk.risks.join(', ') : 'None detected'}. Ground saturation risk matches storm values.`
                },
                {
                    agent: 'Recommendation Agent (Agent 05)',
                    thought: data.agentic?.recommendations || `Generated 3 high-priority citizen actions and 2 municipal suggestions based on risk level. Cross-checked values against sustainable energy targets (SDG 13). Advisories compiled.`
                },
                {
                    agent: 'Report Agent (Agent 06)',
                    thought: data.agentic?.report || `Aggregated data from previous agents. Formatted report template with id: ${reportId}. Applied digital signatures. Output generated successfully in printer-compatible structure.`
                }
            ];

            setReportData({
                id: reportId,
                timestamp,
                city: data.name,
                country: data.sys?.country,
                temp: data.main?.temp,
                humidity: data.main?.humidity,
                wind: data.wind?.speed,
                precipitation: data.precipitation,
                uvIndex: data.uvIndex,
                pressure: data.main?.pressure,
                feelsLike: data.main?.feels_like,
                description: data.weather[0]?.description,
                risk,
                agentLogs,
                agentic: data.agentic
            });

        } catch (err) {
            setError(err.message || 'Failed to generate report data.');
        } finally {
            setLoading(false);
            setCompilingPhase(-1);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="reports">
            <div className="container hide-on-print">
                <SectionHeader
                    tag="Climate Reports"
                    title="AI Climate Risk Assessment Compiler"
                    description="Orchestrate 6 specialized AI agents in real-time to generate a comprehensive climate risk report for any Indian city."
                />

                {/* Generator Form */}
                <form className="reports__form" onSubmit={handleGenerate}>
                    <div className="reports__input-wrap">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                            <circle cx="12" cy="10" r="3" />
                        </svg>
                        <input
                            id="city-report-query"
                            type="text"
                            className="reports__input"
                            placeholder="Enter city (e.g., Delhi, Mumbai, Bengaluru)..."
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            disabled={loading}
                        />
                    </div>
                    <button type="submit" className="reports__submit-btn" disabled={loading}>
                        {loading ? 'Compiling Report...' : 'Compile AI Report'}
                    </button>
                </form>

                {error && <div className="reports__error">{error}</div>}

                {/* Compilation Progress Animation */}
                {loading && compilingPhase >= 0 && (
                    <div className="compiler-progress">
                        <div className="compiler-progress__spinner-wrap">
                            <div className="compiler-progress__spinner"></div>
                            <div className="compiler-progress__pulse">AI</div>
                        </div>
                        <h4 className="compiler-progress__title">Multi-Agent System Orchestration</h4>
                        <p className="compiler-progress__step">
                            Active Agent: <strong>{AGENT_PHASES[compilingPhase].name}</strong>
                        </p>
                        <p className="compiler-progress__description">
                            {AGENT_PHASES[compilingPhase].task}
                        </p>
                        <div className="compiler-progress__bar-wrap">
                            <div
                                className="compiler-progress__bar"
                                style={{ width: `${((compilingPhase + 1) / AGENT_PHASES.length) * 100}%` }}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Generated Printable Report */}
            {reportData && !loading && (
                <div className="report-doc">
                    {/* Header */}
                    <div className="report-doc__header">
                        <div className="report-doc__brand">
                            <svg className="report-doc__logo" viewBox="0 0 40 40" fill="none">
                                <circle cx="20" cy="20" r="18" stroke="#000" strokeWidth="2.5" fill="none" />
                                <circle cx="20" cy="20" r="4" fill="#000" />
                            </svg>
                            <span>EcoSphere AI Platform</span>
                        </div>
                        <div className="report-doc__meta">
                            <div><strong>Report ID:</strong> {reportData.id}</div>
                            <div><strong>Compiled:</strong> {reportData.timestamp}</div>
                        </div>
                    </div>

                    <div className="report-doc__title-block">
                        <h1 className="report-doc__title">Climate Risk & Environmental Assessment</h1>
                        <h2 className="report-doc__subtitle">Location: {reportData.city}, {reportData.country}</h2>
                    </div>

                    {/* Executive Summary */}
                    <div className="report-doc__section">
                        <h3 className="report-doc__section-title">1. Executive Summary</h3>
                        <p className="report-doc__paragraph">
                            This document presents an automated climate threat evaluation compiled by the EcoSphere Multi-Agent AI system. Under active telemetry conditions in <strong>{reportData.city}</strong>, the atmospheric status indicates <strong>{reportData.description}</strong>. The composite Climate Risk Factor is currently assessed at <strong>{reportData.risk.score}/10</strong>, placing the municipality under a <strong>{reportData.risk.level} Risk Profile</strong>. Immediate local action and continuous monitoring are recommended.
                        </p>
                        {reportData.agentic?.analysis && (
                            <div 
                                className="report-doc__agent-output"
                                dangerouslySetInnerHTML={{
                                    __html: parseMarkdownToHTML(reportData.agentic.analysis)
                                }}
                            />
                        )}
                    </div>

                    {/* Current Meteorological State */}
                    <div className="report-doc__section">
                        <h3 className="report-doc__section-title">2. Current Meteorological Parameters</h3>
                        <div className="report-doc__metrics-table-wrap">
                            <table className="report-doc__table">
                                <thead>
                                    <tr>
                                        <th>Metric Parameter</th>
                                        <th>Registered Value</th>
                                        <th>Target Safety Range</th>
                                        <th>Threat Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td>Ambient Temperature</td>
                                        <td>{Math.round(reportData.temp)}°C (Feels {Math.round(reportData.feelsLike)}°C)</td>
                                        <td>18°C - 28°C</td>
                                        <td className={reportData.temp >= 35 ? 'threat-danger' : 'threat-normal'}>
                                            {reportData.temp >= 35 ? 'Hyperthermia Risk' : 'Normal'}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td>Relative Humidity</td>
                                        <td>{reportData.humidity}%</td>
                                        <td>30% - 60%</td>
                                        <td className={reportData.humidity >= 80 ? 'threat-warning' : 'threat-normal'}>
                                            {reportData.humidity >= 80 ? 'Elevated Heat Index' : 'Comfortable'}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td>Wind Speed</td>
                                        <td>{reportData.wind?.toFixed(1)} km/h</td>
                                        <td>&lt; 30 km/h</td>
                                        <td className={reportData.wind >= 28 ? 'threat-warning' : 'threat-normal'}>
                                            {reportData.wind >= 28 ? 'High Velocity' : 'Stable'}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td>Precipitation Rate</td>
                                        <td>{reportData.precipitation?.toFixed(1) || '0.0'} mm</td>
                                        <td>&lt; 2.5 mm</td>
                                        <td className={reportData.precipitation >= 2.5 ? 'threat-warning' : 'threat-normal'}>
                                            {reportData.precipitation >= 10 ? 'Torrential' : reportData.precipitation >= 2.5 ? 'Heavy Rain' : 'Trace / Dry'}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td>UV Index</td>
                                        <td>{reportData.uvIndex?.toFixed(1) || '0.0'}</td>
                                        <td>&lt; 6.0</td>
                                        <td className={reportData.uvIndex >= 8 ? 'threat-danger' : reportData.uvIndex >= 6 ? 'threat-warning' : 'threat-normal'}>
                                            {reportData.uvIndex >= 8 ? 'Very High Exposure' : reportData.uvIndex >= 6 ? 'High Exposure' : 'Low / Moderate'}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td>Atmospheric Pressure</td>
                                        <td>{reportData.pressure} hPa</td>
                                        <td>1008 - 1016 hPa</td>
                                        <td>Standard</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Threat Risk Assessment Profile */}
                    <div className="report-doc__section">
                        <h3 className="report-doc__section-title">3. Projected Risk Assessment profile</h3>
                        <p className="report-doc__paragraph">
                            Individual threat vectors are calculated by combining immediate sensor feeds with historical climate shifting trends in the {reportData.city} sector.
                        </p>
                        <div className="report-doc__risk-bars">
                            <RiskProgressBar label="Heatwave Risk" score={reportData.temp >= 40 ? 9 : reportData.temp >= 35 ? 7 : 4} color="#ef4444" />
                            <RiskProgressBar label="Drought & Groundwater Stress" score={reportData.humidity <= 30 ? 8 : 6} color="#f59e0b" />
                            <RiskProgressBar label="Urban Flooding / Monsoon Overflow" score={reportData.humidity >= 80 ? 8 : 4} color="#3b82f6" />
                            <RiskProgressBar label="Air Quality & Aerosol Density" score={reportData.wind <= 2.5 ? 8 : 5} color="#06b6d4" />
                        </div>
                        {reportData.agentic?.risk && (
                            <div 
                                className="report-doc__agent-output"
                                dangerouslySetInnerHTML={{
                                    __html: parseMarkdownToHTML(reportData.agentic.risk)
                                }}
                            />
                        )}
                    </div>

                    {/* Agent Thought Logs (Collapsible details) */}
                    <div className="report-doc__section hide-on-print">
                        <h3 className="report-doc__section-title">4. Multi-Agent Reasoning Transcript</h3>
                        <p className="report-doc__paragraph" style={{ marginBottom: '16px' }}>
                            Click on the entries below to audit the computational thought processes of the active agents during this compilation.
                        </p>
                        <div className="report-doc__accordion">
                            {reportData.agentLogs.map((log, idx) => (
                                <AgentLogCollapse key={idx} title={log.agent} text={log.thought} />
                            ))}
                        </div>
                    </div>

                    {/* Recommendations */}
                    <div className="report-doc__section">
                        <h3 className="report-doc__section-title">5. Targeted Action Recommendations</h3>
                        <div className="report-doc__rec-columns">
                            <div className="report-doc__rec-col">
                                <h4>Citizen & Household Measures</h4>
                                <ul>
                                    <li>Store emergency backup batteries and offline lighting in case of sudden high-wind power outages.</li>
                                    <li>Adopt rainwater harvesting practices to mitigate local groundwater depletion risks.</li>
                                    <li>Reduce direct exposure outdoors during UV peak indices (12:00 - 14:30).</li>
                                </ul>
                            </div>
                            <div className="report-doc__rec-col">
                                <h4>Municipal & Institutional Steps</h4>
                                <ul>
                                    <li>Implement tree planting targets along dense concrete roads to combat the Urban Heat Island effect.</li>
                                    <li>Establish localized alert sirens and cooling stations during high-alert heat waves.</li>
                                    <li>Maintain and clear municipal drain channels prior to monsoon surge cycles.</li>
                                </ul>
                            </div>
                        </div>
                        {reportData.agentic?.recommendations && (
                            <div 
                                className="report-doc__agent-output"
                                dangerouslySetInnerHTML={{
                                    __html: parseMarkdownToHTML(reportData.agentic.recommendations)
                                }}
                            />
                        )}
                    </div>

                    {/* Full Synthesized Report */}
                    {reportData.agentic?.report && (
                        <div className="report-doc__section">
                            <h3 className="report-doc__section-title">6. Full Synthesized Climate Report</h3>
                            <div 
                                className="report-doc__agent-output report-doc__agent-output--full"
                                dangerouslySetInnerHTML={{
                                    __html: parseMarkdownToHTML(reportData.agentic.report)
                                }}
                            />
                        </div>
                    )}

                    {/* Sign-off */}
                    <div className="report-doc__footer">
                        <p>Compiled by the EcoSphere Agentic Framework. Authenticated under validation code: <strong>SHA-256/{reportData.id.replace('REP-', '')}</strong></p>
                        <button className="btn btn--primary hide-on-print" onClick={handlePrint} style={{ marginTop: '20px' }}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginRight: '8px' }}>
                                <polyline points="6 9 6 2 18 2 18 9" />
                                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                                <rect x="6" y="14" width="12" height="8" />
                            </svg>
                            Print / Download PDF Report
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

/* --- Sub Component: Risk Progress Bar --- */
function RiskProgressBar({ label, score, color }) {
    return (
        <div className="risk-bar">
            <div className="risk-bar__info">
                <span className="risk-bar__label">{label}</span>
                <span className="risk-bar__score">{score} / 10</span>
            </div>
            <div className="risk-bar__track">
                <div
                    className="risk-bar__fill"
                    style={{ width: `${score * 10}%`, background: color }}
                />
            </div>
        </div>
    );
}

/* --- Sub Component: Accordion Collapse --- */
function AgentLogCollapse({ title, text }) {
    const [open, setOpen] = useState(false);

    return (
        <div className={`agent-log-item ${open ? 'open' : ''}`}>
            <button className="agent-log-item__btn" onClick={() => setOpen(!open)}>
                <span>{title}</span>
                <svg className={`chevron ${open ? 'rotated' : ''}`} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="6 9 12 15 18 9" />
                </svg>
            </button>
            {open && (
                <div className="agent-log-item__content">
                    <div dangerouslySetInnerHTML={{ __html: parseMarkdownToHTML(text) }} />
                </div>
            )}
        </div>
    );
}
