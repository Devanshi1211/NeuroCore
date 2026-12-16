export const howItWorksFlow = [
  {
    id: 1,
    step: '01',
    title: 'Start Your IQ Assessment',
    description: 'Answer interactive questions covering logical reasoning, pattern recognition, memory, numerical ability, and problem-solving to understand your thinking abilities.'
  },
  {
    id: 2,
    step: '02',
    title: 'Discover Your Performance',
    description: 'View your assessment summary, strengths, and areas that may need improvement across different cognitive skills.'
  },
  {
    id: 3,
    step: '03',
    title: 'Train Your Brain',
    description: 'Play interactive brain-training games and personalized challenges with Easy, Medium, and Hard difficulty levels to practice your cognitive skills.'
  },
  {
    id: 4,
    step: '04',
    title: 'Track Your Progress',
    description: 'Monitor your scores, accuracy, XP, levels, and performance over time. Get personalized suggestions from your AI Brain Coach to guide your improvement.'
  }
];

export const fullPipeline = [
  {
    id: 1,
    title: 'User',
    description: 'The subject wears a non-invasive EEG headset while performing tasks.'
  },
  {
    id: 2,
    title: 'EEG Device',
    description: 'Sensors detect micro-voltage electrical activity on the scalp.'
  },
  {
    id: 3,
    title: 'Signal Collection',
    description: 'Raw analog signals are amplified, digitized, and streamed via Bluetooth.'
  },
  {
    id: 4,
    title: 'Preprocessing',
    description: 'Noise artifacts (like blinks) are removed using Fast Fourier Transforms (FFT).'
  },
  {
    id: 5,
    title: 'AI Model',
    description: 'A pre-trained neural network analyzes the cleaned frequency bands.'
  },
  {
    id: 6,
    title: 'Prediction',
    description: 'The model classifies the current cognitive state (e.g., Focus, Stress).'
  },
  {
    id: 7,
    title: 'Dashboard',
    description: 'Insights are rendered in real-time on a sleek, glassmorphic UI.'
  }
];
