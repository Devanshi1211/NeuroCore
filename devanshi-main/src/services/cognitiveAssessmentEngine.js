import { apiRequest, getStoredToken } from './api';

export const ASSESSMENT_DOMAINS = [
  'Logical Reasoning',
  'Abstract Reasoning',
  'Pattern Recognition',
  'Verbal Reasoning',
  'Numerical Reasoning',
  'Spatial Reasoning',
  'Working Memory',
  'Processing Speed',
];

export const PATHWAY_CONFIG = {
  'Child (6-12)': {
    label: 'Child (6-12)',
    tier: 'child',
    totalTimeLimitSec: 1080, // 18 min for 24 items
    requiresParentalConsent: true,
    note: 'Child-appropriate vocabulary and concrete reasoning stimuli. Parental/guardian consent required.',
  },
  'Adolescent (13-17)': {
    label: 'Adolescent (13-17)',
    tier: 'adolescent',
    totalTimeLimitSec: 1020, // 17 min for 24 items
    requiresParentalConsent: true,
    note: 'Dedicated adolescent pathway (never scored against adult norms). Parental/guardian consent required.',
  },
  'Adult (18-64)': {
    label: 'Adult (18-64)',
    tier: 'adult',
    totalTimeLimitSec: 960, // 16 min for 24 items
    requiresParentalConsent: false,
    note: 'Adult cognitive battery across 8 domains with balanced Easy/Medium/Hard difficulty.',
  },
  'Older Adult (65+)': {
    label: 'Older Adult (65+)',
    tier: 'older_adult',
    totalTimeLimitSec: 1200, // 20 min comfortable pacing
    requiresParentalConsent: false,
    note: 'Adult cognitive battery with age-adjusted comfortable pacing allowances.',
  },
};

export function ageToPathway(age) {
  const num = Number(age);
  if (num <= 12) return 'Child (6-12)';
  if (num <= 17) return 'Adolescent (13-17)';
  if (num <= 64) return 'Adult (18-64)';
  return 'Older Adult (65+)';
}

export const IQ_SCORE_RANGES = [
  { min: -Infinity, max: 69, range: 'Below 70', label: 'Very Low', meaning: 'Significantly below the average range' },
  { min: 70, max: 79, range: '70–79', label: 'Low', meaning: 'Below the average range' },
  { min: 80, max: 89, range: '80–89', label: 'Below Average', meaning: 'Slightly below average' },
  { min: 90, max: 109, range: '90–109', label: 'Average', meaning: 'Within the average range' },
  { min: 110, max: 119, range: '110–119', label: 'Above Average', meaning: 'Above the average range' },
  { min: 120, max: 129, range: '120–129', label: 'High', meaning: 'Well above the average range' },
  { min: 130, max: Infinity, range: '130+', label: 'Very High', meaning: 'Significantly above the average range' },
];

export function classifyStandardizedIQ(iqScore) {
  if (iqScore === null || iqScore === undefined || Number.isNaN(Number(iqScore))) return null;
  const val = Number(iqScore);
  return IQ_SCORE_RANGES.find((band) => val >= band.min && val <= band.max) || null;
}

export const PERFORMANCE_LABELS = [
  { min: 0, max: 39.99, range: '0–39', label: 'Needs More Practice', color: '#ef4444' },
  { min: 40, max: 59.99, range: '40–59', label: 'Developing', color: '#eab308' },
  { min: 60, max: 79.99, range: '60–79', label: 'Good Performance', color: '#3b82f6' },
  { min: 80, max: 100, range: '80–100', label: 'Strong Performance', color: '#22c55e' },
];

export function classifyPerformanceLabel(score) {
  const num = Number(score ?? 0);
  return (
    PERFORMANCE_LABELS.find((b) => num >= b.min && num <= b.max) ||
    PERFORMANCE_LABELS[0]
  );
}

export const DOMAIN_PLAIN_INFO = {
  'Logical Reasoning': {
    simpleExplanation: 'How well someone understands information and solves problems step by step.',
    importance: 'Helps with everyday decision-making, planning, and checking whether rules make sense.',
    highMeaning: 'Shows strong comfort with step-by-step rules and clear problem-solving in these tasks.',
    lowMeaning: 'Suggests you may benefit from slowing down and practicing multi-step rule puzzles.',
    practiceActivity: 'Try Logic Maze in Brain Games to practice planning paths step by step.',
  },
  'Abstract Reasoning': {
    simpleExplanation: 'How well someone understands ideas, relationships, and unfamiliar patterns.',
    importance: 'Supports learning new concepts quickly even when instructions are visual or unfamiliar.',
    highMeaning: 'Shows strong skill at spotting rules behind changing shapes and symbols.',
    lowMeaning: 'Suggests more practice with visual rule puzzles could make unfamiliar tasks feel easier.',
    practiceActivity: 'Try Pattern Detective in Brain Games to build comfort with unfamiliar visual rules.',
  },
  'Pattern Recognition': {
    simpleExplanation: 'How well someone identifies patterns and notices similarities.',
    importance: 'Helps recognize trends, organize information, and predict what comes next.',
    highMeaning: 'Shows quick and accurate spotting of sequences and recurring rules.',
    lowMeaning: 'Suggests practicing sequence spotting can help you notice hidden steps more easily.',
    practiceActivity: 'Play Pattern Detective (Easy or Medium) to practice spotting sequences.',
  },
  'Verbal Reasoning': {
    simpleExplanation: 'How well someone understands words, language, and written information.',
    importance: 'Supports reading comprehension, clear communication, and connecting ideas with words.',
    highMeaning: 'Shows strong comfort understanding word relationships and written meaning.',
    lowMeaning: 'Suggests reading carefully and practicing word-connection questions can be helpful.',
    practiceActivity: 'Try Stroop Test in Brain Games to sharpen word-focus and reading control.',
  },
  'Numerical Reasoning': {
    simpleExplanation: 'How well someone understands numbers and solves number-based problems.',
    importance: 'Useful for budgeting, comparing quantities, checking measurements, and everyday math.',
    highMeaning: 'Shows strong accuracy and comfort working with numbers and proportions.',
    lowMeaning: 'Suggests practicing short number problems at a comfortable pace may build confidence.',
    practiceActivity: 'Play Number Challenge in Brain Games to practice quick number thinking.',
  },
  'Spatial Reasoning': {
    simpleExplanation: 'How well someone understands shapes, positions, and visual objects.',
    importance: 'Helps with reading maps, packing, visualizing objects, and understanding diagrams.',
    highMeaning: 'Shows strong ability to picture how shapes turn and fit together.',
    lowMeaning: 'Suggests practicing shape-rotation activities can make visual puzzles feel clearer.',
    practiceActivity: 'Play Spatial Rotation in Brain Games to practice picturing turned shapes.',
  },
  'Working Memory': {
    simpleExplanation: 'How well someone remembers and uses information for a short time.',
    importance: 'Helps hold instructions, phone numbers, or steps in mind while finishing a task.',
    highMeaning: 'Shows strong short-term recall and mental updating during brief tasks.',
    lowMeaning: 'Suggests practicing short memory sequences can help you get more comfortable with recall tasks.',
    practiceActivity: 'Play Working Memory Challenge or Memory Matrix in Brain Games.',
  },
  'Processing Speed': {
    simpleExplanation: 'How quickly someone understands and responds to simple information.',
    importance: 'Helps complete routine reading, matching, and timed tasks smoothly without rushing mistakes.',
    highMeaning: 'Shows quick visual scanning and steady, accurate responses.',
    lowMeaning: 'Suggests you took more time or missed a few quick matches—practicing short timed tasks can help.',
    practiceActivity: 'Play Reaction Speed Test in Brain Games to practice steady, fast responses.',
  },
};

export const PRACTICE_QUESTIONS = [
  {
    id: 'practice-1',
    domain: 'Abstract Reasoning',
    question_type: 'visual_svg',
    difficulty: 'Easy',
    construct: 'Fluid Rule Induction',
    research_basis: 'Cattell-Horn-Carroll Fluid Reasoning (Gf)',
    prompt: 'Warm-up: Each step rotates the arrow +90° clockwise. Which direction comes after Down?',
    visual: { kind: 'arrows', dirs: [0, 90, 180] },
    options: ['Left (270°)', 'Up (0°)', 'Right (90°)', 'Down (180°)'],
    expected_answer: 'Left (270°)',
    explanation: 'Up (0°) → Right (90°) → Down (180°) → Left (270°).',
  },
  {
    id: 'practice-2',
    domain: 'Verbal Reasoning',
    question_type: 'multiple_choice',
    difficulty: 'Easy',
    construct: 'Proportional Verbal Analogy',
    research_basis: 'Verbal Comprehension & Semantic Mapping (Gc)',
    prompt: 'Warm-up: Compass is to Direction as Thermometer is to ___?',
    options: ['Distance', 'Temperature', 'Weight', 'Speed'],
    expected_answer: 'Temperature',
    explanation: 'A compass measures direction; a thermometer measures temperature.',
  },
];

// Research-informed, original question bank (24 items per pathway: 8 domains x [Easy, Medium, Hard]).
// Calibration status: 'pilot_pending' — awaiting empirical item difficulty & discrimination analysis.
const QUESTION_BANK = {
  child: [
    // 1. Logical Reasoning
    {
      id: 'c-log-e',
      domain: 'Logical Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Easy',
      construct: 'Categorical Syllogism',
      research_basis: 'Johnson-Laird Mental Models / Deductive Logic',
      calibration_status: 'pilot_pending',
      prompt: 'All owls have wings. Pip is an owl. Therefore, Pip must:',
      options: ['Have wings', 'Swim in oceans', 'Have four paws', 'Live underground'],
      expected_answer: 'Have wings',
    },
    {
      id: 'c-log-m',
      domain: 'Logical Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Medium',
      construct: 'Transitive Relational Inference',
      research_basis: 'Linear Syllogistic Reasoning Research',
      calibration_status: 'pilot_pending',
      prompt: 'Maya finished the race before Leo. Leo finished before Sam. Who finished first?',
      options: ['Maya', 'Leo', 'Sam', 'Maya and Sam tied'],
      expected_answer: 'Maya',
    },
    {
      id: 'c-log-h',
      domain: 'Logical Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Hard',
      construct: 'Conditional Contrapositive (Modus Tollens)',
      research_basis: 'Evans Conditional Reasoning Paradigm',
      calibration_status: 'pilot_pending',
      prompt: 'Rule: If it rains, the playground slides get wet. Today the slides are completely dry. What do we know?',
      options: ['It did not rain today', 'It rained earlier', 'It is snowing', 'Someone dried the grass'],
      expected_answer: 'It did not rain today',
    },

    // 2. Abstract Reasoning
    {
      id: 'c-abs-e',
      domain: 'Abstract Reasoning',
      question_type: 'visual_svg',
      difficulty: 'Easy',
      construct: 'Quantitative Visual Progression',
      research_basis: 'Fluid Reasoning (Gf) Inductive Rule Mapping',
      calibration_status: 'pilot_pending',
      prompt: 'Observe how the circles grow from step to step. What comes next?',
      visual: {
        kind: 'sequence',
        steps: [
          { shape: 'circle', count: 1, color: '#a855f7' },
          { shape: 'circle', count: 2, color: '#a855f7' },
          { shape: 'circle', count: 3, color: '#a855f7' },
        ],
      },
      options: ['4 purple circles', '2 blue squares', '1 purple circle', '3 purple circles'],
      expected_answer: '4 purple circles',
    },
    {
      id: 'c-abs-m',
      domain: 'Abstract Reasoning',
      question_type: 'visual_svg',
      difficulty: 'Medium',
      construct: 'Cyclic Directional Rotation',
      research_basis: 'Fluid Reasoning (Gf) Transformation Rules',
      calibration_status: 'pilot_pending',
      prompt: 'Each step rotates the arrow 90° clockwise: Up → Right → Down → ___?',
      visual: { kind: 'arrows', dirs: [0, 90, 180] },
      options: ['Left (270°)', 'Up (0°)', 'Right (90°)', 'Down (180°)'],
      expected_answer: 'Left (270°)',
    },
    {
      id: 'c-abs-h',
      domain: 'Abstract Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Hard',
      construct: 'Dual-Attribute Rule Integration',
      research_basis: 'Relational Complexity & Fluid Induction',
      calibration_status: 'pilot_pending',
      prompt: 'Rule: Shape cycles [Circle → Square → Triangle → Circle] and color alternates [Blue, Gold, Blue, Gold]. Step 1 is Blue Circle. What is Step 4?',
      options: ['Gold Circle', 'Blue Circle', 'Gold Square', 'Blue Triangle'],
      expected_answer: 'Gold Circle',
    },

    // 3. Pattern Recognition
    {
      id: 'c-pat-e',
      domain: 'Pattern Recognition',
      question_type: 'multiple_choice',
      difficulty: 'Easy',
      construct: 'Alternating Binary Pattern',
      research_basis: 'Perceptual Serial Pattern Learning',
      calibration_status: 'pilot_pending',
      prompt: 'Which symbol continues the pattern: ★, ●, ★, ●, ★, ___?',
      options: ['★', '●', '▲', '■'],
      expected_answer: '●',
    },
    {
      id: 'c-pat-m',
      domain: 'Pattern Recognition',
      question_type: 'multiple_choice',
      difficulty: 'Medium',
      construct: 'Triadic Repeating Cycle',
      research_basis: 'Serial Order & Rule Extraction',
      calibration_status: 'pilot_pending',
      prompt: 'Find the missing symbol: ▲, ▲, ●, ▲, ▲, ●, ▲, ___, ●',
      options: ['▲', '●', '■', '◆'],
      expected_answer: '▲',
    },
    {
      id: 'c-pat-h',
      domain: 'Pattern Recognition',
      question_type: 'multiple_choice',
      difficulty: 'Hard',
      construct: 'Second-Order Difference Sequence',
      research_basis: 'Inductive Rule Discovery',
      calibration_status: 'pilot_pending',
      prompt: 'Notice how the jump increases each step (+1, +2, +3, +4): 1, 2, 4, 7, 11, ___',
      options: ['14', '15', '16', '18'],
      expected_answer: '16',
    },

    // 4. Verbal Reasoning
    {
      id: 'c-ver-e',
      domain: 'Verbal Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Easy',
      construct: 'Semantic Category Exclusion',
      research_basis: 'Verbal Categorization & Conceptual Vocabulary (Gc)',
      calibration_status: 'pilot_pending',
      prompt: 'Which word belongs to a different category than the other three?',
      options: ['Apple', 'Banana', 'Carrot', 'Orange'],
      expected_answer: 'Carrot',
    },
    {
      id: 'c-ver-m',
      domain: 'Verbal Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Medium',
      construct: 'Antonymic Relational Mapping',
      research_basis: 'Semantic Relational Reasoning',
      calibration_status: 'pilot_pending',
      prompt: 'Brave is to Fearful as Generous is to ___?',
      options: ['Kind', 'Selfish', 'Friendly', 'Helpful'],
      expected_answer: 'Selfish',
    },
    {
      id: 'c-ver-h',
      domain: 'Verbal Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Hard',
      construct: 'Contextual Reading Inference',
      research_basis: 'Language Comprehension & Pragmatic Inference',
      calibration_status: 'pilot_pending',
      prompt: '"Although the trail was steep, Noah smiled when he saw the valley below." Why did Noah likely smile?',
      options: [
        'He enjoyed the view despite the hard climb',
        'He wanted to climb back down immediately',
        'He lost his backpack on the trail',
        'He prefers flat sidewalks',
      ],
      expected_answer: 'He enjoyed the view despite the hard climb',
    },

    // 5. Numerical Reasoning
    {
      id: 'c-num-e',
      domain: 'Numerical Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Easy',
      construct: 'Quantitative Comparison',
      research_basis: 'CHC Quantitative Knowledge (Gq)',
      calibration_status: 'pilot_pending',
      prompt: 'Two baskets together hold 18 apples. Basket A has 7 apples. How many apples are in Basket B?',
      options: ['9', '11', '12', '25'],
      expected_answer: '11',
    },
    {
      id: 'c-num-m',
      domain: 'Numerical Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Medium',
      construct: 'Proportional Scaling',
      research_basis: 'Multiplicative & Proportional Reasoning',
      calibration_status: 'pilot_pending',
      prompt: 'If 2 notebooks cost 6 tokens, how many tokens do 5 notebooks cost?',
      options: ['12', '15', '18', '30'],
      expected_answer: '15',
    },
    {
      id: 'c-num-h',
      domain: 'Numerical Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Hard',
      construct: 'Multi-Step Quantitative Balance',
      research_basis: 'Pre-Algebraic Relational Reasoning',
      calibration_status: 'pilot_pending',
      prompt: 'On a balanced scale, 1 triangle + 2 circles weigh the same as 10. If 1 triangle = 4, what does 1 circle weigh?',
      options: ['2', '3', '4', '6'],
      expected_answer: '3',
    },

    // 6. Spatial Reasoning
    {
      id: 'c-spa-e',
      domain: 'Spatial Reasoning',
      question_type: 'spatial_svg',
      difficulty: 'Easy',
      construct: '2D Mental Rotation',
      research_basis: 'Shepard & Metzler Mental Rotation Paradigm',
      calibration_status: 'pilot_pending',
      prompt: 'Which option shows the reference L-shape rotated (not flipped like a mirror)?',
      visual: {
        kind: 'polyomino_choice',
        reference: [[0, 0], [1, 0], [2, 0], [2, 1]],
        candidates: [
          { label: 'Option A', coords: [[0, 0], [0, 1], [0, 2], [1, 0]] },
          { label: 'Option B', coords: [[0, 1], [1, 1], [2, 0], [2, 1]] },
          { label: 'Option C', coords: [[0, 0], [0, 1], [1, 0], [1, 1]] },
          { label: 'Option D', coords: [[0, 0], [1, 0], [1, 1], [2, 1]] },
        ],
      },
      options: ['Option A', 'Option B', 'Option C', 'Option D'],
      expected_answer: 'Option A',
    },
    {
      id: 'c-spa-m',
      domain: 'Spatial Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Medium',
      construct: 'Paper Folding & Symmetry',
      research_basis: 'Visual-Spatial Transformation (Gv)',
      calibration_status: 'pilot_pending',
      prompt: 'You fold a square paper in half once and punch one hole through the center fold. When unfolded, you see:',
      options: ['1 hole on the crease', '2 separate holes', '4 holes', 'No holes'],
      expected_answer: '1 hole on the crease',
    },
    {
      id: 'c-spa-h',
      domain: 'Spatial Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Hard',
      construct: 'Spatial Perspective Taking',
      research_basis: 'Mental Frame Rotation & Perspective Research',
      calibration_status: 'pilot_pending',
      prompt: 'You face North, turn 90° right, then turn 180° around, then turn 90° left. Which direction are you facing now?',
      options: ['North', 'East', 'South', 'West'],
      expected_answer: 'South',
    },

    // 7. Working Memory
    {
      id: 'c-wm-e',
      domain: 'Working Memory',
      question_type: 'memory_recall',
      difficulty: 'Easy',
      construct: 'Short-Term Digit Span',
      research_basis: 'Baddeley Phonological Loop Span Research',
      calibration_status: 'pilot_pending',
      prompt: 'Memorize the 4-digit sequence shown briefly, then select the exact match.',
      memoryPayload: '4 - 7 - 2 - 9',
      viewMs: 3200,
      options: ['4 - 7 - 2 - 9', '4 - 2 - 7 - 9', '7 - 4 - 2 - 9', '4 - 7 - 9 - 2'],
      expected_answer: '4 - 7 - 2 - 9',
    },
    {
      id: 'c-wm-m',
      domain: 'Working Memory',
      question_type: 'memory_recall',
      difficulty: 'Medium',
      construct: 'Backward Visual-Symbolic Span',
      research_basis: 'Central Executive Reordering Capacity',
      calibration_status: 'pilot_pending',
      prompt: 'Memorize these 4 symbols in order, then select the REVERSE order.',
      memoryPayload: '▲  ●  ★  ■',
      viewMs: 3400,
      options: ['■  ★  ●  ▲', '▲  ●  ★  ■', '■  ●  ★  ▲', '★  ■  ▲  ●'],
      expected_answer: '■  ★  ●  ▲',
    },
    {
      id: 'c-wm-h',
      domain: 'Working Memory',
      question_type: 'memory_recall',
      difficulty: 'Hard',
      construct: 'Mental Updating & Re-sequencing',
      research_basis: 'Working Memory Executive Manipulation',
      calibration_status: 'pilot_pending',
      prompt: 'Memorize these digits and select them sorted from SMALLEST to LARGEST.',
      memoryPayload: '8   3   9   2   6',
      viewMs: 3000,
      options: ['2  3  6  8  9', '2  3  8  6  9', '3  2  6  8  9', '2  6  3  8  9'],
      expected_answer: '2  3  6  8  9',
    },

    // 8. Processing Speed
    {
      id: 'c-ps-e',
      domain: 'Processing Speed',
      question_type: 'speed_match',
      difficulty: 'Easy',
      construct: 'Visual Target Search',
      research_basis: 'Salthouse Perceptual Speed Paradigm',
      calibration_status: 'pilot_pending',
      prompt: 'Quickly count how many times ◆ appears:  ◆  ●  ◆  ▲  ◆  ■  ●  ◆',
      options: ['2', '3', '4', '5'],
      expected_answer: '4',
    },
    {
      id: 'c-ps-m',
      domain: 'Processing Speed',
      question_type: 'speed_match',
      difficulty: 'Medium',
      construct: 'Rapid Alphanumeric Comparison',
      research_basis: 'Perceptual Speed & Visual Discrimination (Gs)',
      calibration_status: 'pilot_pending',
      prompt: 'Select the ONLY pair where both codes are identical:',
      options: ['A7B - A7D', 'K4M - K4M', 'P9Q - P6Q', 'R2T - R3T'],
      expected_answer: 'K4M - K4M',
    },
    {
      id: 'c-ps-h',
      domain: 'Processing Speed',
      question_type: 'speed_match',
      difficulty: 'Hard',
      construct: 'Dual-Target Symbol Scanning',
      research_basis: 'Visual Selective Attention & Speeded Scanning',
      calibration_status: 'pilot_pending',
      prompt: 'Count the TOTAL number of ★ and ▲ combined:  ★ ● ◆ ▲ ■ ★ ● ▲ ◆ ★',
      options: ['4', '5', '6', '7'],
      expected_answer: '5',
    },
  ],

  adolescent: [
    // 1. Logical Reasoning
    {
      id: 't-log-e',
      domain: 'Logical Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Easy',
      construct: 'Categorical Inclusion',
      research_basis: 'Johnson-Laird Mental Model Logic',
      calibration_status: 'pilot_pending',
      prompt: 'All biology lab reports require citations. This assignment is a biology lab report. Therefore:',
      options: [
        'This assignment requires citations',
        'Only citations are graded',
        'No other classes use citations',
        'This assignment has no data',
      ],
      expected_answer: 'This assignment requires citations',
    },
    {
      id: 't-log-m',
      domain: 'Logical Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Medium',
      construct: 'Existential Quantifier Syllogism',
      research_basis: 'Aristotelian & Mental-Model Syllogistic Reasoning',
      calibration_status: 'pilot_pending',
      prompt: 'All robotics club members learn coding. Some chess players are robotics club members. Which statement MUST be true?',
      options: [
        'All chess players learn coding',
        'Some chess players learn coding',
        'No chess players learn coding',
        'All coders play chess',
      ],
      expected_answer: 'Some chess players learn coding',
    },
    {
      id: 't-log-h',
      domain: 'Logical Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Hard',
      construct: 'Constraint Satisfaction Inference',
      research_basis: 'Multi-Constraint Deductive Problem Solving',
      calibration_status: 'pilot_pending',
      prompt: 'Three students (Ali, Bea, Chen) sit in seats 1, 2, 3. Ali is not in seat 1. Bea is next to Chen, and Chen is in seat 1. Who is in seat 3?',
      options: ['Ali', 'Bea', 'Chen', 'Cannot be determined'],
      expected_answer: 'Ali',
    },

    // 2. Abstract Reasoning
    {
      id: 't-abs-e',
      domain: 'Abstract Reasoning',
      question_type: 'visual_svg',
      difficulty: 'Easy',
      construct: 'Sequential Count Induction',
      research_basis: 'Cattell-Horn-Carroll Fluid Reasoning (Gf)',
      calibration_status: 'pilot_pending',
      prompt: 'Identify the rule connecting the visual frames. Which frame follows?',
      visual: {
        kind: 'sequence',
        steps: [
          { shape: 'square', count: 1, color: '#3b82f6' },
          { shape: 'square', count: 2, color: '#3b82f6' },
          { shape: 'square', count: 3, color: '#3b82f6' },
        ],
      },
      options: ['4 blue squares', '3 purple circles', '5 blue squares', '2 blue squares'],
      expected_answer: '4 blue squares',
    },
    {
      id: 't-abs-m',
      domain: 'Abstract Reasoning',
      question_type: 'visual_svg',
      difficulty: 'Medium',
      construct: 'Angular Step Transformation',
      research_basis: 'Fluid Analogical & Rotational Rule Induction',
      calibration_status: 'pilot_pending',
      prompt: 'Each frame rotates the arrow +90° clockwise and adds 1 marker. Step 1: Up (1), Step 2: Right (2), Step 3: Down (3). What is Step 4?',
      visual: { kind: 'arrows', dirs: [0, 90, 180] },
      options: ['Left (270°) with 4 markers', 'Up (0°) with 4 markers', 'Left (270°) with 3 markers', 'Right (90°) with 4 markers'],
      expected_answer: 'Left (270°) with 4 markers',
    },
    {
      id: 't-abs-h',
      domain: 'Abstract Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Hard',
      construct: 'Compound Operator Composition',
      research_basis: 'Relational Complexity Theory (Halford)',
      calibration_status: 'pilot_pending',
      prompt: 'Operator F flips a shape vertically; Operator R rotates it 90° clockwise. On a letter "L", applying R then R is equivalent to:',
      options: ['A 180° rotation', 'No change (0°)', 'A vertical flip only', 'A 90° counter-clockwise turn'],
      expected_answer: 'A 180° rotation',
    },

    // 3. Pattern Recognition
    {
      id: 't-pat-e',
      domain: 'Pattern Recognition',
      question_type: 'multiple_choice',
      difficulty: 'Easy',
      construct: 'Constant-Difference Sequence',
      research_basis: 'Serial Inductive Reasoning',
      calibration_status: 'pilot_pending',
      prompt: 'Identify the next value: 7, 13, 19, 25, ___',
      options: ['29', '31', '32', '35'],
      expected_answer: '31',
    },
    {
      id: 't-pat-m',
      domain: 'Pattern Recognition',
      question_type: 'multiple_choice',
      difficulty: 'Medium',
      construct: 'Quadratic Growth Pattern',
      research_basis: 'Non-Linear Inductive Rule Extraction',
      calibration_status: 'pilot_pending',
      prompt: 'Determine the missing term (differences increase by +2 each step): 2, 5, 10, 17, 26, ___',
      options: ['35', '37', '39', '41'],
      expected_answer: '37',
    },
    {
      id: 't-pat-h',
      domain: 'Pattern Recognition',
      question_type: 'multiple_choice',
      difficulty: 'Hard',
      construct: 'Interleaved Dual-Series Pattern',
      research_basis: 'Executive Attention & Dual-Rule Tracking',
      calibration_status: 'pilot_pending',
      prompt: 'Two alternating rules run together: 10, 2, 13, 4, 16, 8, 19, ___',
      options: ['12', '16', '22', '24'],
      expected_answer: '16',
    },

    // 4. Verbal Reasoning
    {
      id: 't-ver-e',
      domain: 'Verbal Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Easy',
      construct: 'Functional Verbal Analogy',
      research_basis: 'Verbal Comprehension (Gc)',
      calibration_status: 'pilot_pending',
      prompt: 'Microscope is to Cells as Telescope is to ___?',
      options: ['Atoms', 'Galaxies', 'Oceans', 'Fossils'],
      expected_answer: 'Galaxies',
    },
    {
      id: 't-ver-m',
      domain: 'Verbal Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Medium',
      construct: 'Semantic Precision & Nuance',
      research_basis: 'Lexical Semantic Differentiation',
      calibration_status: 'pilot_pending',
      prompt: 'Which word is conceptually LEAST similar to the others?',
      options: ['Verify', 'Confirm', 'Validate', 'Contradict'],
      expected_answer: 'Contradict',
    },
    {
      id: 't-ver-h',
      domain: 'Verbal Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Hard',
      construct: 'Scientific Argument Evaluation',
      research_basis: 'Critical Verbal Comprehension',
      calibration_status: 'pilot_pending',
      prompt: '"Students who read 20 minutes daily scored higher on vocabulary quizzes; therefore, reading causes higher math grades." What is the main flaw?',
      options: [
        'It jumps to a conclusion about math from vocabulary data',
        '20 minutes is too short to read anything',
        'Vocabulary quizzes never use words',
        'Students do not take math tests',
      ],
      expected_answer: 'It jumps to a conclusion about math from vocabulary data',
    },

    // 5. Numerical Reasoning
    {
      id: 't-num-e',
      domain: 'Numerical Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Easy',
      construct: 'Proportional Ratio',
      research_basis: 'CHC Quantitative Reasoning (Gq)',
      calibration_status: 'pilot_pending',
      prompt: 'A lab mixture uses 2 parts water to 1 part solution. If you use 10 ml of water, how much solution is needed?',
      options: ['2 ml', '5 ml', '10 ml', '20 ml'],
      expected_answer: '5 ml',
    },
    {
      id: 't-num-m',
      domain: 'Numerical Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Medium',
      construct: 'Weighted Average Reasoning',
      research_basis: 'Quantitative Relational Modeling',
      calibration_status: 'pilot_pending',
      prompt: 'A student scored 80 on two quizzes and 95 on one quiz. What is the exact average across all three quizzes?',
      options: ['85', '87.5', '88', '90'],
      expected_answer: '85',
    },
    {
      id: 't-num-h',
      domain: 'Numerical Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Hard',
      construct: 'Inverse Rate Proportionality',
      research_basis: 'Quantitative Constraint Reasoning',
      calibration_status: 'pilot_pending',
      prompt: '4 volunteers can catalog a library shelf in 6 hours. Working at the same rate per person, how long would 6 volunteers take?',
      options: ['3 hours', '4 hours', '5 hours', '9 hours'],
      expected_answer: '4 hours',
    },

    // 6. Spatial Reasoning
    {
      id: 't-spa-e',
      domain: 'Spatial Reasoning',
      question_type: 'spatial_svg',
      difficulty: 'Easy',
      construct: '2D Chiral Rotation Discrimination',
      research_basis: 'Shepard & Metzler Mental Rotation',
      calibration_status: 'pilot_pending',
      prompt: 'Select the option that is a pure 2D rotation of the reference shape (not mirrored):',
      visual: {
        kind: 'polyomino_choice',
        reference: [[0, 0], [0, 1], [1, 1], [2, 1]],
        candidates: [
          { label: 'Option A', coords: [[0, 2], [1, 0], [1, 1], [1, 2]] }, // 90 deg CCW
          { label: 'Option B', coords: [[0, 0], [1, 0], [1, 1], [1, 2]] }, // mirror-rotated
          { label: 'Option C', coords: [[0, 0], [0, 1], [1, 0], [1, 1]] },
          { label: 'Option D', coords: [[0, 1], [1, 0], [1, 1], [2, 0]] },
        ],
      },
      options: ['Option A', 'Option B', 'Option C', 'Option D'],
      expected_answer: 'Option A',
    },
    {
      id: 't-spa-m',
      domain: 'Spatial Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Medium',
      construct: '3D Cube Face Topology',
      research_basis: 'Spatial Visualization & Mental Folding (Gv)',
      calibration_status: 'pilot_pending',
      prompt: 'On a standard 6-sided die, opposite faces always sum to 7. If 2 is on top and 3 faces you, what number is on the bottom?',
      options: ['4', '5', '6', '1'],
      expected_answer: '5',
    },
    {
      id: 't-spa-h',
      domain: 'Spatial Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Hard',
      construct: '3D Surface-Painted Decomposition',
      research_basis: 'Volumetric Mental Manipulation',
      calibration_status: 'pilot_pending',
      prompt: 'A 3×3×3 cube is painted on all outer faces and sliced into 27 unit cubes. How many unit cubes have NO paint at all?',
      options: ['1', '4', '6', '8'],
      expected_answer: '1',
    },

    // 7. Working Memory
    {
      id: 't-wm-e',
      domain: 'Working Memory',
      question_type: 'memory_recall',
      difficulty: 'Easy',
      construct: 'Alphanumeric Forward Span',
      research_basis: 'Working Memory Capacity Research',
      calibration_status: 'pilot_pending',
      prompt: 'Memorize the 5-character code briefly, then select the exact match.',
      memoryPayload: '9 - B - 4 - T - 2',
      viewMs: 3200,
      options: ['9 - B - 4 - T - 2', '9 - 4 - B - T - 2', '9 - B - T - 4 - 2', '2 - T - 4 - B - 9'],
      expected_answer: '9 - B - 4 - T - 2',
    },
    {
      id: 't-wm-m',
      domain: 'Working Memory',
      question_type: 'memory_recall',
      difficulty: 'Medium',
      construct: 'Backward Alphanumeric Reordering',
      research_basis: 'Baddeley Central Executive Updating',
      calibration_status: 'pilot_pending',
      prompt: 'Memorize the sequence briefly, then select it in REVERSE order.',
      memoryPayload: '5  K  8  R  3',
      viewMs: 3200,
      options: ['3  R  8  K  5', '5  K  8  R  3', '3  8  R  K  5', 'R  3  8  K  5'],
      expected_answer: '3  R  8  K  5',
    },
    {
      id: 't-wm-h',
      domain: 'Working Memory',
      question_type: 'memory_recall',
      difficulty: 'Hard',
      construct: 'Mental Arithmetic Updating Span',
      research_basis: 'Operation Span (OSPAN) Paradigm',
      calibration_status: 'pilot_pending',
      prompt: 'Memorize these 4 numbers and compute their TOTAL SUM.',
      memoryPayload: '7   9   4   6',
      viewMs: 2800,
      options: ['24', '25', '26', '28'],
      expected_answer: '26',
    },

    // 8. Processing Speed
    {
      id: 't-ps-e',
      domain: 'Processing Speed',
      question_type: 'speed_match',
      difficulty: 'Easy',
      construct: 'Exact String Verification',
      research_basis: 'Perceptual Speed & Visual Comparison (Gs)',
      calibration_status: 'pilot_pending',
      prompt: 'Identify the ONLY identical pair:',
      options: ['TR-402 | TR-420', 'MN-815 | MN-815', 'KP-693 | KP-639', 'VD-117 | VD-171'],
      expected_answer: 'MN-815 | MN-815',
    },
    {
      id: 't-ps-m',
      domain: 'Processing Speed',
      question_type: 'speed_match',
      difficulty: 'Medium',
      construct: 'Conjunctive Symbol Search',
      research_basis: 'Treisman Visual Search & Processing Speed',
      calibration_status: 'pilot_pending',
      prompt: 'Count how many times "◆" OR "★" appears:  ◆ ● ★ ■ ◆ ▲ ★ ● ◆ ★ ■',
      options: ['4', '5', '6', '7'],
      expected_answer: '6',
    },
    {
      id: 't-ps-h',
      domain: 'Processing Speed',
      question_type: 'speed_match',
      difficulty: 'Hard',
      construct: 'Symbol-Digit Substitution Speed',
      research_basis: 'Coding & Rapid Associative Speed Paradigm',
      calibration_status: 'pilot_pending',
      prompt: 'Key: [▲=3, ●=7, ■=2, ★=9]. Quickly decode:  ●  ▲  ★  ■',
      options: ['7392', '7329', '3792', '7932'],
      expected_answer: '7392',
    },
  ],

  adult: [
    // 1. Logical Reasoning
    {
      id: 'a-log-e',
      domain: 'Logical Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Easy',
      construct: 'Syllogistic Subset Inference',
      research_basis: 'Johnson-Laird Mental Models of Deduction',
      calibration_status: 'pilot_pending',
      prompt: 'If all analytical tasks require sustained attention, and some puzzles are analytical tasks, which statement MUST be true?',
      options: [
        'All puzzles require sustained attention',
        'Some puzzles require sustained attention',
        'No puzzles require sustained attention',
        'Sustained attention only applies to puzzles',
      ],
      expected_answer: 'Some puzzles require sustained attention',
    },
    {
      id: 'a-log-m',
      domain: 'Logical Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Medium',
      construct: 'Contrapositive Inference (Modus Tollens)',
      research_basis: 'Evans & Over Propositional Reasoning Research',
      calibration_status: 'pilot_pending',
      prompt: 'Rule: If Module A is active, then Indicator B illuminates. Indicator B is NOT illuminated. What logically follows?',
      options: [
        'Module A is active',
        'Module A is not active',
        'Indicator B is broken',
        'Both A and B are active',
      ],
      expected_answer: 'Module A is not active',
    },
    {
      id: 'a-log-h',
      domain: 'Logical Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Hard',
      construct: 'Multi-Premise Relational Ordering',
      research_basis: 'Constraint-Based Relational Deduction',
      calibration_status: 'pilot_pending',
      prompt: 'Four protocols (P, Q, R, S) run sequentially. P runs before R. Q runs immediately after S. R runs before S. Which runs THIRD?',
      options: ['P', 'Q', 'R', 'S'],
      expected_answer: 'S',
    },

    // 2. Abstract Reasoning
    {
      id: 'a-abs-e',
      domain: 'Abstract Reasoning',
      question_type: 'visual_svg',
      difficulty: 'Easy',
      construct: 'Directional Rotational Induction',
      research_basis: 'CHC Fluid Reasoning (Gf)',
      calibration_status: 'pilot_pending',
      prompt: 'Each frame rotates the arrow +90° clockwise. Which direction completes Step 4?',
      visual: { kind: 'arrows', dirs: [0, 90, 180] },
      options: ['Left (270°)', 'Up (0°)', 'Right (90°)', 'Down (180°)'],
      expected_answer: 'Left (270°)',
    },
    {
      id: 'a-abs-m',
      domain: 'Abstract Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Medium',
      construct: 'Dual-Feature Cyclic Transformation',
      research_basis: 'Fluid Rule Abstraction & Relational Integration',
      calibration_status: 'pilot_pending',
      prompt: 'Shape cycles [Circle → Triangle → Square → Circle]. Fill alternates [Solid → Outline]. If Step 1 is Solid Circle, what is Step 5?',
      options: ['Solid Triangle', 'Outline Triangle', 'Solid Square', 'Outline Circle'],
      expected_answer: 'Solid Triangle',
    },
    {
      id: 'a-abs-h',
      domain: 'Abstract Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Hard',
      construct: '2x2 Matrix Row-Column Invariance',
      research_basis: 'Carpenter, Just & Shell Rule-Taxonomy Research',
      calibration_status: 'pilot_pending',
      prompt: 'In a 3×3 visual grid, each row contains exactly one Circle, one Triangle, and one Square, and sides double per column (1, 2, 4). Row 3 already has 1-Circle and 2-Square. What is the missing cell?',
      options: ['4-Triangle', '4-Square', '2-Triangle', '1-Triangle'],
      expected_answer: '4-Triangle',
    },

    // 3. Pattern Recognition
    {
      id: 'a-pat-e',
      domain: 'Pattern Recognition',
      question_type: 'multiple_choice',
      difficulty: 'Easy',
      construct: 'Constant-Ratio Geometric Progression',
      research_basis: 'Inductive Rule Recognition',
      calibration_status: 'pilot_pending',
      prompt: 'Identify the missing value: 3, 6, 12, 24, 48, ___',
      options: ['72', '84', '96', '108'],
      expected_answer: '96',
    },
    {
      id: 'a-pat-m',
      domain: 'Pattern Recognition',
      question_type: 'multiple_choice',
      difficulty: 'Medium',
      construct: 'Second-Order Quadratic Sequence',
      research_basis: 'Sequential Inductive Reasoning',
      calibration_status: 'pilot_pending',
      prompt: 'Identify the next term (n² + 1 rule): 2, 5, 10, 17, 26, ___',
      options: ['35', '36', '37', '39'],
      expected_answer: '37',
    },
    {
      id: 'a-pat-h',
      domain: 'Pattern Recognition',
      question_type: 'multiple_choice',
      difficulty: 'Hard',
      construct: 'Additive Recurrence Pattern',
      research_basis: 'Complex Rule Induction & Working Memory Integration',
      calibration_status: 'pilot_pending',
      prompt: 'Each term equals the sum of the previous two terms minus 1: 3, 5, 7, 11, 17, ___',
      options: ['25', '27', '28', '29'],
      expected_answer: '27',
    },

    // 4. Verbal Reasoning
    {
      id: 'a-ver-e',
      domain: 'Verbal Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Easy',
      construct: 'Functional Proportional Analogy',
      research_basis: 'Sternberg Componential Verbal Analogy Research',
      calibration_status: 'pilot_pending',
      prompt: 'Hypothesis is to Experiment as Blueprint is to ___?',
      options: ['Demolition', 'Construction', 'Decoration', 'Inspection'],
      expected_answer: 'Construction',
    },
    {
      id: 'a-ver-m',
      domain: 'Verbal Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Medium',
      construct: 'Conceptual Domain Categorization',
      research_basis: 'Verbal Comprehension & Lexical Semantics (Gc)',
      calibration_status: 'pilot_pending',
      prompt: 'Which term does NOT belong conceptually with the other three?',
      options: ['Deduction', 'Inference', 'Syllogism', 'Decoration'],
      expected_answer: 'Decoration',
    },
    {
      id: 'a-ver-h',
      domain: 'Verbal Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Hard',
      construct: 'Methodological Claim Evaluation',
      research_basis: 'Pragmatic Language & Critical Reasoning',
      calibration_status: 'pilot_pending',
      prompt: '"Participants who slept 8 hours performed better on a memory task than those who slept 5 hours; therefore, sleeping 8 hours guarantees a high IQ." What is the key logical error?',
      options: [
        'Equating a single memory task with standardized IQ and assuming a guarantee',
        'Measuring sleep in hours instead of minutes',
        'Testing memory after sleep',
        'Comparing two groups of participants',
      ],
      expected_answer: 'Equating a single memory task with standardized IQ and assuming a guarantee',
    },

    // 5. Numerical Reasoning
    {
      id: 'a-num-e',
      domain: 'Numerical Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Easy',
      construct: 'Proportional Partitioning',
      research_basis: 'CHC Quantitative Reasoning (Gq)',
      calibration_status: 'pilot_pending',
      prompt: 'A research cohort has 120 participants. If 35% are assigned to Group A, how many participants are in Group B?',
      options: ['42', '68', '78', '85'],
      expected_answer: '78',
    },
    {
      id: 'a-num-m',
      domain: 'Numerical Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Medium',
      construct: 'Joint Rate Scaling',
      research_basis: 'Proportional Quantitative Inference',
      calibration_status: 'pilot_pending',
      prompt: 'If 3 analysts review 18 protocols in 2 hours, how many protocols can 5 analysts review in 4 hours at the same rate?',
      options: ['30', '45', '60', '72'],
      expected_answer: '60',
    },
    {
      id: 'a-num-h',
      domain: 'Numerical Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Hard',
      construct: 'Conditional Percentage Composition',
      research_basis: 'Multi-Step Quantitative Problem Solving',
      calibration_status: 'pilot_pending',
      prompt: 'A baseline score increases by 25% in Phase 1 and then decreases by 20% in Phase 2. Compared to the original baseline, the final score is:',
      options: ['5% higher', 'Exactly equal (0% change)', '5% lower', '10% higher'],
      expected_answer: 'Exactly equal (0% change)',
    },

    // 6. Spatial Reasoning
    {
      id: 'a-spa-e',
      domain: 'Spatial Reasoning',
      question_type: 'spatial_svg',
      difficulty: 'Easy',
      construct: '2D Chiral Rotation',
      research_basis: 'Shepard & Metzler Mental Rotation',
      calibration_status: 'pilot_pending',
      prompt: 'Select the shape that is a pure rotation (not a mirror reflection) of the reference polyomino:',
      visual: {
        kind: 'polyomino_choice',
        reference: [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2]],
        candidates: [
          { label: 'Option A', coords: [[0, 2], [1, 0], [1, 1], [1, 2], [2, 0]] },
          { label: 'Option B', coords: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]] },
          { label: 'Option C', coords: [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]] },
          { label: 'Option D', coords: [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2]] },
        ],
      },
      options: ['Option A', 'Option B', 'Option C', 'Option D'],
      expected_answer: 'Option A',
    },
    {
      id: 'a-spa-m',
      domain: 'Spatial Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Medium',
      construct: '3D Edge-Cube Enumeration',
      research_basis: 'Visual-Spatial Visualization (Gv)',
      calibration_status: 'pilot_pending',
      prompt: 'A 3×3×3 solid cube is painted on all outer faces and cut into 27 unit cubes. How many unit cubes have paint on EXACTLY 2 faces?',
      options: ['6', '8', '12', '18'],
      expected_answer: '12',
    },
    {
      id: 'a-spa-h',
      domain: 'Spatial Reasoning',
      question_type: 'multiple_choice',
      difficulty: 'Hard',
      construct: 'Cube-Net Mental Folding',
      research_basis: '3D Spatial Transformation Research',
      calibration_status: 'pilot_pending',
      prompt: 'In a "+"-shaped 6-square cube net with vertical strip [Top, Front, Bottom, Back] and arms [Left, Right] attached to Front, which face is opposite to Top when folded?',
      options: ['Bottom', 'Back', 'Left', 'Right'],
      expected_answer: 'Bottom',
    },

    // 7. Working Memory
    {
      id: 'a-wm-e',
      domain: 'Working Memory',
      question_type: 'memory_recall',
      difficulty: 'Easy',
      construct: 'Forward Alphanumeric Span',
      research_basis: 'Working Memory Capacity (Baddeley)',
      calibration_status: 'pilot_pending',
      prompt: 'Memorize the 5-item sequence briefly, then choose the exact match.',
      memoryPayload: '6  P  2  W  9',
      viewMs: 3200,
      options: ['6  P  2  W  9', '6  2  P  W  9', '6  P  W  2  9', '9  W  2  P  6'],
      expected_answer: '6  P  2  W  9',
    },
    {
      id: 'a-wm-m',
      domain: 'Working Memory',
      question_type: 'memory_recall',
      difficulty: 'Medium',
      construct: 'Backward Mixed-Span Reordering',
      research_basis: 'Central Executive Reordering Span',
      calibration_status: 'pilot_pending',
      prompt: 'Memorize the 6-character sequence briefly, then select it in REVERSE order.',
      memoryPayload: '7  K  3  M  9  2',
      viewMs: 3400,
      options: ['2  9  M  3  K  7', '7  K  3  M  9  2', '2  9  3  M  K  7', '9  2  M  3  K  7'],
      expected_answer: '2  9  M  3  K  7',
    },
    {
      id: 'a-wm-h',
      domain: 'Working Memory',
      question_type: 'memory_recall',
      difficulty: 'Hard',
      construct: 'Executive Arithmetic Updating',
      research_basis: 'Operation Span & Cognitive Load Research',
      calibration_status: 'pilot_pending',
      prompt: 'Memorize the 5 digits and select their EXACT SUM.',
      memoryPayload: '8   4   7   3   6',
      viewMs: 2900,
      options: ['26', '28', '29', '31'],
      expected_answer: '28',
    },

    // 8. Processing Speed
    {
      id: 'a-ps-e',
      domain: 'Processing Speed',
      question_type: 'speed_match',
      difficulty: 'Easy',
      construct: 'Rapid Code Pair Discrimination',
      research_basis: 'Salthouse Perceptual Speed (Gs)',
      calibration_status: 'pilot_pending',
      prompt: 'Identify the ONLY exact match between left and right codes:',
      options: ['NT-8492 | NT-8429', 'ZX-5107 | ZX-5107', 'QR-3381 | QR-3831', 'LM-7046 | LM-7048'],
      expected_answer: 'ZX-5107 | ZX-5107',
    },
    {
      id: 'a-ps-m',
      domain: 'Processing Speed',
      question_type: 'speed_match',
      difficulty: 'Medium',
      construct: 'Dual-Target Visual Scan',
      research_basis: 'Selective Visual Search Speed',
      calibration_status: 'pilot_pending',
      prompt: 'Count how many times "◆" OR "★" appears in total:  ◆ ● ★ ■ ◆ ▲ ★ ● ◆ ★ ■',
      options: ['4', '5', '6', '7'],
      expected_answer: '6',
    },
    {
      id: 'a-ps-h',
      domain: 'Processing Speed',
      question_type: 'speed_match',
      difficulty: 'Hard',
      construct: 'Digit-Symbol Substitution Coding',
      research_basis: 'Associative Processing Speed Paradigm',
      calibration_status: 'pilot_pending',
      prompt: 'Key: [◆=4, ▲=8, ●=1, ★=6, ■=3]. Quickly encode:  ★  ◆  ■  ▲  ●',
      options: ['64381', '64831', '63481', '46381'],
      expected_answer: '64381',
    },
  ],
};

export function buildAssessmentQuestions(ageGroup) {
  const cfg = PATHWAY_CONFIG[ageGroup] || PATHWAY_CONFIG['Adult (18-64)'];
  if (cfg.tier === 'child') return QUESTION_BANK.child;
  if (cfg.tier === 'adolescent') return QUESTION_BANK.adolescent;
  return QUESTION_BANK.adult;
}

const LOCAL_COG_ASSESSMENT_HISTORY_KEY = 'neurotrace_cognitive_assessments';
const IN_PROGRESS_ASSESSMENT_KEY = 'neurotrace_assessment_in_progress';

export function saveInProgressAssessment(state) {
  localStorage.setItem(IN_PROGRESS_ASSESSMENT_KEY, JSON.stringify(state));
}

export function loadInProgressAssessment() {
  try {
    const raw = localStorage.getItem(IN_PROGRESS_ASSESSMENT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearInProgressAssessment() {
  localStorage.removeItem(IN_PROGRESS_ASSESSMENT_KEY);
}

export function getLocalCognitiveAssessments() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_COG_ASSESSMENT_HISTORY_KEY) || '[]');
  } catch {
    return [];
  }
}

// Local scoring fallback mirroring backend/cognitive_assessment_engine.py
export function scoreCognitiveAssessmentLocally(payload) {
  const diffWeights = { Easy: 1.0, Medium: 1.15, Hard: 1.3 };
  const baselineRt = {
    'Child (6-12)': 26000,
    'Adolescent (13-17)': 20000,
    'Adult (18-64)': 18000,
    'Older Adult (65+)': 25000,
  }[payload.age_group] || 18000;

  let correct = 0;
  let unanswered = 0;
  let weightedCorrect = 0;
  let weightSum = 0;
  const validRts = [];
  const byDomain = {};

  for (const item of payload.items) {
    const isUnans = item.is_unanswered || !String(item.user_answer || '').trim();
    const isCorr =
      !isUnans &&
      String(item.user_answer).trim().toLowerCase() === String(item.expected_answer).trim().toLowerCase();
    const w = diffWeights[item.difficulty] || 1.0;

    if (isUnans) unanswered += 1;
    else {
      validRts.push(Number(item.response_time_ms || 0));
      if (isCorr) correct += 1;
    }

    weightSum += w;
    if (isCorr) weightedCorrect += w;

    if (!byDomain[item.domain]) byDomain[item.domain] = [];
    byDomain[item.domain].push({ ...item, is_correct: isCorr, is_unanswered: isUnans, weight: w });
  }

  const total = payload.items.length;
  const incorrect = total - correct - unanswered;
  const avgRt = validRts.length > 0 ? validRts.reduce((a, b) => a + b, 0) / validRts.length : 0;

  let consistency = 100;
  if (validRts.length >= 2 && avgRt > 0) {
    const variance = validRts.reduce((a, r) => a + (r - avgRt) ** 2, 0) / validRts.length;
    const cv = Math.sqrt(variance) / avgRt;
    consistency = Math.max(0, Math.min(100, (1 - Math.min(cv, 1)) * 100));
  } else if (validRts.length === 0) {
    consistency = 0;
  }

  const speedEff = avgRt > 0 ? Math.max(15, Math.min(100, 100 - avgRt / (baselineRt / 70))) : 0;
  const weightedAcc = (weightedCorrect / Math.max(weightSum, 1)) * 100;
  const overallScore = Number(
    Math.max(0, Math.min(100, weightedAcc * 0.7 + speedEff * 0.15 + consistency * 0.15)).toFixed(1)
  );

  const domainScores = {};
  for (const [dom, list] of Object.entries(byDomain)) {
    const dCorr = list.filter((i) => i.is_correct).length;
    const dUnans = list.filter((i) => i.is_unanswered).length;
    const dWCorr = list.reduce((a, i) => a + (i.is_correct ? i.weight : 0), 0);
    const dWSum = list.reduce((a, i) => a + i.weight, 0);
    const dRts = list.filter((i) => !i.is_unanswered).map((i) => i.response_time_ms);
    const dAvgRt = dRts.length > 0 ? dRts.reduce((a, b) => a + b, 0) / dRts.length : 0;
    const dSpeed = dAvgRt > 0 ? Math.max(15, Math.min(100, 100 - dAvgRt / (baselineRt / 70))) : 0;
    const dScore = Number(Math.max(0, Math.min(100, (dWCorr / dWSum) * 100 * 0.78 + dSpeed * 0.22)).toFixed(1));
    domainScores[dom] = {
      domain: dom,
      score: dScore,
      accuracy: Number(((dCorr / list.length) * 100).toFixed(1)),
      correct: dCorr,
      incorrect: list.length - dCorr - dUnans,
      unanswered: dUnans,
      total: list.length,
      avg_rt_ms: Number(dAvgRt.toFixed(1)),
    };
  }

  const sorted = Object.values(domainScores).sort((a, b) => b.score - a.score);
  const prev = getLocalCognitiveAssessments();
  const delta =
    prev.length > 0 ? Number((overallScore - prev[0].summary.cognitive_performance_score).toFixed(1)) : null;

  return {
    id: Date.now(),
    age: payload.age,
    age_group: payload.age_group,
    parental_consent_given: payload.parental_consent_given,
    assessment_name: 'NeuroTrace Structured Cognitive Assessment',
    assessment_version: '2.1.0',
    completed_at: new Date().toISOString(),
    summary: {
      total_questions: total,
      correct_answers: correct,
      incorrect_answers: incorrect,
      unanswered_questions: unanswered,
      accuracy_pct: Number(((correct / Math.max(total, 1)) * 100).toFixed(1)),
      total_time_ms: payload.total_time_ms,
      avg_response_time_ms: Number(avgRt.toFixed(1)),
      consistency_score: Number(consistency.toFixed(1)),
      cognitive_performance_score: overallScore,
      scoring_rules:
        'Experimental Cognitive Performance Score (0-100) = 70% difficulty-weighted accuracy + 15% age-pathway pacing + 15% consistency. NEVER converted to an IQ score.',
    },
    domain_scores: domainScores,
    strengths: sorted.slice(0, 3).map((d) => `${d.domain}: ${d.score}/100 (${d.correct}/${d.total} correct)`),
    practice_areas: sorted
      .slice(-3)
      .reverse()
      .map((d) => `${d.domain}: ${d.score}/100 (${d.correct}/${d.total} correct)`),
    recommendations: sorted
      .slice(-3)
      .reverse()
      .map((d) => ({
        domain: d.domain,
        game_slug: 'pattern-detective',
        game_name: 'Brain Games Training',
        recommended_difficulty: d.accuracy < 55 ? 'Easy' : d.accuracy < 85 ? 'Medium' : 'Hard',
        reason: `Practice ${d.domain} (${d.score}/100) in Brain Games.`,
      })),
    ai_insights: {
      is_experimental: true,
      age_pathway: payload.age_group,
      previous_assessments_count: prev.length,
      delta_vs_previous: delta,
      trend:
        delta === null ? 'Baseline Established' : delta > 1 ? 'Improving' : delta < -1 ? 'Declining' : 'Stable',
      interpretation: `Completed under the ${payload.age_group} pathway. Experimental Cognitive Performance Score: ${overallScore}/100. Official IQ Score: Not Available without an authorized standardized assessment.`,
    },
  };
}

export async function submitCognitiveAssessment(payload, { isAuthenticated, backendOnline }) {
  if (isAuthenticated && backendOnline && getStoredToken()) {
    const report = await apiRequest('/api/cognitive-assessment/submit', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return report;
  }
  const localReport = scoreCognitiveAssessmentLocally(payload);
  const existing = getLocalCognitiveAssessments();
  localStorage.setItem(LOCAL_COG_ASSESSMENT_HISTORY_KEY, JSON.stringify([localReport, ...existing]));
  return localReport;
}

export async function fetchCognitiveAssessmentHistory({ isAuthenticated, backendOnline }) {
  if (isAuthenticated && backendOnline && getStoredToken()) {
    const res = await apiRequest('/api/cognitive-assessment/history');
    return res.assessments || [];
  }
  return getLocalCognitiveAssessments();
}
