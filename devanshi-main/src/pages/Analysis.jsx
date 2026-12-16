import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import CognitiveAnalysisHub from '../components/analysis/CognitiveAnalysisTabs';
import './Analysis.css';

const SCAN_STEPS = [
  { text: 'Initializing Scanner...', progress: 0, status: 'Preparing Scan...', region: null },
  { text: 'Loading AI Neural Network...', progress: 6, status: 'Preparing Scan...', region: null },
  { text: 'Loading Brain Database...', progress: 12, status: 'Preparing Scan...', region: null },
  { text: 'Preparing Isotopes...', progress: 18, status: 'Preparing Scan...', region: null },
  { text: 'Injecting Atoms...', progress: 25, status: 'Scanning...', region: null },
  { text: 'Scanning Frontal Lobe...', progress: 31, status: 'Scanning...', region: 'Frontal Lobe' },
  { text: 'Scanning Motor Cortex...', progress: 38, status: 'Scanning...', region: 'Motor Cortex' },
  { text: 'Scanning Occipital Lobe...', progress: 44, status: 'Scanning...', region: 'Occipital Lobe' },
  { text: 'Scanning Hippocampus...', progress: 50, status: 'Scanning...', region: 'Hippocampus' },
  { text: 'Scanning Amygdala...', progress: 56, status: 'Scanning...', region: 'Amygdala' },
  { text: 'Scanning Brainstem...', progress: 62, status: 'Scanning...', region: 'Brainstem' },
  { text: 'Detecting Brain Waves...', progress: 68, status: 'Analyzing...', region: null },
  { text: 'Analyzing Active Brain Cells...', progress: 75, status: 'Analyzing...', region: null },
  { text: 'Running AI Prediction...', progress: 82, status: 'Analyzing...', region: null },
  { text: 'Generating Medical Report...', progress: 90, status: 'Finalizing...', region: null },
  { text: 'Analysis Complete.', progress: 100, status: 'Complete', region: null }
];

const BRAIN_REGIONS = [
  { name: 'Frontal Lobe', top: '22%', left: '72%', labelDir: 'right' },
  { name: 'Motor Cortex', top: '15%', left: '46%', labelDir: 'top' },
  { name: 'Occipital Lobe', top: '42%', left: '20%', labelDir: 'left' },
  { name: 'Hippocampus', top: '48%', left: '45%', labelDir: 'left' },
  { name: 'Amygdala', top: '58%', left: '55%', labelDir: 'bottom' },
  { name: 'Brainstem', top: '75%', left: '40%', labelDir: 'bottom' }
];

const RECOMMENDATIONS_POOL = [
  "Start a brain-healthy diet and exercise regularly to promote neural plasticity.",
  "Incorporate mindfulness meditation for 15 minutes daily to regulate amygdala response.",
  "Maintain a consistent sleep-wake schedule to optimize glymphatic system drainage.",
  "Incorporate omega-3 (DHA) and antioxidant-rich foods into your daily diet.",
  "Reduce blue screen exposure at least 1 hour before bed to support natural delta waves.",
  "Take brief breaks every 45 minutes of intensive cognitive study to prevent frontal lobe fatigue.",
  "Ensure optimal hydration by drinking at least 8 glasses of water daily for cell volume regulation.",
  "Perform low-intensity aerobic exercise to increase occipital lobe perfusion.",
  "Engage in memory training exercises daily to stimulate neurogenesis in the hippocampus."
];

const draw = {
  hidden: { pathLength: 0, opacity: 0 },
  visible: {
    pathLength: 1,
    opacity: 1,
    transition: {
      pathLength: { delay: 0.15, type: 'spring', duration: 0.8, bounce: 0 },
      opacity: { delay: 0.15, duration: 0.01 }
    }
  }
};

function generateScanResult() {
  const states = ['Alpha', 'Beta', 'Theta', 'Delta', 'Gamma'];
  const dominantState = states[Math.floor(Math.random() * states.length)];
  const confidence = Math.floor(82 + Math.random() * 16); // 82% to 97%
  
  // Region-specific activations
  const frontalLobe = Math.floor(65 + Math.random() * 30);
  const motorCortex = Math.floor(60 + Math.random() * 30);
  const occipital = Math.floor(35 + Math.random() * 35);
  const hippocampus = Math.floor(25 + Math.random() * 35);
  const amygdala = Math.floor(10 + Math.random() * 30);
  const brainstem = Math.floor(5 + Math.random() * 20);

  // Cell metrics
  const totalCells = 86; // constant 86 Billion
  const activeCells = Math.floor(52 + Math.random() * 18); // 52 to 70 Billion
  const damagedCells = parseFloat((1.5 + Math.random() * 4.2).toFixed(1)); // 1.5 to 5.7 Billion

  // Brainwaves power distribution
  const waves = {
    Alpha: Math.floor(10 + Math.random() * 35),
    Beta: Math.floor(10 + Math.random() * 35),
    Theta: Math.floor(5 + Math.random() * 30),
    Delta: Math.floor(2 + Math.random() * 25),
    Gamma: Math.floor(2 + Math.random() * 15)
  };
  // Boost dominant state wave
  waves[dominantState] = Math.floor(65 + Math.random() * 30);

  // Choose 3 random unique recommendations
  const shuffledRecs = [...RECOMMENDATIONS_POOL].sort(() => 0.5 - Math.random());
  const recommendations = shuffledRecs.slice(0, 3);

  return {
    dominantState,
    confidence,
    regions: {
      'Frontal Lobe': frontalLobe,
      'Motor Cortex': motorCortex,
      'Occipital Lobe': occipital,
      'Hippocampus': hippocampus,
      'Amygdala': amygdala,
      'Brainstem': brainstem
    },
    cells: {
      total: totalCells,
      active: activeCells,
      damaged: damagedCells
    },
    waves,
    recommendations
  };
}

function HolographicBrain({ activeRegion }) {
  return (
    <svg className="scanner-brain-svg" viewBox="0 0 240 240" width="100%" height="100%">
      <defs>
        {/* Glow Filters */}
        <filter id="brain-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        {/* Gradients */}
        <linearGradient id="brain-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.08" />
          <stop offset="50%" stopColor="#a855f7" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#ec4899" stopOpacity="0.03" />
        </linearGradient>
        <linearGradient id="line-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3b82f6" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
      </defs>

      {/* Core glows */}
      <circle cx="120" cy="120" r="50" fill="url(#brain-gradient)" filter="url(#brain-glow)" />

      {/* Silhouette contour path of the human brain (wireframe style) */}
      <path
        d="M 120,25 C 165,25 210,50 215,95 C 220,130 205,150 185,160 C 170,168 150,158 135,168 C 120,178 115,190 102,210 C 95,220 88,225 80,225 C 72,225 72,205 82,192 C 92,179 88,168 76,162 C 64,156 55,152 48,138 C 40,122 25,116 22,98 C 19,80 32,60 55,42 C 78,25 98,25 120,25 Z"
        fill="url(#brain-gradient)"
        stroke="url(#line-gradient)"
        strokeWidth="2"
        strokeOpacity={activeRegion ? "0.9" : "0.5"}
        filter="url(#brain-glow)"
        style={{ transition: 'stroke-opacity 0.4s ease' }}
      />

      {/* Internal brain wrinkles and functional contours */}
      <path
        d="M 60,60 C 90,65 110,80 135,90 C 160,100 180,95 200,110 M 45,95 C 75,105 105,115 130,130 C 155,145 165,160 180,170 M 65,130 C 85,135 100,120 120,110 C 140,100 160,115 175,125"
        fill="none"
        stroke="rgba(59, 130, 246, 0.3)"
        strokeWidth="1.2"
        strokeDasharray="4,4"
      />
      
      <path
        d="M 120,25 C 120,70 115,110 108,135 C 100,160 92,175 80,225"
        fill="none"
        stroke="rgba(168, 85, 247, 0.25)"
        strokeWidth="1.2"
      />

      {/* Glowing neural mesh lines connecting the active target regions */}
      <g stroke="rgba(255, 255, 255, 0.2)" strokeWidth="1.2">
        {/* Frontal <-> Motor */}
        <line x1="172.8" y1="52.8" x2="110.4" y2="36" />
        {/* Motor <-> Occipital */}
        <line x1="110.4" y1="36" x2="48" y2="100.8" />
        {/* Occipital <-> Hippocampus */}
        <line x1="48" y1="100.8" x2="108" y2="115.2" />
        {/* Hippocampus <-> Amygdala */}
        <line x1="108" y1="115.2" x2="132" y2="139.2" />
        {/* Amygdala <-> Brainstem */}
        <line x1="132" y1="139.2" x2="96" y2="180" />
        {/* Hippocampus <-> Frontal */}
        <line x1="108" y1="115.2" x2="172.8" y2="52.8" />
        {/* Frontal <-> Amygdala */}
        <line x1="172.8" y1="52.8" x2="132" y2="139.2" />
        {/* Motor <-> Hippocampus */}
        <line x1="110.4" y1="36" x2="108" y2="115.2" />
        {/* Occipital <-> Brainstem */}
        <line x1="48" y1="100.8" x2="96" y2="180" />
      </g>
    </svg>
  );
}

export default function Analysis() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isEegMode = searchParams.get('mode') === 'eeg';
  const [dots, setDots] = useState([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [scanResult, setScanResult] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showReport, setShowReport] = useState(false);

  // Generate background particles around the brain on mount
  useEffect(() => {
    const generatedDots = Array.from({ length: 24 }).map((_, i) => {
      const angle = (i * 360) / 24;
      const radius = 180 + Math.random() * 80;
      const size = 3 + Math.random() * 5;
      const duration = 12 + Math.random() * 15;
      const delay = Math.random() * -20;
      const pulseDelay = Math.random() * 2;
      const color = i % 2 === 0 ? 'rgba(59, 130, 246, 0.7)' : 'rgba(168, 85, 247, 0.7)';

      return {
        id: i,
        angle,
        radius,
        size,
        duration,
        delay,
        pulseDelay,
        color,
      };
    });
    setDots(generatedDots);
  }, []);

  // Scanning sequence logic
  useEffect(() => {
    if (!isEegMode) return;
    const interval = setInterval(() => {
      setCurrentStepIndex((prev) => {
        if (prev < SCAN_STEPS.length - 1) {
          return prev + 1;
        }
        clearInterval(interval);
        return prev;
      });
    }, 700);

    return () => clearInterval(interval);
  }, [isEegMode]);

  // Handle completion, generate result, show success state, and then transition to report card
  useEffect(() => {
    if (currentStepIndex === SCAN_STEPS.length - 1 && !scanResult) {
      const result = generateScanResult();
      setScanResult(result);
      setShowSuccess(true);

      const reportTimer = setTimeout(() => {
        setShowSuccess(false);
        setShowReport(true);
      }, 2000);

      return () => clearTimeout(reportTimer);
    }
  }, [currentStepIndex]);

  const currentStep = SCAN_STEPS[currentStepIndex];
  const activeRegion = currentStep.region;

  // SVG circle calculations for progress ring
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (currentStep.progress / 100) * circumference;

  const handleReset = () => {
    setScanResult(null);
    setShowSuccess(false);
    setShowReport(false);
    setCurrentStepIndex(0);
  };

  if (!isEegMode) {
    return <CognitiveAnalysisHub />;
  }

  return (
    <div className="scanner-container">
      <div style={{ position: 'absolute', top: 20, right: 24, zIndex: 30 }}>
        <button type="button" className="btn btn-secondary" onClick={() => setSearchParams({})}>
          Back to Cognitive Analysis
        </button>
      </div>
      {/* Sci-fi tech grid background lines and radial ambient glows */}
      <div className="scanner-bg-grid"></div>
      <div className="scanner-glow-blue"></div>
      <div className="scanner-glow-purple"></div>

      {/* TOP SECTION */}
      <header className="scanner-top">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="scanner-title-group"
        >
          <div className="scanner-cyber-line"></div>
          <h1 className="scanner-main-title">NEUROTRACE AI</h1>
          <p className="scanner-subtitle">Advanced Brain Analysis System</p>
        </motion.div>

        <motion.div
          key={currentStep.status}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className={`scanner-status-pill ${currentStep.status.toLowerCase().replace('...', '').replace(' ', '-')}`}
        >
          <span className="scanner-status-pulse"></span>
          <span className="scanner-status-text">{currentStep.status}</span>
        </motion.div>
      </header>

      {/* CENTER SCANNER */}
      <div className="scanner-center">
        {/* Hologram rings rotating around the brain */}
        <div className="scanner-hologram-rings">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 20, ease: 'linear' }}
            className="scanner-ring scanner-ring-outer"
          />
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ repeat: Infinity, duration: 15, ease: 'linear' }}
            className="scanner-ring scanner-ring-inner"
          />
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 25, ease: 'linear' }}
            className="scanner-ring scanner-ring-dashed"
          />
        </div>

        {/* Brain Wrapper with Floating Animation */}
        <div className="scanner-brain-positioner">
          <motion.div
            animate={{
              y: [0, -12, 0],
              filter: activeRegion
                ? [
                    'drop-shadow(0 0 30px rgba(34, 197, 94, 0.5))',
                    'drop-shadow(0 0 50px rgba(34, 197, 94, 0.7))',
                    'drop-shadow(0 0 30px rgba(34, 197, 94, 0.5))'
                  ]
                : [
                    'drop-shadow(0 0 25px rgba(59, 130, 246, 0.4))',
                    'drop-shadow(0 0 45px rgba(168, 85, 247, 0.6))',
                    'drop-shadow(0 0 25px rgba(59, 130, 246, 0.4))'
                  ]
            }}
            transition={{
              repeat: Infinity,
              duration: 5,
              ease: 'easeInOut'
            }}
            className="scanner-brain-wrapper"
          >
            <HolographicBrain activeRegion={activeRegion} />

            {/* Glowing Target Reticles for Brain Regions */}
            {BRAIN_REGIONS.map((region) => {
              const isActive = activeRegion === region.name;
              return (
                <div
                  key={region.name}
                  className={`scanner-region-marker ${isActive ? 'active' : ''}`}
                  style={{ top: region.top, left: region.left }}
                >
                  <div className="marker-dot"></div>
                  <div className="marker-ping"></div>
                  
                  {/* Scanning label popup */}
                  <AnimatePresence>
                    {isActive && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.8, x: region.labelDir === 'right' ? 10 : region.labelDir === 'left' ? -10 : 0, y: region.labelDir === 'bottom' ? 10 : region.labelDir === 'top' ? -10 : 0 }}
                        animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ duration: 0.25 }}
                        className={`marker-label label-${region.labelDir}`}
                      >
                        <span className="marker-label-tag">SCANNING</span>
                        <span className="marker-label-name">{region.name}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </motion.div>
        </div>

        {/* Orbiting particles */}
        <div className="scanner-particles-container">
          {dots.map((dot) => (
            <motion.div
              key={dot.id}
              className="scanner-orbit-wrapper"
              style={{
                width: dot.radius * 2,
                height: dot.radius * 2,
                left: `calc(50% - ${dot.radius}px)`,
                top: `calc(50% - ${dot.radius}px)`,
              }}
              animate={{ rotate: 360 }}
              transition={{
                repeat: Infinity,
                duration: dot.duration,
                ease: 'linear',
                delay: dot.delay,
              }}
            >
              <motion.div
                className="scanner-particle"
                style={{
                  width: dot.size,
                  height: dot.size,
                  backgroundColor: dot.color,
                  boxShadow: `0 0 8px ${dot.color}`,
                  top: 0,
                  left: '50%',
                  transform: 'translateX(-50%)',
                }}
                animate={{
                  opacity: [0.3, 1, 0.3],
                  scale: [0.8, 1.2, 0.8],
                }}
                transition={{
                  repeat: Infinity,
                  duration: 2 + dot.pulseDelay,
                  ease: 'easeInOut',
                }}
              />
            </motion.div>
          ))}
        </div>
      </div>

      {/* BOTTOM SECTION: PROGRESS, SUCCESS ANIMATION, OR REPORT CARD */}
      <footer className="scanner-bottom">
        <AnimatePresence mode="wait">
          {!showSuccess && !showReport ? (
            <motion.div
              key="progress-ring"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.6 }}
              className="scanner-progress-wrapper"
            >
              {/* Circular progress container */}
              <div className="progress-ring-container">
                <svg className="progress-ring-svg" width="130" height="130" viewBox="0 0 130 130">
                  <defs>
                    <linearGradient id="scanner-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#3b82f6" />
                      <stop offset="100%" stopColor="#a855f7" />
                    </linearGradient>
                  </defs>
                  <circle cx="65" cy="65" r="62" className="progress-ring-outer-ring" />
                  <circle cx="65" cy="65" r="54" className="progress-ring-bg" />
                  <circle
                    cx="65" cy="65" r="54"
                    className="progress-ring-indicator"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    stroke="url(#scanner-grad)"
                  />
                </svg>
                <div className="progress-ring-content">
                  <span className="progress-percent">{currentStep.progress}%</span>
                </div>
              </div>

              <div className="progress-status-container">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={currentStep.text}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.2 }}
                    className="progress-status-title"
                  >
                    {currentStep.text}
                  </motion.p>
                </AnimatePresence>
                <div className="progress-status-subtext">
                  Processing signal pipeline...
                </div>
              </div>
            </motion.div>
          ) : showSuccess ? (
            <motion.div
              key="success-card"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="scanner-success-wrapper"
            >
              {/* Checkmark draw success animation */}
              <div className="success-icon-container">
                <svg className="success-checkmark-svg" width="90" height="90" viewBox="0 0 100 100">
                  <motion.circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="#22c55e"
                    strokeWidth="5"
                    fill="transparent"
                    variants={draw}
                    initial="hidden"
                    animate="visible"
                  />
                  <motion.path
                    d="M32 50 L45 63 L68 35"
                    stroke="#22c55e"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="transparent"
                    variants={draw}
                    initial="hidden"
                    animate="visible"
                  />
                </svg>
              </div>

              <div className="success-text-container">
                <h2 className="success-title">Analysis Complete</h2>
                <p className="success-subtitle">Prediction Ready</p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="report-card"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, cubicBezier: [0.16, 1, 0.3, 1] }}
              className="scanner-report-wrapper"
            >
              {/* Report Title */}
              <div className="report-header">
                <div className="report-badge">AI Analysis Generated</div>
                <button className="report-reset-btn" onClick={handleReset}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                    <path d="M3 3v5h5" />
                    <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                    <path d="M16 16h5v5" />
                  </svg>
                  <span>Restart Scan</span>
                </button>
              </div>

              {/* Dominant State & Confidence */}
              <div className="report-main-stats">
                <div className="report-stat-box">
                  <span className="report-stat-lbl">Dominant State</span>
                  <span className="report-stat-val dominant-state-text">{scanResult.dominantState}</span>
                </div>
                <div className="report-stat-box">
                  <span className="report-stat-lbl">Confidence</span>
                  <span className="report-stat-val text-green">{scanResult.confidence}%</span>
                </div>
              </div>

              {/* Grid content columns */}
              <div className="report-grid">
                
                {/* Brain Regions */}
                <div className="report-grid-section">
                  <h4 className="report-section-title">Brain Regions</h4>
                  <div className="report-list">
                    {Object.entries(scanResult.regions).slice(0, 3).map(([region, val]) => (
                      <div className="report-list-item" key={region}>
                        <span className="item-name">{region.replace(' Lobe', '')}</span>
                        <div className="item-track">
                          <div className="item-fill fill-purple" style={{ width: `${val}%` }}></div>
                        </div>
                        <span className="item-value">{val}%</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Brainwaves */}
                <div className="report-grid-section">
                  <h4 className="report-section-title">Brain Waves</h4>
                  <div className="report-list">
                    {Object.entries(scanResult.waves).slice(0, 3).map(([wave, val]) => (
                      <div className="report-list-item" key={wave}>
                        <span className="item-name">{wave}</span>
                        <div className="item-track">
                          <div className="item-fill fill-blue" style={{ width: `${val}%` }}></div>
                        </div>
                        <span className="item-value">{val}%</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action CTA */}
                <div className="report-grid-section report-wide-column" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '1.25rem' }}>
                  <button
                    className="analysis-begin-btn"
                    style={{ width: '100%', justifyContent: 'center' }}
                    onClick={() => navigate('/dashboard', { state: { scanResult } })}
                  >
                    <span>View Full Report</span>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14" />
                      <path d="m12 5 7 7-7 7" />
                    </svg>
                  </button>
                </div>

              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </footer>
    </div>
  );
}
