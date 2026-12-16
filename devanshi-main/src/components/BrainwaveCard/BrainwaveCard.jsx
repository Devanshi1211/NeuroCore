import './BrainwaveCard.css';

export default function BrainwaveCard({ name, frequency, description, color, activities, detailed = false }) {
  
  // Simple generative wave SVG based on frequency string (just for illustration)
  const renderWaveIllustration = () => {
    let wavePath = "";
    if (name === 'Gamma') wavePath = "M0,25 Q5,5 10,25 T20,25 T30,25 T40,25 T50,25 T60,25 T70,25 T80,25 T90,25 T100,25";
    if (name === 'Beta') wavePath = "M0,25 Q10,10 20,25 T40,25 T60,25 T80,25 T100,25";
    if (name === 'Alpha') wavePath = "M0,25 Q15,15 33,25 T66,25 T100,25";
    if (name === 'Theta') wavePath = "M0,25 Q25,10 50,25 T100,25";
    if (name === 'Delta') wavePath = "M0,25 Q50,0 100,25";

    return (
      <div className="wave-illustration" style={{ marginTop: '1.5rem', marginBottom: '1rem' }}>
        <svg viewBox="0 0 100 50" width="100%" height="60" preserveAspectRatio="none">
          <path 
            d={wavePath} 
            fill="none" 
            stroke={color} 
            strokeWidth="3" 
            strokeLinecap="round" 
            strokeLinejoin="round"
            className="wave-path"
          />
        </svg>
      </div>
    );
  };

  return (
    <div className="brainwave-card" style={{ '--wave-color': color }}>
      <div className="brainwave-header">
        <h3 className="brainwave-name">{name}</h3>
        <span className="brainwave-freq" style={{ color: color, background: `${color}20`, padding: '0.25rem 0.75rem', borderRadius: '50px' }}>{frequency}</span>
      </div>
      
      {detailed && renderWaveIllustration()}

      <p className="brainwave-desc" style={{ marginTop: detailed ? '0' : '1rem' }}>{description}</p>
      
      {detailed && activities && (
        <div className="brainwave-activities" style={{ marginTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '1.5rem' }}>
          <h4 style={{ color: '#fff', fontSize: '0.9rem', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Typical Activities</h4>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {activities.map((activity, index) => (
              <li key={index} style={{ color: '#a1a1aa', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: color }}></div>
                {activity}
              </li>
            ))}
          </ul>
        </div>
      )}

      {!detailed && <div className="wave-indicator" style={{ background: color }}></div>}
    </div>
  );
}
