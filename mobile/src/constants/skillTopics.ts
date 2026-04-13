export type PredefinedSkill = {
  label: string
  emoji: string
  subtopics: string[]
}

export const PREDEFINED_SKILLS: PredefinedSkill[] = [
  {
    label: 'Frontend',
    emoji: '🌐',
    subtopics: [
      'HTML tags', 'Semantic HTML', 'Forms & inputs', 'Tables',
      'CSS basics', 'Flexbox', 'CSS Grid', 'Positioning', 'Animations',
      'JS basics', 'Variables & types', 'Functions', 'Arrays', 'Objects',
      'DOM manipulation', 'Events', 'Fetch / AJAX', 'ES6+', 'Promises & async',
      'React', 'Components', 'Hooks', 'State management', 'TypeScript', 'Git',
    ],
  },
  {
    label: 'Backend',
    emoji: '⚙️',
    subtopics: [
      'Node.js basics', 'npm / modules', 'Express', 'Routing', 'Middleware',
      'REST APIs', 'HTTP methods', 'JSON', 'SQL basics', 'PostgreSQL',
      'MongoDB', 'ORMs', 'Authentication', 'JWT / sessions', 'Hashing & security',
      'Docker', 'Testing', 'CI/CD', 'Environment vars', 'Error handling',
    ],
  },
  {
    label: 'English',
    emoji: '🗣️',
    subtopics: [
      'Alphabet & sounds', 'Basic phrases', 'Numbers & dates', 'Articles (a/an/the)',
      'Present simple', 'Present continuous', 'Past simple', 'Past continuous',
      'Future (will)', 'Future (going to)', 'Questions', 'Negations',
      'Adjectives', 'Adverbs', 'Prepositions', 'Comparatives & superlatives',
      'Modal verbs', 'Conditionals', 'Passive voice', 'Phrasal verbs', 'Idioms',
    ],
  },
  {
    label: 'Python',
    emoji: '🐍',
    subtopics: [
      'Variables & types', 'Conditionals', 'Loops', 'Functions', 'Lists',
      'Dicts & sets', 'String methods', 'File I/O', 'Exceptions',
      'OOP basics', 'Classes & objects', 'Inheritance', 'Modules & packages',
      'pip & venvs', 'Generators', 'Decorators', 'Testing', 'Type hints',
    ],
  },
  {
    label: 'Data Science',
    emoji: '📊',
    subtopics: [
      'Python basics', 'NumPy', 'Pandas', 'Data cleaning', 'Matplotlib',
      'Seaborn', 'SQL', 'Statistics basics', 'Probability',
      'ML basics', 'Scikit-learn', 'Linear regression', 'Classification',
      'Clustering', 'Feature engineering', 'Model evaluation', 'Jupyter',
    ],
  },
  {
    label: 'Mobile Dev',
    emoji: '📱',
    subtopics: [
      'React Native basics', 'Components & props', 'State & hooks', 'StyleSheet',
      'Flexbox layout', 'Navigation', 'Stack navigator', 'Tab navigator',
      'FlatList', 'Forms & inputs', 'API calls', 'Auth flows',
      'AsyncStorage', 'Push notifications', 'Animations', 'App Store deploy',
    ],
  },
  {
    label: 'UI/UX Design',
    emoji: '🎨',
    subtopics: [
      'Design principles', 'Typography', 'Color theory', 'Spacing & layout',
      'Figma basics', 'Frames & components', 'Auto layout', 'Prototyping',
      'User research', 'Personas', 'Wireframing', 'Usability testing',
      'Design systems', 'Accessibility', 'Micro-interactions',
    ],
  },
  {
    label: 'DevOps',
    emoji: '🚀',
    subtopics: [
      'Linux basics', 'Shell scripting', 'Git & branching', 'SSH & permissions',
      'Docker', 'Docker Compose', 'Kubernetes basics', 'Helm',
      'CI/CD concepts', 'GitHub Actions', 'Nginx', 'SSL & HTTPS',
      'AWS basics', 'Terraform', 'Monitoring & logging',
    ],
  },
  {
    label: 'Spanish',
    emoji: '🇪🇸',
    subtopics: [
      'Alphabet & pronunciation', 'Basic phrases', 'Numbers & dates', 'Articles',
      'Ser vs Estar', 'Present tense', 'Reflexive verbs', 'Preterite',
      'Imperfect', 'Future tense', 'Conditional', 'Subjunctive',
      'Questions', 'Negations', 'Adjectives', 'Prepositions', 'Idioms',
    ],
  },
  {
    label: 'Chess',
    emoji: '♟️',
    subtopics: [
      'Piece movements', 'Special moves', 'Basic checkmates', 'Piece values',
      'Opening principles', 'Common openings', 'Tactics basics', 'Fork & skewer',
      'Pin & discovered attack', 'Endgame basics', 'King & pawn endings',
      'Rook endings', 'Positional play', 'Pawn structure', 'Time management',
    ],
  },
]

export const LEVELS = [
  { key: 'beginner', label: 'Complete beginner', desc: "Haven't touched this yet" },
  { key: 'some', label: 'Some exposure', desc: 'Tried it, know the basics' },
  { key: 'intermediate', label: 'Intermediate', desc: 'Comfortable, want to go deeper' },
  { key: 'advanced', label: 'Advanced', desc: 'Looking to fill gaps & master edge cases' },
] as const

export type LevelKey = typeof LEVELS[number]['key']
