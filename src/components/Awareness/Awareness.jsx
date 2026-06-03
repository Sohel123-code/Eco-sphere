import { useState } from 'react';
import SectionHeader from '../SectionHeader/SectionHeader';
import './Awareness.css';

/* --- Quiz Database --- */
const QUIZ_QUESTIONS = [
    {
        question: 'Which sector is the largest consumer of water in India?',
        options: [
            'Industrial manufacturing',
            'Domestic households',
            'Agriculture and irrigation',
            'Energy generation'
        ],
        answer: 2,
        explanation: 'Agriculture consumes over 80% of India\'s freshwater resources, primarily due to flood irrigation practices in water-intensive crops like paddy and sugarcane.'
    },
    {
        question: 'What is the target of Sustainable Development Goal (SDG) 13?',
        options: [
            'Clean Water and Sanitation',
            'Affordable and Clean Energy',
            'Responsible Consumption',
            'Climate Action'
        ],
        answer: 3,
        explanation: 'SDG 13 stands for "Climate Action," which aims to take urgent action to combat climate change and its impacts globally.'
    },
    {
        question: 'How much water does an average leaking tap waste per year if it drops once per second?',
        options: [
            'Approx 1,000 liters',
            'Approx 11,000 liters',
            'Approx 500 liters',
            'Approx 5,000 liters'
        ],
        answer: 1,
        explanation: 'A tap leaking at one drip per second can waste more than 11,000 liters (3,000 gallons) of water per year—enough for 180+ showers!'
    },
    {
        question: 'What is the average annual carbon footprint of an average Indian citizen?',
        options: [
            'Approx 1.8 metric tons CO2',
            'Approx 4.5 metric tons CO2',
            'Approx 15.5 metric tons CO2',
            'Approx 0.5 metric tons CO2'
        ],
        answer: 0,
        explanation: 'The average Indian citizen generates around 1.8 metric tons of CO2 annually. While lower than the global average (~4.5 tons) or US average (~15 tons), it is rising steadily with industrial growth.'
    },
    {
        question: 'Which practice contributes most directly to replenishing groundwater levels in urban areas?',
        options: [
            'Aerosol filtration',
            'Rainwater harvesting',
            'Drip irrigation in lawns',
            'Solar power installation'
        ],
        answer: 1,
        explanation: 'Rainwater harvesting collects runoff from rooftops and channels it into aquifers, recharging groundwater tables directly and preventing runoff water waste.'
    }
];

const SUSTAINABLE_CARDS = [
    {
        title: 'Water Conservation',
        desc: 'Install low-flow aerators, reuse greywater for gardening, and implement rooftop rainwater harvesting systems to conserve water.',
        icon: (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
        )
    },
    {
        title: 'Energy Efficiency',
        desc: 'Switch to LED lighting, unplug idle electronics, and opt for 5-star BEE rated energy appliances to lower carbon emissions.',
        icon: (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="7" width="20" height="15" rx="2" ry="2" />
                <polyline points="17 2 12 7 7 2" />
            </svg>
        )
    },
    {
        title: 'Green Commuting',
        desc: 'Utilize public metro networks, carpool with coworkers, or switch to electric/hybrid vehicles to reduce vehicle exhaust emissions.',
        icon: (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="12" rx="2" />
                <path d="M12 18v4M8 22h8" />
            </svg>
        )
    },
    {
        title: 'Circular Economy',
        desc: 'Segregate wet and dry waste, compost organic food waste at home, and refuse single-use plastics to reduce landfill burden.',
        icon: (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
        )
    }
];

export default function Awareness() {
    // Tab state
    const [activeTab, setActiveTab] = useState('calculator');

    /* --- Carbon Footprint State --- */
    const [elecBill, setElecBill] = useState('');
    const [transportKm, setTransportKm] = useState('');
    const [vehicleType, setVehicleType] = useState('petrol');
    const [diet, setDiet] = useState('vegetarian');
    const [recycles, setRecycles] = useState(false);
    const [carbonResult, setCarbonResult] = useState(null);

    /* --- Quiz State --- */
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState(null);
    const [isAnswered, setIsAnswered] = useState(false);
    const [score, setScore] = useState(0);
    const [quizFinished, setQuizFinished] = useState(false);

    /* --- Calculate Footprint --- */
    const handleCalculate = (e) => {
        e.preventDefault();
        const bill = parseFloat(elecBill) || 0;
        const km = parseFloat(transportKm) || 0;

        // Formula estimates:
        // Electricity: Bill in INR / 7 (approx rate per unit) = kWh. kWh * 0.82 kg CO2 / 1000 = tons per month. * 12 = tons/year.
        const annualElecTons = ((bill / 7) * 0.82 * 12) / 1000;

        // Transport: Petrol: 0.17 kg/km, Diesel: 0.19 kg/km, Electric: 0.08 kg/km, Two-wheeler: 0.06 kg/km, Public: 0.02 kg/km.
        let factor = 0.17;
        if (vehicleType === 'diesel') factor = 0.19;
        else if (vehicleType === 'electric') factor = 0.08;
        else if (vehicleType === 'twowheeler') factor = 0.06;
        else if (vehicleType === 'public') factor = 0.02;

        const annualTransTons = (km * factor * 12) / 1000;

        // Diet estimates tons CO2 equivalent/year
        let dietTons = 2.0; // vegetarian
        if (diet === 'vegan') dietTons = 1.3;
        else if (diet === 'modmeat') dietTons = 3.2;
        else if (diet === 'heavymeat') dietTons = 4.8;

        // Recycling offset
        const recyclingOffset = recycles ? 0.35 : 0;

        const total = Math.max(0.1, annualElecTons + annualTransTons + dietTons - recyclingOffset);

        // Determine highest source
        let highestSource = 'Electricity';
        if (annualTransTons > annualElecTons && annualTransTons > dietTons) highestSource = 'Transport';
        if (dietTons > annualElecTons && dietTons > annualTransTons) highestSource = 'Diet';

        setCarbonResult({
            total: parseFloat(total.toFixed(2)),
            elec: parseFloat(annualElecTons.toFixed(2)),
            trans: parseFloat(annualTransTons.toFixed(2)),
            diet: parseFloat(dietTons.toFixed(2)),
            offset: recyclingOffset,
            highestSource
        });
    };

    /* --- Quiz Handlers --- */
    const handleAnswerClick = (optionIdx) => {
        if (isAnswered) return;
        setSelectedAnswer(optionIdx);
        setIsAnswered(true);
        if (optionIdx === QUIZ_QUESTIONS[currentQuestion].answer) {
            setScore(prev => prev + 1);
        }
    };

    const handleNextQuestion = () => {
        setIsAnswered(false);
        setSelectedAnswer(null);
        if (currentQuestion + 1 < QUIZ_QUESTIONS.length) {
            setCurrentQuestion(prev => prev + 1);
        } else {
            setQuizFinished(true);
        }
    };

    const handleResetQuiz = () => {
        setCurrentQuestion(0);
        setSelectedAnswer(null);
        setIsAnswered(false);
        setScore(0);
        setQuizFinished(false);
    };

    const getQuizBadge = (s) => {
        if (s === 5) return { name: 'Eco-Champion', desc: 'Flawless climate awareness score!' };
        if (s >= 3) return { name: 'Green Citizen', desc: 'Good environmental knowledge!' };
        return { name: 'Climate Learner', desc: 'Keep researching local climate issues!' };
    };

    const badge = getQuizBadge(score);

    return (
        <div className="awareness">
            <div className="container">
                <SectionHeader
                    tag="Citizen Action"
                    title="Climate Awareness Hub"
                    description="Calculate your ecological footprint, test your knowledge, and adopt sustainable practices for SDG 13."
                />

                {/* Navigation Tabs */}
                <div className="awareness__tabs">
                    <button
                        className={`awareness__tab-btn ${activeTab === 'calculator' ? 'active' : ''}`}
                        onClick={() => setActiveTab('calculator')}
                    >
                        Carbon Calculator
                    </button>
                    <button
                        className={`awareness__tab-btn ${activeTab === 'quiz' ? 'active' : ''}`}
                        onClick={() => setActiveTab('quiz')}
                    >
                        Eco-Awareness Quiz
                    </button>
                    <button
                        className={`awareness__tab-btn ${activeTab === 'practices' ? 'active' : ''}`}
                        onClick={() => setActiveTab('practices')}
                    >
                        Sustainable Practices
                    </button>
                </div>

                {/* TAB 1: Carbon Footprint Calculator */}
                {activeTab === 'calculator' && (
                    <div className="tab-panel calculator-panel">
                        <div className="calculator-layout">
                            {/* Input Form */}
                            <form className="calculator-form" onSubmit={handleCalculate}>
                                <h3 className="calculator-form__title">Household Consumption Calculator</h3>
                                
                                <div className="calculator-form__field">
                                    <label>Average Monthly Electricity Bill (INR)</label>
                                    <input
                                        type="number"
                                        placeholder="e.g. 2500"
                                        value={elecBill}
                                        onChange={(e) => setElecBill(e.target.value)}
                                        min="0"
                                        required
                                    />
                                </div>

                                <div className="calculator-form__field">
                                    <label>Average Monthly Transport Distance (km)</label>
                                    <input
                                        type="number"
                                        placeholder="e.g. 500"
                                        value={transportKm}
                                        onChange={(e) => setTransportKm(e.target.value)}
                                        min="0"
                                        required
                                    />
                                </div>

                                <div className="calculator-form__field">
                                    <label>Primary Vehicle Type</label>
                                    <select value={vehicleType} onChange={(e) => setVehicleType(e.target.value)}>
                                        <option value="petrol">Petrol Sedan/SUV</option>
                                        <option value="diesel">Diesel Sedan/SUV</option>
                                        <option value="electric">Electric Vehicle (EV)</option>
                                        <option value="twowheeler">Two-Wheeler (Motorcycle)</option>
                                        <option value="public">Public Transport (Metro/Bus)</option>
                                    </select>
                                </div>

                                <div className="calculator-form__field">
                                    <label>Diet Style</label>
                                    <select value={diet} onChange={(e) => setDiet(e.target.value)}>
                                        <option value="vegan">Vegan (No animal products)</option>
                                        <option value="vegetarian">Vegetarian (Dairy, no meat)</option>
                                        <option value="modmeat">Moderate Meat (Few times a week)</option>
                                        <option value="heavymeat">Heavy Meat (Daily)</option>
                                    </select>
                                </div>

                                <div className="calculator-form__field checkbox-field">
                                    <input
                                        type="checkbox"
                                        id="recycles"
                                        checked={recycles}
                                        onChange={(e) => setRecycles(e.target.checked)}
                                    />
                                    <label htmlFor="recycles">We actively sort waste and recycle metals/paper/plastics</label>
                                </div>

                                <button type="submit" className="btn btn--primary calc-submit">
                                    Calculate My Footprint
                                </button>
                            </form>

                            {/* Result Display */}
                            <div className="calculator-result-wrap">
                                {carbonResult ? (
                                    <div className="calculator-result">
                                        <h3 className="result-title">Your Annual Footprint</h3>
                                        <div className="result-big-number">
                                            <span>{carbonResult.total}</span>
                                            <span className="unit">Metric Tons CO₂e</span>
                                        </div>

                                        <p className="result-intro">
                                            Your highest carbon emission category is <strong>{carbonResult.highestSource}</strong>. 
                                            Review your rating compared to domestic and target thresholds below.
                                        </p>

                                        {/* Comparison Chart */}
                                        <div className="comparison-bars">
                                            <div className="comparison-bar">
                                                <div className="bar-labels"><span>Your Footprint</span><strong>{carbonResult.total} tons</strong></div>
                                                <div className="bar-track"><div className="bar-fill user" style={{ width: `${Math.min(100, (carbonResult.total / 12) * 100)}%` }} /></div>
                                            </div>
                                            <div className="comparison-bar">
                                                <div className="bar-labels"><span>India Average</span><strong>1.8 tons</strong></div>
                                                <div className="bar-track"><div className="bar-fill average" style={{ width: '15%' }} /></div>
                                            </div>
                                            <div className="comparison-bar">
                                                <div className="bar-labels"><span>Paris Agreement Target</span><strong>2.0 tons</strong></div>
                                                <div className="bar-track"><div className="bar-fill target" style={{ width: '17%' }} /></div>
                                            </div>
                                        </div>

                                        {/* Recommendation tip */}
                                        <div className="result-tip">
                                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="2.5">
                                                <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
                                            </svg>
                                            <p>
                                                {carbonResult.highestSource === 'Electricity' && 'Tip: Switch off lights, optimize AC settings to 24°C, and swap older bulbs for energy star certified LED arrays.'}
                                                {carbonResult.highestSource === 'Transport' && 'Tip: Walk short distances, choose public metro lines twice a week, and ensure correct tire pressure to save fuel.'}
                                                {carbonResult.highestSource === 'Diet' && 'Tip: Incorporate plant-based meals at least three times a week. Refraining from red meats reduces emission footprints significantly.'}
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="calculator-placeholder">
                                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="1.5">
                                            <circle cx="12" cy="12" r="10" /><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" />
                                        </svg>
                                        <h4>Awaiting inputs</h4>
                                        <p>Enter your household utility details to examine your carbon footprint metrics instantly.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 2: Quiz Panel */}
                {activeTab === 'quiz' && (
                    <div className="tab-panel quiz-panel">
                        {!quizFinished ? (
                            <div className="quiz-card">
                                <div className="quiz-card__header">
                                    <span>Question {currentQuestion + 1} of {QUIZ_QUESTIONS.length}</span>
                                    <div className="quiz-card__score-badge">Score: {score}</div>
                                </div>

                                <h3 className="quiz-card__question">{QUIZ_QUESTIONS[currentQuestion].question}</h3>

                                <div className="quiz-card__options">
                                    {QUIZ_QUESTIONS[currentQuestion].options.map((option, idx) => {
                                        let btnClass = '';
                                        if (isAnswered) {
                                            if (idx === QUIZ_QUESTIONS[currentQuestion].answer) {
                                                btnClass = 'correct';
                                            } else if (idx === selectedAnswer) {
                                                btnClass = 'wrong';
                                            } else {
                                                btnClass = 'disabled';
                                            }
                                        }
                                        return (
                                            <button
                                                key={idx}
                                                className={`quiz-card__option-btn ${btnClass}`}
                                                onClick={() => handleAnswerClick(idx)}
                                                disabled={isAnswered}
                                            >
                                                <span>{option}</span>
                                                {isAnswered && idx === QUIZ_QUESTIONS[currentQuestion].answer && (
                                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                                        <polyline points="20 6 9 17 4 12" />
                                                    </svg>
                                                )}
                                                {isAnswered && idx === selectedAnswer && idx !== QUIZ_QUESTIONS[currentQuestion].answer && (
                                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                                        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                                                    </svg>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>

                                {isAnswered && (
                                    <div className="quiz-card__explanation">
                                        <p><strong>Explanation:</strong> {QUIZ_QUESTIONS[currentQuestion].explanation}</p>
                                        <button className="btn btn--primary next-btn" onClick={handleNextQuestion}>
                                            {currentQuestion + 1 === QUIZ_QUESTIONS.length ? 'Finish Quiz' : 'Next Question'}
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="quiz-result">
                                <div className="quiz-result__badge-icon">
                                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--color-warning)" strokeWidth="1.5">
                                        <circle cx="12" cy="8" r="7" /><path d="M8.21 13.89L7 23l5-3 5 3-1.21-9.12" />
                                    </svg>
                                </div>
                                <h3 className="quiz-result__title">Quiz Completed!</h3>
                                <p className="quiz-result__score-text">
                                    You scored <strong>{score} out of {QUIZ_QUESTIONS.length}</strong> correct answers.
                                </p>
                                <div className="quiz-result__badge-card">
                                    <div className="badge-name">{badge.name}</div>
                                    <p className="badge-desc">{badge.desc}</p>
                                </div>
                                <button className="btn btn--primary" onClick={handleResetQuiz}>
                                    Try Quiz Again
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 3: Sustainable Practices */}
                {activeTab === 'practices' && (
                    <div className="tab-panel practices-panel">
                        <div className="practices-grid">
                            {SUSTAINABLE_CARDS.map((card, idx) => (
                                <div key={idx} className="practice-card">
                                    <div className="practice-card__icon-wrap">
                                        {card.icon}
                                    </div>
                                    <h4 className="practice-card__title">{card.title}</h4>
                                    <p className="practice-card__desc">{card.desc}</p>
                                </div>
                            ))}
                        </div>

                        {/* SDG Target Card */}
                        <div className="sdg-block">
                            <div className="sdg-block__badge">SDG 13</div>
                            <div className="sdg-block__content">
                                <h4 className="sdg-block__title">Climate Action — Goal 13 Targets</h4>
                                <p className="sdg-block__text">
                                    EcoSphere AI aligns with SDG 13 by raising local public awareness, distributing actionable guidance to mitigate urban heat islands and water scarcity, and assisting cities to design sustainable municipal infrastructures. By managing resources responsibly, each household directly aids in carbon reduction trajectories.
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
