export const featuresData = [
  {
    id: 1,
    title: 'Brain Training Games',
    description: 'Play interactive brain games to practise memory, attention, logical thinking, pattern recognition, and problem-solving.'
  },
  {
    id: 2,
    title: 'IQ Assessment',
    highlighted: true,
    badge: 'Estimated Assessment',
    description: 'Explore your thinking abilities through interactive questions covering logical reasoning, pattern recognition, memory, numerical ability, and problem-solving. Get an estimated performance summary highlighting your strengths.'
  },
  {
    id: 3,
    title: 'AI Brain Coach',
    description: 'Get AI-powered guidance, personalized suggestions, and helpful tips to support your cognitive development.'
  },
  {
    id: 4,
    title: 'Progress Tracking',
    description: 'Track your scores, accuracy, XP, levels, practice streaks, and improvement over time.'
  },
  {
    id: 5,
    title: 'Performance Dashboard',
    description: 'View your performance across memory, attention, logical thinking, pattern recognition, and problem-solving.'
  },
  {
    id: 6,
    title: 'Personalized Brain Challenges',
    description: 'Practise with Easy, Medium, and Hard difficulty levels and challenge yourself to improve your thinking skills.'
  }
];

export const categorizedFeatures = {
  ai: [
    { id: 'ai1', title: 'Deep Neural Networks', description: 'Advanced pattern recognition trained on thousands of hours of EEG data to ensure high-fidelity classification.' },
    { id: 'ai2', title: 'Continuous Learning', description: 'The models dynamically adapt to the users unique baseline to improve prediction accuracy over time.' },
    { id: 'ai3', title: 'Zero-latency Inference', description: 'Highly optimized inference pipelines that classify mental states in under 50 milliseconds.' }
  ],
  eeg: [
    { id: 'eeg1', title: 'Raw Signal Processing', description: 'Ingests raw data streams and applies high-pass and low-pass filtering to remove artifacts.' },
    { id: 'eeg2', title: 'Frequency Band Isolation', description: 'Accurate separation of Alpha, Beta, Gamma, Theta, and Delta waves via FFT algorithms.' },
    { id: 'eeg3', title: 'Hardware Agnostic', description: 'Compatible with standard consumer-grade EEG headsets like Muse, OpenBCI, and Emotiv.' }
  ],
  dashboard: [
    { id: 'dash1', title: 'Live Metric Streaming', description: 'A sleek, glassmorphic UI that updates your cognitive metrics via websockets in real-time.' },
    { id: 'dash2', title: 'Historical Trends', description: 'Visualize your focus and stress levels over hours, days, or weeks to identify cognitive patterns.' },
    { id: 'dash3', title: 'Exportable Reports', description: 'Generate comprehensive PDF or CSV reports detailing your cognitive performance during specific sessions.' }
  ],
  future: [
    { id: 'fut1', title: 'VR Integration', description: 'Immersive environments that change dynamically based on your current state of relaxation or focus.' },
    { id: 'fut2', title: 'API Access', description: 'A developer API allowing third-party apps to trigger events based on users detected brain states.' },
    { id: 'fut3', title: 'Smart Home Triggers', description: 'Automatically dim lights or play ambient music when the system detects high stress levels.' }
  ]
};
