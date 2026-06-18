import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import WeatherAnimation from '../WeatherAnimations/WeatherAnimations';
import SectionHeader from '../SectionHeader/SectionHeader';
import { useInView } from '../../hooks/useAnimations';
import {
    fetchWeatherByCity,
    fetchWeatherByCoords,
    getUserLocation,
    getWeatherType,
    assessRiskLevel,
    searchCities,
} from '../../services/weatherApi';
import './Prediction.css';

/* --- SVG Icons --- */
const icons = {
    location: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
        </svg>
    ),
    search: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
    ),
    gps: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="4" />
            <line x1="1.05" y1="12" x2="7" y2="12" /><line x1="17.01" y1="12" x2="22.96" y2="12" />
            <line x1="12" y1="1.05" x2="12" y2="7" /><line x1="12" y1="17.01" x2="12" y2="22.96" />
        </svg>
    ),
    humidity: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
        </svg>
    ),
    wind: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2" />
        </svg>
    ),
    agent: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="10" rx="2" />
            <circle cx="12" cy="5" r="2" />
            <path d="M12 7v4M8 16h.01M16 16h.01" />
        </svg>
    ),
    analysisAgent: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
        </svg>
    ),
    riskAgent: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
    ),
    recommendationAgent: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
    ),
    awarenessAgent: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
    ),
    reportAgent: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" />
        </svg>
    ),
};

const AGENT_CONFIG = [
    {
        key: 'analysis',
        name: 'Climate Analysis Agent',
        role: 'Environmental telemetrist analyzing comfort, humidity, and local climate vectors.',
        iconName: 'analysisAgent'
    },
    {
        key: 'risk',
        name: 'Risk Assessment Agent',
        role: 'Vulnerability specialist identifying heat, drought, and inundation threats.',
        iconName: 'riskAgent'
    },
    {
        key: 'recommendations',
        name: 'Recommendation Agent',
        role: 'Principal sustainability advisor compiling citizen, farmer, and municipal guidelines.',
        iconName: 'recommendationAgent'
    },
    {
        key: 'awareness',
        name: 'Awareness Agent',
        role: 'Climate science educator translating raw atmospheric telemetry into public lessons.',
        iconName: 'awarenessAgent'
    },
    {
        key: 'report',
        name: 'Lead Synthesizer Agent',
        role: 'Chief compiler generating structured, verified risk summaries.',
        iconName: 'reportAgent'
    }
];

const weatherBgs = {
    clear: 'linear-gradient(135deg, #fef9c3 0%, #fde68a 50%, #fbbf24 100%)',
    clouds: 'linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 50%, #94a3b8 100%)',
    rain: 'linear-gradient(135deg, #bfdbfe 0%, #93c5fd 50%, #60a5fa 100%)',
    drizzle: 'linear-gradient(135deg, #c7d2fe 0%, #a5b4fc 50%, #818cf8 100%)',
    thunderstorm: 'linear-gradient(135deg, #475569 0%, #334155 50%, #1e293b 100%)',
    snow: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 50%, #cbd5e1 100%)',
    fog: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 50%, #d1d5db 100%)',
};

const weatherTextColors = {
    clear: '#92400e',
    clouds: '#334155',
    rain: '#1e3a5f',
    drizzle: '#312e81',
    thunderstorm: '#e2e8f0',
    snow: '#475569',
    fog: '#4b5563',
};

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

export default function Prediction() {
    const [city, setCity] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [forecastData, setForecastData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [locating, setLocating] = useState(false);
    const [selectedDayIdx, setSelectedDayIdx] = useState(0);
    const [hoveredPoint, setHoveredPoint] = useState(null);
    const [activeAgent, setActiveAgent] = useState('analysis');

    const wrapperRef = useRef(null);

    // Auto-search recommendations with debounce
    useEffect(() => {
        if (!city.trim() || city.trim().length < 2) {
            setSuggestions([]);
            return;
        }

        const debounceTimer = setTimeout(async () => {
            try {
                const results = await searchCities(city);
                setSuggestions(results);
            } catch (err) {
                console.error('Failed to retrieve suggestions', err);
            }
        }, 250);

        return () => clearTimeout(debounceTimer);
    }, [city]);

    // Close suggestions dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setShowSuggestions(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Load initial city (Delhi) on mount if none loaded
    useEffect(() => {
        if (!forecastData) {
            setLoading(true);
            fetchWeatherByCity('Delhi')
                .then(data => {
                    setForecastData(data);
                    setCity('Delhi');
                })
                .catch(err => {
                    setError('Could not fetch default forecast: ' + err.message);
                })
                .finally(() => {
                    setLoading(false);
                });
        }
    }, [forecastData]);

    // Group 3-hour intervals into 5 distinct days
    const groupedDays = useMemo(() => {
        if (!forecastData) return [];
        const daysMap = {};
        forecastData.list.forEach((item) => {
            const dateStr = item.dt_txt.split(' ')[0];
            if (!daysMap[dateStr]) {
                daysMap[dateStr] = [];
            }
            daysMap[dateStr].push(item);
        });

        return Object.keys(daysMap).slice(0, 5).map((dateStr) => {
            const list = daysMap[dateStr];
            let maxTemp = -999;
            let minTemp = 999;
            let totalHumidity = 0;
            const weatherFreq = {};

            list.forEach((item) => {
                if (item.main.temp_max > maxTemp) maxTemp = item.main.temp_max;
                if (item.main.temp_min < minTemp) minTemp = item.main.temp_min;
                totalHumidity += item.main.humidity;

                const type = getWeatherType(item.weather[0].id);
                weatherFreq[type] = (weatherFreq[type] || 0) + 1;
            });

            // Find most frequent weather condition
            let primaryWeather = 'clear';
            let maxFreq = 0;
            Object.keys(weatherFreq).forEach((type) => {
                if (weatherFreq[type] > maxFreq) {
                    maxFreq = weatherFreq[type];
                    primaryWeather = type;
                }
            });

            // Use middle description of day
            const middleIdx = Math.floor(list.length / 2);
            const description = list[middleIdx]?.weather[0].description || list[0].weather[0].description;
            const mainName = list[middleIdx]?.weather[0].main || list[0].weather[0].main;

            const date = new Date(dateStr);
            const weekday = date.toLocaleDateString('en-IN', { weekday: 'short' });
            const dayMonth = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

            // Assess risks based on middle element (or aggregate)
            const riskAssessment = assessRiskLevel(list[middleIdx]);

            return {
                dateStr,
                weekday,
                dayMonth,
                maxTemp,
                minTemp,
                avgHumidity: Math.round(totalHumidity / list.length),
                primaryWeather,
                description,
                mainName,
                risk: riskAssessment,
                hours: list.map(h => ({
                    time: h.dt_txt.split(' ')[1].substring(0, 5),
                    temp: h.main.temp,
                    humidity: h.main.humidity,
                    wind: h.wind.speed,
                    precipitation: h.precipitation || 0,
                    precipitationProbability: h.precipitation_probability || 0,
                    uvIndex: h.uv_index || 0,
                    description: h.weather[0].description,
                    type: getWeatherType(h.weather[0].id)
                }))
            };
        });
    }, [forecastData]);

    const handleSearch = useCallback(async (e) => {
        e?.preventDefault();
        if (!city.trim()) return;
        setLoading(true);
        setError('');
        setShowSuggestions(false);
        try {
            const data = await fetchWeatherByCity(city.trim());
            setForecastData(data);
            setSelectedDayIdx(0);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [city]);

    const handleSelectSuggestion = useCallback(async (s) => {
        setCity(s.name);
        setSuggestions([]);
        setShowSuggestions(false);
        setLoading(true);
        setError('');
        try {
            const data = await fetchWeatherByCoords(s.latitude, s.longitude, s.name, s.country);
            setForecastData(data);
            setSelectedDayIdx(0);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    const handleGPSDetect = useCallback(async () => {
        setLocating(true);
        setError('');
        setShowSuggestions(false);
        try {
            const { lat, lon } = await getUserLocation();
            setLoading(true);
            const data = await fetchWeatherByCoords(lat, lon);
            setForecastData(data);
            setCity(data.name || '');
            setSelectedDayIdx(0);
        } catch (err) {
            setError(err.message);
        } finally {
            setLocating(false);
            setLoading(false);
        }
    }, []);

    const selectedDay = groupedDays[selectedDayIdx];
    const bannerWeatherType = selectedDay?.primaryWeather || 'clear';
    const bgStyle = selectedDay ? weatherBgs[bannerWeatherType] : 'linear-gradient(135deg, #f0f9ff, #e0f2fe, #bae6fd)';
    const textColor = selectedDay ? weatherTextColors[bannerWeatherType] : '#1e3a5f';

    // Calculate Naval Mission Readiness parameters based on selectedDay weather variables
    const { weatherStability, seaState, visibility, missionReadiness, optimalWindow, maxWind, maxPrecip } = useMemo(() => {
        if (!selectedDay) {
            return {
                weatherStability: 90,
                seaState: 'Good',
                visibility: 'Excellent',
                missionReadiness: 'HIGH',
                optimalWindow: '06:00 - 10:00',
                maxWind: 12,
                maxPrecip: 0
            };
        }

        const hours = selectedDay.hours || [];
        const winds = hours.map(h => h.wind || 0);
        const precips = hours.map(h => h.precipitation || 0);
        const precipProbs = hours.map(h => h.precipitationProbability || 0);

        const maxW = winds.length > 0 ? Math.max(...winds) : 12;
        const maxP = precips.length > 0 ? Math.max(...precips) : 0;
        const avgPrecipProb = precipProbs.length > 0 ? precipProbs.reduce((a, b) => a + b, 0) / precipProbs.length : 0;
        const hasStorm = selectedDay.primaryWeather === 'thunderstorm';
        const hasFog = selectedDay.primaryWeather === 'fog';

        // Weather Stability: starts at 100, drops with storm risk, wind, and rain probability
        let stability = Math.round(100 - (avgPrecipProb * 0.45) - (maxW * 0.6) - (hasStorm ? 30 : 0) - (hasFog ? 15 : 0));
        stability = Math.max(10, Math.min(99, stability)); // clamp

        // Sea State based on wind speeds and swells
        let sea = 'Good';
        if (maxW < 12) sea = 'Good (Calm Swells)';
        else if (maxW < 24) sea = 'Moderate (Slight Swells)';
        else if (maxW < 38) sea = 'Rough (Moderate Swells)';
        else sea = 'Hazardous (Rough Swells)';

        // Visibility based on primary weather
        let vis = 'Excellent';
        if (hasFog) vis = 'Poor (< 1.0 km)';
        else if (hasStorm) vis = 'Poor (1.0 - 2.0 km)';
        else if (selectedDay.primaryWeather === 'rain') vis = 'Moderate (3.0 - 5.0 km)';
        else if (selectedDay.primaryWeather === 'clouds') vis = 'Very Good (8.0 - 10 km)';
        else vis = 'Excellent (> 10 km)';

        // Mission Readiness calculation
        let readiness = 'HIGH';
        if (stability < 50 || maxW >= 35 || hasStorm || hasFog) {
            readiness = 'LOW';
        } else if (stability < 78 || maxW >= 20 || selectedDay.primaryWeather === 'rain') {
            readiness = 'MEDIUM';
        }

        // Find the consecutive 4-hour window with lowest wind speeds
        let bestStartIdx = 0;
        let minWindSum = 9999;
        for (let i = 0; i <= hours.length - 4; i++) {
            const sum = hours.slice(i, i + 4).reduce((acc, h) => acc + h.wind, 0);
            if (sum < minWindSum) {
                minWindSum = sum;
                bestStartIdx = i;
            }
        }
        const startHour = hours[bestStartIdx]?.time || '06:00';
        const endHour = hours[bestStartIdx + 3]?.time || '18:00';
        const optWindow = `${startHour} - ${endHour}`;

        return {
            weatherStability: stability,
            seaState: sea,
            visibility: vis,
            missionReadiness: readiness,
            optimalWindow: optWindow,
            maxWind: maxW,
            maxPrecip: maxP
        };
    }, [selectedDay]);

    // Fallback: Analysis Agent Commentary
    const agentCommentary = useMemo(() => {
        if (!selectedDay) return '';
        const tempDiff = Math.round(selectedDay.maxTemp - selectedDay.minTemp);
        const cityText = forecastData?.name || 'the city';

        let regional = '';
        let concern = '';
        let observation = '';
        let safety = '';

        if (selectedDay.primaryWeather === 'rain' || selectedDay.primaryWeather === 'thunderstorm') {
            regional = `Convective atmospheric instability is dominant across the ${cityText} region.`;
            concern = `Elevated danger of waterlogging in low-lying zones with precipitation probability reaching ${Math.round(Math.max(...selectedDay.hours.map(h => h.precipitationProbability)))}%.`;
            observation = `Local low-pressure systems are triggering wind gusts up to ${Math.max(...selectedDay.hours.map(h => h.wind))} km/h.`;
            safety = `**Safety Precautions**: Wear appropriate rain gear, secure loose outdoor objects, and stay indoors during lightning strikes.`;
        } else if (selectedDay.maxTemp >= 35) {
            regional = `Severe solar radiation and thermal loading are generating intense heat index values.`;
            concern = `High thermal comfort stress warning. Humid conditions at ${selectedDay.avgHumidity}% are limiting natural sweat cooling.`;
            observation = `Persistent anti-cyclonic wind configurations are suppressing cloud formation.`;
            safety = `**Safety Precautions**: Drink plenty of water (at least 3-4 liters) regularly, stay hydrated, wear light cotton fabrics, and apply SPF 30+ sunscreen.`;
        } else {
            regional = `Atmospheric conditions are stable, offering favorable thermal comfort levels.`;
            concern = `Minimal environmental hazards. UV index peaks around solar noon.`;
            observation = `Clear atmospheric visibility and calm wind currents are promoting clear sky dynamics.`;
            safety = `**Safety Precautions**: Apply sunblock if outdoors for extended periods, stay hydrated by drinking water, and check air quality index reports.`;
        }

        return `1. **Regional Climate Condition**: ${regional}
2. **Environmental Concerns**: ${concern}
3. **Observations**: ${observation}
4. ${safety}`;
    }, [selectedDay, forecastData]);

    // Fallback: Risk Assessment Agent Commentary
    const agentRiskCommentary = useMemo(() => {
        if (!selectedDay) return '';
        const cityText = forecastData?.name || 'the city';
        const isRainy = selectedDay.primaryWeather === 'rain' || selectedDay.primaryWeather === 'thunderstorm';
        const isHot = selectedDay.maxTemp >= 35;

        let heatRisk = isHot ? 'High: High diurnal temperature peaks increase heat stress risks.' : 'Low: Temperatures remain within safe seasonal ranges.';
        let floodRisk = isRainy ? 'High: Convective cloudbursts will exceed municipal drainage capacities.' : 'Low: No heavy precipitation is forecast.';
        let droughtRisk = selectedDay.avgHumidity < 30 ? 'Moderate: Low atmospheric humidity increases land transpiration.' : 'Low: Relative humidity is stable.';
        let safetyPrec = isHot 
            ? '**Safety Precautions**: Limit outdoor exposure from 11 AM to 4 PM. Stay hydrated by drinking plenty of water and electrolyte fluids.'
            : isRainy
                ? '**Safety Precautions**: Avoid traversing flooded streets and stay clear of open electrical poles.'
                : '**Safety Precautions**: Standard wellness steps. Keep drinking water regularly to maintain hydration.';

        return `1. **Heatwave & Thermal Stress Risk**: ${heatRisk}
2. **Flood & Drainage Inundation Risk**: ${floodRisk}
3. **Water Scarcity & Drought Risk**: ${droughtRisk}
4. **Air Quality & Safety Precautions**: ${safetyPrec}`;
    }, [selectedDay, forecastData]);

    // Fallback: Recommendation Agent Commentary
    const agentRecsCommentary = useMemo(() => {
        if (!selectedDay) return '';
        const isRainy = selectedDay.primaryWeather === 'rain' || selectedDay.primaryWeather === 'thunderstorm';
        const isHot = selectedDay.maxTemp >= 35;

        let citizen = isHot 
            ? 'Avoid strenuous physical activity during midday peak sun hours. Keep indoor spaces shaded and well-ventilated.'
            : isRainy
                ? 'Store emergency backup lights, dry food rations, and verify battery backups in case of power cut advisories.'
                : 'Enjoy outdoor activities but remember to carry standard sun protection.';
        
        let farmer = isHot
            ? 'Conduct agricultural watering sessions exclusively during early morning or late evening to curb soil moisture evaporation.'
            : isRainy
                ? 'Clear all drainage trenches in fields to prevent stagnant water root rot in sensitive crops.'
                : 'Adopt standard drip irrigation practices to conserve water.';

        let municipal = isHot
            ? 'Open public cooling centers and check urban grid loads to prevent electrical brownouts.'
            : isRainy
                ? 'Pre-position water pumps at known low-lying waterlogging zones and secure weak structures.'
                : 'Continue city green space maintenance and verify tree cover targets.';

        let safety = isHot
            ? '**Safety Precautions**: Drink water frequently to avoid dehydration, wear sunglasses, and avoid caffeinated drinks.'
            : isRainy
                ? '**Safety Precautions**: Keep rain gear handy, watch for wet floor warnings, and check transit schedules.'
                : '**Safety Precautions**: Stay hydrated, check local weather updates, and practice water conservation.';

        return `1. **Citizens & Households**: ${citizen}
2. **Farmers & Agriculture**: ${farmer}
3. **Water Conservation & Municipal Steps**: ${municipal}
4. ${safety}`;
    }, [selectedDay, forecastData]);

    // Fallback: Awareness Agent Commentary
    const agentAwareCommentary = useMemo(() => {
        if (!selectedDay) return '';
        const cityText = forecastData?.name || 'the city';
        const isHot = selectedDay.maxTemp >= 35;
        const isRainy = selectedDay.primaryWeather === 'rain' || selectedDay.primaryWeather === 'thunderstorm';

        let context = isHot
            ? `High temperatures are caused by high solar radiation levels, coupled with calm wind streams.`
            : isRainy
                ? `Heavy rain is triggered by local convective cooling and moisture-heavy wind flows.`
                : `Favorable temperatures are caused by balanced wind and solar radiation dynamics.`;

        let connection = isHot
            ? `Rising temperatures reflect the broader regional heating trends commonly observed during recent years.`
            : isRainy
                ? `Intense short-term precipitation patterns align with the increase in extreme weather events.`
                : `Stable weather patterns align with standard regional climate expectations.`;

        let lesson = `Sustainable water conservation is essential to build climate resilience against seasonal shifts.`;

        let safety = isHot
            ? `**Daily Safety Practice**: Keep a water bottle close. Drinking water regularly is a simple habit that protects against heat exhaustion.`
            : isRainy
                ? `**Daily Safety Practice**: Stay aware of localized drainage updates. Avoid contact with accumulated outdoor water.`
                : `**Daily Safety Practice**: Carry water to stay hydrated and support community tree planting drives.`;

        return `1. **Environmental Context**: ${context}
2. **Climate Connection**: ${connection}
3. **Sustainability Lesson**: ${lesson}
4. ${safety}`;
    }, [selectedDay, forecastData]);

    // Fallback: Lead Synthesizer Agent Commentary (Report)
    const agentReportCommentary = useMemo(() => {
        if (!selectedDay) return '';
        const cityText = forecastData?.name || 'the city';
        const risk = selectedDay.risk;
        const isHot = selectedDay.maxTemp >= 35;
        const isRainy = selectedDay.primaryWeather === 'rain' || selectedDay.primaryWeather === 'thunderstorm';

        let summary = `EcoSphere AI has compiled the climate assessment for ${cityText}. Relative Risk Rating: ${risk.score}/10 (${risk.level} Risk).`;
        let meteorological = `Ambient temperatures peak at ${Math.round(selectedDay.maxTemp)}°C with relative humidity at ${selectedDay.avgHumidity}%.`;
        let profile = isHot
            ? 'Potential danger signs include prolonged heat strain and high UV index levels.'
            : isRainy
                ? 'Convective rainfalls require immediate flood defense precautions.'
                : 'Weather conditions remain stable across the urban sector.';
        
        let safety = isHot
            ? '**Safety Precautions**: Maintain high fluid intake (drink water), stay in shaded areas, and look out for vulnerable citizens.'
            : isRainy
                ? '**Safety Precautions**: Carry umbrellas, secure electrical equipment, and avoid flooded underpasses.'
                : '**Safety Precautions**: Stay hydrated by drinking water and keep supporting local green initiatives.';

        return `1. **Executive Summary**: ${summary}
2. **Meteorological Context**: ${meteorological}
3. **Projected Risk Assessment Profile**: ${profile}
4. ${safety}`;
    }, [selectedDay, forecastData]);

    const fallbacks = useMemo(() => ({
        analysis: agentCommentary,
        risk: agentRiskCommentary,
        recommendations: agentRecsCommentary,
        awareness: agentAwareCommentary,
        report: agentReportCommentary
    }), [agentCommentary, agentRiskCommentary, agentRecsCommentary, agentAwareCommentary, agentReportCommentary]);

    const activeCommentaryContent = forecastData?.agentic?.[activeAgent] || fallbacks[activeAgent];

    // Create SVG path points for selected day's hours
    const chartPoints = useMemo(() => {
        if (!selectedDay) return { tempPath: '', humPath: '', coords: [] };
        const width = 800;
        const height = 150;
        const paddingLeft = 50;
        const paddingRight = 50;
        const paddingTop = 30;
        const paddingBottom = 30;

        const hours = selectedDay.hours;
        if (hours.length === 0) return { tempPath: '', humPath: '', coords: [] };

        const temps = hours.map(h => h.temp);
        const hums = hours.map(h => h.humidity);

        const maxT = Math.max(...temps, 30);
        const minT = Math.min(...temps, 15);
        const tempRange = (maxT - minT) || 1;

        const coords = hours.map((h, i) => {
            const x = paddingLeft + (i / (hours.length - 1)) * (width - paddingLeft - paddingRight);
            const yTemp = height - paddingBottom - ((h.temp - minT) / tempRange) * (height - paddingTop - paddingBottom);
            const yHum = height - paddingBottom - (h.humidity / 100) * (height - paddingTop - paddingBottom);
            return {
                x, yTemp, yHum,
                temp: h.temp,
                humidity: h.humidity,
                wind: h.wind,
                precipitation: h.precipitation,
                precipitationProbability: h.precipitationProbability,
                uvIndex: h.uvIndex,
                time: h.time,
                type: h.type,
                desc: h.description
            };
        });

        // Path generators
        const tempPath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.yTemp}`).join(' ');
        const humPath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.yHum}`).join(' ');

        return { tempPath, humPath, coords };
    }, [selectedDay]);

    return (
        <div className="prediction">
            {/* Weather Banner Background */}
            <div className="prediction__banner" style={{ background: bgStyle }}>
                <WeatherAnimation type={bannerWeatherType} />
                <div className="prediction__banner-content" style={{ color: textColor }}>
                    {/* Search Panel with Autocomplete */}
                    <div className="prediction__search-area" ref={wrapperRef}>
                        <form className="prediction__search-form" onSubmit={handleSearch}>
                            <div className="prediction__search-input-wrap">
                                {icons.search}
                                <input
                                    id="city-forecast-input"
                                    type="text"
                                    className="prediction__search-input"
                                    placeholder="Search forecast (e.g., Kolkata, Jaipur, Chennai)..."
                                    value={city}
                                    onChange={(e) => {
                                        setCity(e.target.value);
                                        setShowSuggestions(true);
                                    }}
                                    onFocus={() => setShowSuggestions(true)}
                                    autoComplete="off"
                                />
                            </div>
                            <button type="submit" className="prediction__search-btn" disabled={loading}>
                                {loading ? 'Searching...' : 'Search'}
                            </button>
                            <button
                                type="button"
                                className="prediction__gps-btn"
                                onClick={handleGPSDetect}
                                disabled={locating}
                            >
                                {icons.gps}
                                <span>{locating ? 'Locating...' : 'My Location'}</span>
                            </button>
                        </form>

                        {/* Autocomplete suggestions dropdown */}
                        {showSuggestions && suggestions.length > 0 && (
                            <ul className="prediction__suggestions">
                                {suggestions.map((s) => (
                                    <li
                                        key={`${s.latitude}-${s.longitude}`}
                                        className="prediction__suggestion-item"
                                        onClick={() => handleSelectSuggestion(s)}
                                    >
                                        <span className="suggestion-name">{s.name}</span>
                                        <span className="suggestion-meta">
                                            {s.admin1 ? `${s.admin1}, ` : ''}{s.country}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}

                        {error && <div className="prediction__error">{error}</div>}
                    </div>

                    {/* Quick City Status */}
                    {forecastData && (
                        <div className="prediction__city-overview">
                            <div className="prediction__city-name">
                                {icons.location}
                                <span>{forecastData.name}, {forecastData.sys?.country}</span>
                            </div>
                            <p className="prediction__city-coord">
                                Coordinates: {forecastData.coord?.lat?.toFixed(2)}°N, {forecastData.coord?.lon?.toFixed(2)}°E
                            </p>
                        </div>
                    )}
                </div>
            </div>


            {/* Main Body */}
            {forecastData && (
                <div className="prediction__body">
                    <div className="container">
                        <SectionHeader
                            tag="5-Day Outlook"
                            title="Interactive Weather Prediction"
                            description={`Comprehensive multi-day meteorological projection for ${forecastData.name}`}
                        />

                        {/* 5-Day Card Grid */}
                        <div className="prediction__cards">
                            {groupedDays.map((day, i) => (
                                <div
                                    key={day.dateStr}
                                    className={`prediction-card ${selectedDayIdx === i ? 'active' : ''}`}
                                    onClick={() => setSelectedDayIdx(i)}
                                >
                                    <div className="prediction-card__date">
                                        <span className="prediction-card__weekday">{day.weekday}</span>
                                        <span className="prediction-card__day">{day.dayMonth}</span>
                                    </div>
                                    <div className="prediction-card__icon-wrap">
                                        <WeatherMiniIcon type={day.primaryWeather} />
                                    </div>
                                    <div className="prediction-card__temp">
                                        <span className="prediction-card__temp-max">{Math.round(day.maxTemp)}°</span>
                                        <span className="prediction-card__temp-min">{Math.round(day.minTemp)}°</span>
                                    </div>
                                    <div className="prediction-card__desc">
                                        {day.description.charAt(0).toUpperCase() + day.description.slice(1)}
                                    </div>
                                    <div
                                        className="prediction-card__risk"
                                        style={{ color: day.risk.color, borderColor: day.risk.color }}
                                    >
                                        {day.risk.level} Risk
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Analysis Grid */}
                        {selectedDay && (
                            <div className="prediction__analysis-grid">
                                {/* Multi-Agent Insight Center */}
                                <div className="agent-analysis-card">
                                    {/* Multi-Agent Selector Tabs */}
                                    <div className="agent-analysis-card__tabs">
                                        {AGENT_CONFIG.map((agent) => (
                                            <button
                                                key={agent.key}
                                                type="button"
                                                className={`agent-tab-btn ${activeAgent === agent.key ? 'active' : ''}`}
                                                onClick={() => setActiveAgent(agent.key)}
                                                title={agent.name}
                                            >
                                                <span className="agent-tab-btn__icon">
                                                    {icons[agent.iconName]}
                                                </span>
                                                <span className="agent-tab-btn__label">
                                                    {agent.name.split(' ')[0]}
                                                </span>
                                            </button>
                                        ))}
                                    </div>

                                    {/* Active Agent Header */}
                                    <div className="agent-analysis-card__header">
                                        <div className="agent-analysis-card__avatar">
                                            {icons[AGENT_CONFIG.find(a => a.key === activeAgent)?.iconName || 'agent']}
                                        </div>
                                        <div>
                                            <h4 className="agent-analysis-card__agent-name">
                                                {AGENT_CONFIG.find(a => a.key === activeAgent)?.name}
                                            </h4>
                                            <p className="agent-analysis-card__agent-role">
                                                {AGENT_CONFIG.find(a => a.key === activeAgent)?.role}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Active Agent Commentary Body */}
                                    <div
                                        key={activeAgent}
                                        className="agent-analysis-card__body agent-body-fade-in"
                                        dangerouslySetInnerHTML={{
                                            __html: parseMarkdownToHTML(activeCommentaryContent)
                                        }}
                                    />
                                    <div className="agent-analysis-card__metrics">
                                        <div className="agent-analysis-card__metric">
                                            {icons.humidity}
                                            <div>
                                                <span className="label">Avg Humidity</span>
                                                <span className="value">{selectedDay.avgHumidity}%</span>
                                            </div>
                                        </div>
                                        <div className="agent-analysis-card__metric">
                                            {icons.wind}
                                            <div>
                                                <span className="label">Max Wind</span>
                                                <span className="value">{Math.max(...selectedDay.hours.map(h => h.wind)).toFixed(1)} km/h</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Hourly Timeline Chart */}
                                <div className="timeline-chart-card">
                                    <h4 className="timeline-chart-card__title">
                                        Hourly Prognosis — {selectedDay.weekday}, {selectedDay.dayMonth}
                                    </h4>
                                    <p className="timeline-chart-card__subtitle">
                                        Hover over data points to review specific atmospheric values
                                    </p>

                                    <div className="chart-wrapper">
                                        <svg viewBox="0 0 800 170" width="100%" height="100%">
                                            <defs>
                                                <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="0%" stopColor="rgba(239, 68, 68, 0.25)" />
                                                    <stop offset="100%" stopColor="rgba(239, 68, 68, 0.0)" />
                                                </linearGradient>
                                                <linearGradient id="humGrad" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="0%" stopColor="rgba(59, 130, 246, 0.2)" />
                                                    <stop offset="100%" stopColor="rgba(59, 130, 246, 0.0)" />
                                                </linearGradient>
                                            </defs>

                                            {/* Gridlines */}
                                            <line x1="50" y1="30" x2="750" y2="30" stroke="var(--color-border-light)" strokeWidth="1" />
                                            <line x1="50" y1="80" x2="750" y2="80" stroke="var(--color-border-light)" strokeWidth="1" />
                                            <line x1="50" y1="130" x2="750" y2="130" stroke="var(--color-border-light)" strokeWidth="1" />

                                            {/* Humidity Area & Line */}
                                            <path
                                                d={`${chartPoints.humPath} L ${chartPoints.coords[chartPoints.coords.length-1]?.x} 130 L ${chartPoints.coords[0]?.x} 130 Z`}
                                                fill="url(#humGrad)"
                                            />
                                            <path
                                                d={chartPoints.humPath}
                                                fill="none"
                                                stroke="#3b82f6"
                                                strokeWidth="2"
                                                strokeDasharray="4 4"
                                                opacity="0.8"
                                            />

                                            {/* Temperature Area & Line */}
                                            <path
                                                d={`${chartPoints.tempPath} L ${chartPoints.coords[chartPoints.coords.length-1]?.x} 130 L ${chartPoints.coords[0]?.x} 130 Z`}
                                                fill="url(#tempGrad)"
                                            />
                                            <path
                                                d={chartPoints.tempPath}
                                                fill="none"
                                                stroke="#ef4444"
                                                strokeWidth="3.5"
                                            />

                                            {/* Interaction Circles */}
                                            {chartPoints.coords.map((pt, idx) => (
                                                <g key={idx} onMouseEnter={() => setHoveredPoint(pt)} onMouseLeave={() => setHoveredPoint(null)}>
                                                    <circle
                                                        cx={pt.x}
                                                        cy={pt.yTemp}
                                                        r={hoveredPoint?.x === pt.x ? 7 : 4}
                                                        fill="#ef4444"
                                                        stroke="#ffffff"
                                                        strokeWidth="2"
                                                        style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
                                                    />
                                                    <circle
                                                        cx={pt.x}
                                                        cy={pt.yHum}
                                                        r={hoveredPoint?.x === pt.x ? 6 : 3}
                                                        fill="#3b82f6"
                                                        stroke="#ffffff"
                                                        strokeWidth="1.5"
                                                        style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
                                                    />
                                                    {/* Invisible larger hover trigger */}
                                                    <rect
                                                        x={pt.x - 20}
                                                        y="10"
                                                        width="40"
                                                        height="130"
                                                        fill="transparent"
                                                        style={{ cursor: 'pointer' }}
                                                    />
                                                </g>
                                            ))}

                                            {/* X-Axis labels */}
                                            {chartPoints.coords.map((pt, idx) => (
                                                <text
                                                    key={idx}
                                                    x={pt.x}
                                                    y="155"
                                                    textAnchor="middle"
                                                    fontSize="10"
                                                    fill="var(--color-text-secondary)"
                                                    fontWeight="500"
                                                >
                                                    {pt.time}
                                                </text>
                                            ))}
                                        </svg>

                                        {/* Tooltip Popup */}
                                        {hoveredPoint && (
                                            <div
                                                className="chart-tooltip"
                                                style={{
                                                    left: `${(hoveredPoint.x / 800) * 100}%`,
                                                    top: `${Math.min(hoveredPoint.yTemp, hoveredPoint.yHum) - 35}px`
                                                }}
                                            >
                                                <div className="tooltip-time">{hoveredPoint.time} hrs</div>
                                                <div className="tooltip-value temp"><span className="dot temp"></span>Temp: <strong>{Math.round(hoveredPoint.temp)}°C</strong></div>
                                                <div className="tooltip-value hum"><span className="dot hum"></span>Humidity: <strong>{hoveredPoint.humidity}%</strong></div>
                                                <div className="tooltip-value wind"><span className="dot" style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: '#06b6d4', marginRight: '5px' }}></span>Wind: <strong>{hoveredPoint.wind?.toFixed(1)} km/h</strong></div>
                                                <div className="tooltip-value uv"><span className="dot" style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: '#ea580c', marginRight: '5px' }}></span>UV Index: <strong>{hoveredPoint.uvIndex?.toFixed(1)}</strong></div>
                                                {hoveredPoint.precipitation > 0 && (
                                                    <div className="tooltip-value precip"><span className="dot" style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: '#3b82f6', marginRight: '5px' }}></span>Rain: <strong>{hoveredPoint.precipitation?.toFixed(1)} mm ({hoveredPoint.precipitationProbability}%)</strong></div>
                                                )}
                                                <div className="tooltip-desc">{hoveredPoint.desc}</div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Legends */}
                                    <div className="chart-legends">
                                        <div className="chart-legend">
                                            <span className="legend-line temp" />
                                            <span>Temperature (°C)</span>
                                        </div>
                                        <div className="chart-legend">
                                            <span className="legend-line hum" />
                                            <span>Humidity (%)</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Section 3: Naval Mission Readiness Index */}
                                <div className="naval-readiness-card">
                                    <div className="naval-readiness-card__header">
                                        <div className="naval-readiness-card__title-group">
                                            <span className="naval-readiness-card__icon">⚓</span>
                                            <div>
                                                <h4 className="naval-readiness-card__title">Naval Mission Readiness Index</h4>
                                                <p className="naval-readiness-card__subtitle">
                                                    Strategic maritime deployment feasibility & marine stability index
                                                </p>
                                            </div>
                                        </div>
                                        <div className="naval-readiness-card__meta">
                                            <div className="naval-meta-item">
                                                <span className="label">Operation Location:</span>
                                                <span className="val">{forecastData.name} ({forecastData.sys?.country})</span>
                                            </div>
                                            <div className="naval-meta-item">
                                                <span className="label">Mission Date:</span>
                                                <span className="val">{selectedDay.weekday}, {selectedDay.dayMonth}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="naval-readiness-card__body">
                                        {/* Metric indicators grid */}
                                        <div className="naval-metrics-grid">
                                            <div className="naval-metric-card">
                                                <span className="naval-metric-card__icon">📊</span>
                                                <div className="naval-metric-card__info">
                                                    <span className="label">Weather Stability</span>
                                                    <span className="value">{weatherStability}%</span>
                                                </div>
                                                <div className="naval-metric-card__bar-wrap">
                                                    <div className="naval-metric-card__bar-fill" style={{ width: `${weatherStability}%`, backgroundColor: weatherStability > 80 ? 'var(--color-success)' : weatherStability > 55 ? 'var(--color-warning)' : 'var(--color-danger)' }} />
                                                </div>
                                            </div>

                                            <div className="naval-metric-card">
                                                <span className="naval-metric-card__icon">🌊</span>
                                                <div className="naval-metric-card__info">
                                                    <span className="label">Sea State</span>
                                                    <span className="value">{seaState}</span>
                                                </div>
                                                <p className="naval-metric-card__subtext">Based on wind speeds & swells</p>
                                            </div>

                                            <div className="naval-metric-card">
                                                <span className="naval-metric-card__icon">👁️</span>
                                                <div className="naval-metric-card__info">
                                                    <span className="label">Visibility</span>
                                                    <span className="value">{visibility}</span>
                                                </div>
                                                <p className="naval-metric-card__subtext">Atmospheric aerosol watch</p>
                                            </div>
                                        </div>

                                        {/* Readiness result banner */}
                                        <div className={`naval-readiness-banner ${missionReadiness.toLowerCase()}`}>
                                            <div className="naval-readiness-banner__status">
                                                <span className="status-label">MISSION READINESS STATUS</span>
                                                <span className="status-value">{missionReadiness}</span>
                                            </div>
                                            <div className="naval-readiness-banner__desc">
                                                {missionReadiness === 'HIGH' && (
                                                    <span>🟢 Safe marine operations. Atmospheric stability is optimal with favorable sea states and high horizontal visibility. Ideal window for all maritime missions.</span>
                                                )}
                                                {missionReadiness === 'MEDIUM' && (
                                                    <span>🟡 Caution advised. Minor convective fluctuations or moderate wind swells detected. Standard missions are feasible with active monitoring.</span>
                                                )}
                                                {missionReadiness === 'LOW' && (
                                                    <span>🔴 Critical alert. Elevated danger from severe wind speeds, high wave swells, or dense atmospheric interference. Mission deployment is suspended.</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Dynamic Operational Planning Assistance */}
                                    <div className="naval-readiness-card__footer">
                                        <h5 className="naval-footer-title">Tactical Guidance & Operational Windows</h5>
                                        <div className="naval-guidance-grid">
                                            <div className="guidance-item">
                                                <span className="guidance-label">Optimal Operational Window</span>
                                                <span className="guidance-value">{optimalWindow}</span>
                                            </div>
                                            <div className="guidance-item">
                                                <span className="guidance-label">Max Gust Speed</span>
                                                <span className="guidance-value">{maxWind.toFixed(1)} km/h</span>
                                            </div>
                                            <div className="guidance-item">
                                                <span className="guidance-label">Precipitation Index</span>
                                                <span className="guidance-value">{maxPrecip > 0 ? `${maxPrecip} mm` : 'Dry Conditions'}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {forecastData.agentic && forecastData.agentic.visualizations && (
                            <section className="prediction__section prediction__section--agentic animate-fade-in" style={{ marginTop: '50px' }}>
                                <SectionHeader
                                    tag="AI Projections"
                                    title="Agentic Climate Decadal Outlook"
                                    description={`Decadal projections and seasonal threat analysis generated by EcoSphere Climate Agents for ${forecastData.name}`}
                                />
                                
                                <div className="agentic-vis-grid">
                                    {/* Line Chart Card */}
                                    <div className="vis-card vis-card--chart">
                                        <h4 className="vis-card__title">Decadal Temperature Anomaly (2030-2080)</h4>
                                        <p className="vis-card__subtitle">Projected temp increase (°C) under SSP1-2.6 (Low) vs SSP5-8.5 (High) scenarios</p>
                                        
                                        <div className="svg-chart-container">
                                            {(() => {
                                                const projections = forecastData.agentic.visualizations.projections || [];
                                                const pointsCount = projections.length;
                                                if (pointsCount === 0) return <p>No projection data available</p>;
                                                
                                                const chartW = 500;
                                                const chartH = 220;
                                                const paddingL = 40;
                                                const paddingR = 20;
                                                const paddingB = 30;
                                                const paddingT = 20;

                                                const drawCoords = projections.map((proj, idx) => {
                                                    const x = paddingL + (idx / (pointsCount - 1)) * (chartW - paddingL - paddingR);
                                                    const yLow = chartH - paddingB - (Math.min(proj.low_emissions_temp_increase, 3.5) / 3.5) * (chartH - paddingT - paddingB);
                                                    const yHigh = chartH - paddingB - (Math.min(proj.high_emissions_temp_increase, 3.5) / 3.5) * (chartH - paddingT - paddingB);
                                                    return { x, yLow, yHigh, ...proj };
                                                });

                                                const pathLow = drawCoords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.yLow}`).join(' ');
                                                const pathHigh = drawCoords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.yHigh}`).join(' ');

                                                return (
                                                    <div className="svg-chart-wrapper">
                                                        <svg viewBox={`0 0 ${chartW} ${chartH}`} width="100%" height="100%">
                                                            <defs>
                                                                <linearGradient id="lowGrad" x1="0" y1="0" x2="0" y2="1">
                                                                    <stop offset="0%" stopColor="rgba(16, 185, 129, 0.15)" />
                                                                    <stop offset="100%" stopColor="rgba(16, 185, 129, 0.0)" />
                                                                </linearGradient>
                                                                <linearGradient id="highGrad" x1="0" y1="0" x2="0" y2="1">
                                                                    <stop offset="0%" stopColor="rgba(239, 68, 68, 0.15)" />
                                                                    <stop offset="100%" stopColor="rgba(239, 68, 68, 0.0)" />
                                                                </linearGradient>
                                                            </defs>
                                                            
                                                            {/* Gridlines */}
                                                            <line x1={paddingL} y1={chartH - paddingB} x2={chartW - paddingR} y2={chartH - paddingB} stroke="var(--color-border-light)" strokeWidth="1" />
                                                            <line x1={paddingL} y1={chartH - paddingB - 45} x2={chartW - paddingR} y2={chartH - paddingB - 45} stroke="var(--color-border-light)" strokeWidth="1" strokeDasharray="3 3" />
                                                            <line x1={paddingL} y1={chartH - paddingB - 90} x2={chartW - paddingR} y2={chartH - paddingB - 90} stroke="var(--color-border-light)" strokeWidth="1" strokeDasharray="3 3" />
                                                            <line x1={paddingL} y1={chartH - paddingB - 135} x2={chartW - paddingR} y2={chartH - paddingB - 135} stroke="var(--color-border-light)" strokeWidth="1" strokeDasharray="3 3" />
                                                            <line x1={paddingL} y1={paddingT} x2={chartW - paddingR} y2={paddingT} stroke="var(--color-border-light)" strokeWidth="1" />

                                                            {/* Y-Axis labels */}
                                                            <text x={paddingL - 8} y={chartH - paddingB + 4} textAnchor="end" fontSize="9" fill="var(--color-text-secondary)" fontWeight="600">0.0°C</text>
                                                            <text x={paddingL - 8} y={chartH - paddingB - 45 + 4} textAnchor="end" fontSize="9" fill="var(--color-text-secondary)" fontWeight="600">1.0°C</text>
                                                            <text x={paddingL - 8} y={chartH - paddingB - 90 + 4} textAnchor="end" fontSize="9" fill="var(--color-text-secondary)" fontWeight="600">2.0°C</text>
                                                            <text x={paddingL - 8} y={chartH - paddingB - 135 + 4} textAnchor="end" fontSize="9" fill="var(--color-text-secondary)" fontWeight="600">3.0°C</text>

                                                            {/* Filled areas */}
                                                            <path d={`${pathLow} L ${drawCoords[drawCoords.length - 1]?.x} ${chartH - paddingB} L ${drawCoords[0]?.x} ${chartH - paddingB} Z`} fill="url(#lowGrad)" />
                                                            <path d={`${pathHigh} L ${drawCoords[drawCoords.length - 1]?.x} ${chartH - paddingB} L ${drawCoords[0]?.x} ${chartH - paddingB} Z`} fill="url(#highGrad)" />

                                                            {/* Line paths */}
                                                            <path d={pathLow} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" />
                                                            <path d={pathHigh} fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />

                                                            {/* X-Axis labels */}
                                                            {drawCoords.map((c, i) => (
                                                                <text key={i} x={c.x} y={chartH - 8} textAnchor="middle" fontSize="10" fill="var(--color-text-secondary)" fontWeight="600">{c.year}</text>
                                                            ))}

                                                            {/* Dots */}
                                                            {drawCoords.map((c, i) => (
                                                                <g key={i}>
                                                                    <circle cx={c.x} cy={c.yLow} r="4.5" fill="#10b981" stroke="#fff" strokeWidth="1.5" />
                                                                    <circle cx={c.x} cy={c.yHigh} r="4.5" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />
                                                                </g>
                                                            ))}
                                                        </svg>
                                                    </div>
                                                );
                                            })()}
                                        </div>

                                        <div className="vis-legend">
                                            <div className="vis-legend-item">
                                                <span className="legend-dot low" />
                                                <span>Low Emissions (SSP1-2.6)</span>
                                            </div>
                                            <div className="vis-legend-item">
                                                <span className="legend-dot high" />
                                                <span>High Emissions (SSP5-8.5)</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Monthly Threat Bar Progress Card */}
                                    <div className="vis-card vis-card--threats">
                                        <h4 className="vis-card__title">Seasonal Climate Threat Matrix</h4>
                                        <p className="vis-card__subtitle">Estimated monthly climate vulnerability index (Scale 1-10)</p>
                                        
                                        <div className="threats-grid">
                                            {forecastData.agentic.visualizations.seasonal_threats?.map((threat, idx) => {
                                                const getThreatColor = (score) => {
                                                    if (score >= 8) return '#ef4444'; // High threat: Red
                                                    if (score >= 5) return '#f59e0b'; // Moderate threat: Amber
                                                    return '#10b981'; // Low threat: Green
                                                };
                                                return (
                                                    <div key={idx} className="threat-bar-item">
                                                        <div className="threat-bar-info">
                                                            <span className="threat-bar-month">{threat.month}</span>
                                                            <span className="threat-bar-score">{threat.threat_level}/10</span>
                                                        </div>
                                                        <div className="threat-bar-track">
                                                            <div 
                                                                className="threat-bar-fill" 
                                                                style={{ 
                                                                    width: `${threat.threat_level * 10}%`, 
                                                                    background: getThreatColor(threat.threat_level),
                                                                    animationDelay: `${idx * 0.05}s`
                                                                }} 
                                                            />
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Coastal Risk / Inland Stress Card */}
                                    {forecastData.agentic.visualizations.coastal_risk?.is_coastal ? (
                                        <div className="vis-card vis-card--coastal">
                                            <div className="coastal-wave-container">
                                                <div className="coastal-wave-wave"></div>
                                                <div className="coastal-wave-wave"></div>
                                            </div>
                                            <div className="coastal-card-content">
                                                <span className="coastal-card-badge">Coastal Hazard Zone</span>
                                                <h4 className="coastal-card-title">Sea Level Rise Threat</h4>
                                                <p className="coastal-card-text">
                                                    By 2080, sea levels near <strong>{forecastData.name}</strong> are projected to rise by up to <strong>{forecastData.agentic.visualizations.coastal_risk.sea_level_rise_cm_2080?.toFixed(1) || '45.0'} cm</strong>. This increases coastal erosion, tidal flooding, and groundwater salinization hazards.
                                                </p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="vis-card vis-card--drought">
                                            <div className="drought-crack-container">
                                                <span className="drought-crack-icon">☀️</span>
                                            </div>
                                            <div className="drought-card-content">
                                                <span className="drought-card-badge">Inland Climate Profile</span>
                                                <h4 className="drought-card-title">Groundwater & Land Stress</h4>
                                                <p className="drought-card-text">
                                                    With a dry inland profile, decadal temperature anomalies will intensify regional evapotranspiration. Soil moisture preservation and active aquifer recharging are critical to mitigate water table depletion.
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </section>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

/* --- Inline Mini SVG weather icons helper --- */
function WeatherMiniIcon({ type }) {
    switch (type) {
        case 'clear':
            return (
                <svg className="mini-icon mini-icon--clear" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2">
                    <circle cx="12" cy="12" r="5" />
                    <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                    <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
                    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
            );
        case 'clouds':
            return (
                <svg className="mini-icon mini-icon--clouds" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
                    <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
                </svg>
            );
        case 'rain':
        case 'drizzle':
            return (
                <svg className="mini-icon mini-icon--rain" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2">
                    <path d="M16 13a4 4 0 0 1-8 0" />
                    <path d="M12 2v4" />
                    <path d="M12 14v6" />
                    <path d="M8 17v4" />
                    <path d="M16 17v4" />
                    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h.5" />
                </svg>
            );
        case 'thunderstorm':
            return (
                <svg className="mini-icon mini-icon--thunder" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#1e293b" strokeWidth="2">
                    <path d="M19 16.9A5 5 0 0 0 18 7h-1.26a8 8 0 1 0-11.62 8.58" />
                    <polyline points="13 11 9 17 12 17 11 23 15 17 12 17 13 11" />
                </svg>
            );
        case 'snow':
            return (
                <svg className="mini-icon mini-icon--snow" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#0ea5e9" strokeWidth="2">
                    <line x1="2" y1="12" x2="22" y2="12" /><line x1="12" y1="2" x2="12" y2="22" />
                    <path d="M20 16l-4-4 4-4M4 8l4 4-4 4M16 4l-4 4-4-4M8 20l4-4 4 4" />
                </svg>
            );
        default:
            return (
                <svg className="mini-icon mini-icon--clear" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2">
                    <circle cx="12" cy="12" r="5" />
                    <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                    <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
                    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
            );
    }
}
