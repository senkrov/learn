import type { CourseId, CourseMeta, DomainMeta, Lesson, UnitMeta } from '../types/curriculum';

export const DOMAINS: DomainMeta[] = [
  {
    id: 'physics',
    title: 'Physics',
    shortTitle: 'Physics',
    tagline: 'First-principles thinking: understand cause, effect, and physical limits so you can tell a good decision from a bad one.',
    accentVar: '--accent-physics',
    accentSoftVar: '--accent-physics-soft',
  },
  {
    id: 'math',
    title: 'Basic Math',
    shortTitle: 'Basic Math',
    tagline: 'A practical brush-up on the everyday math that actually matters — percentages, growth, estimation, and reading numbers clearly.',
    accentVar: '--accent-math',
    accentSoftVar: '--accent-math-soft',
  },
  {
    id: 'biology',
    title: 'Biology',
    shortTitle: 'Biology',
    tagline: 'How living systems and your own body work — cells, energy, sleep, immunity, genetics, and evolution.',
    accentVar: '--accent-biology',
    accentSoftVar: '--accent-biology-soft',
  },
  {
    id: 'ai',
    title: 'AI',
    shortTitle: 'AI',
    tagline: 'How modern AI actually works under the hood, where it shines, where it breaks, and how to use it well every day.',
    accentVar: '--accent-ai',
    accentSoftVar: '--accent-ai-soft',
  },
];

interface LessonSeed {
  id: string;
  slug: string;
  labId?: string;
  status?: 'live' | 'placeholder';
  number: string;
  title: string;
  question: string;
  pocketRule: string;
  learningObjectives: string[];
  estimatedMinutes?: number;
  checkpoints?: Lesson['checkpoints'];
}

interface UnitSeed {
  id: string;
  number: number;
  title: string;
  summary: string;
  lessons: LessonSeed[];
}

interface CourseSeed {
  id: CourseId;
  title: string;
  tagline: string;
  description: string;
  whyItMatters: string;
  units: UnitSeed[];
}

const COURSE_SEEDS: CourseSeed[] = [
  {
    id: 'physics',
    title: 'Physics',
    tagline: 'First-principles thinking for real-world decisions',
    description:
      'Break complex claims down to physical reality. Learn how motion, energy, constraints, and scale govern everything from braking distances to big decisions.',
    whyItMatters:
      'When you reason from physical first principles instead of repeating opinions, you can spot bad ideas quickly and tell what will actually work.',
    units: [
      {
        id: 'physics-u1-motion',
        number: 1,
        title: 'Motion, Speed & Momentum',
        summary: 'How location, speed, direction, and speeding up or slowing down work in the real world.',
        lessons: [
          {
            id: 'lab-motion-first-principles',
            slug: 'position-velocity-and-acceleration',
            labId: 'motion-first-principles',
            status: 'live',
            number: '1.1',
            title: 'Position, Speed, and Acceleration',
            question:
              'How location, speed, direction, and speeding up or slowing down connect — and why stopping distance grows much faster than you expect.',
            pocketRule:
              'Velocity is speed plus direction. Acceleration is how much velocity changes each second. Double your speed and your stopping distance quadruples.',
            learningObjectives: [
              'Tell position, velocity (speed with direction), and acceleration apart in plain everyday terms.',
              'Read a live motion track alongside its position and speed graphs.',
              'Explain why an object can pause for an instant while still accelerating, and when negative acceleration means speeding up.',
              'See why doubling your speed makes your stopping distance four times longer.',
            ],
            estimatedMinutes: 8,
            checkpoints: [
              { id: 'mfp-check-peak', kind: 'check', label: 'Check: speed vs. acceleration at the top of a toss' },
              { id: 'mfp-check-signs', kind: 'check', label: 'Check: speeding up vs. slowing down' },
              { id: 'mfp-check-calc', kind: 'check', label: 'Practice: distance while speeding up' },
            ],
          },
          {
            id: 'lab-physics-1-2',
            slug: 'gravity-and-falling-things',
            labId: 'gravity-and-falling',
            status: 'live',
            number: '1.2',
            title: 'Gravity & Falling Things',
            question: 'Why heavy and light objects fall together when air gets out of the way, and what terminal speed really means.',
            pocketRule: 'Gravity pulls every falling object down at the same rate; air resistance is what makes feathers and rocks behave differently.',
            learningObjectives: [
              'See why heavy and light objects fall at the exact same rate without air.',
              'Estimate falling speed and distance using Earth’s 10 m/s each second rule.',
              'Explain how air drag grows with speed until a falling object reaches terminal speed.',
              'Apply fall physics to dropped phones, ladders, and parachutes.',
            ],
            estimatedMinutes: 7,
            checkpoints: [
              { id: 'grav-check-vacuum', kind: 'check', label: 'Check: heavy vs. light in a vacuum' },
              { id: 'grav-check-terminal', kind: 'check', label: 'Check: forces at terminal speed' },
              { id: 'grav-check-speed', kind: 'check', label: 'Practice: free-fall speed after 3 seconds' },
            ],
          },
          {
            id: 'lab-physics-1-3',
            slug: 'momentum-and-why-crashes-hurt',
            labId: 'momentum-and-crashes',
            status: 'live',
            number: '1.3',
            title: 'Momentum & Why Crashes Hurt',
            question: 'Why heavy, fast things are hard to stop — and how seatbelts and crumple zones buy time to save lives.',
            pocketRule: 'Stopping the same momentum over a longer time cuts peak impact force dramatically.',
            learningObjectives: [
              'Understand momentum in plain words as how hard something is to stop (heaviness × speed).',
              'See why stretching a stop over more time cuts peak impact force dramatically.',
              'Explain how crumple zones, airbags, seatbelts, and phone cases buy extra stopping time.',
              'Make smarter everyday decisions around heavy trucks, speed, and safety gear.',
            ],
            estimatedMinutes: 7,
            checkpoints: [
              { id: 'mom-check-heavy-slow', kind: 'check', label: 'Check: slow heavy truck vs. fast scooter' },
              { id: 'mom-check-cushion', kind: 'check', label: 'Check: why airbags and crumple zones save lives' },
              { id: 'mom-check-force', kind: 'check', label: 'Practice: average stopping force' },
            ],
          },
        ],
      },
      {
        id: 'physics-u2-energy',
        number: 2,
        title: 'Energy, Tradeoffs & Hard Limits',
        summary: 'Follow where energy goes so you can evaluate machines, bills, and bold claims.',
        lessons: [
          {
            id: 'lab-physics-2-1',
            slug: 'energy-can-only-change-form',
            number: '2.1',
            title: 'Energy Can Only Change Form',
            question: 'Track where energy goes in a car, a battery, or your body — and spot impossible claims instantly.',
            pocketRule: 'Energy never appears from nothing; it only moves from one form (chemical, electrical, motion, heat) into another.',
            learningObjectives: [
              'Trace energy inputs and outputs in everyday devices.',
              'Recognize why "free energy" and perpetual motion claims violate basic reality.',
              'Compare stored energy in food, gasoline, and modern batteries.',
            ],
          },
          {
            id: 'lab-physics-2-2',
            slug: 'friction-heat-and-why-nothing-is-free',
            number: '2.2',
            title: 'Friction, Heat & Why Nothing Is Free',
            question: 'Why every real machine leaks energy as heat, and how to judge efficiency claims in the real world.',
            pocketRule: 'Every conversion loses some usable energy to heat — the fewer wasteful conversions, the better the system.',
            learningObjectives: [
              'See where wasted heat goes in engines, brakes, and electronics.',
              'Compare real-world efficiency between gas engines, EVs, and heat pumps.',
              'Spot when an engineering claim ignores thermal limits.',
            ],
          },
          {
            id: 'lab-physics-2-3',
            slug: 'power-vs-energy-in-daily-life',
            number: '2.3',
            title: 'Power vs. Energy in Daily Life',
            question: 'The difference between how much energy you have and how fast you burn it — from electric bills to fast chargers.',
            pocketRule: 'Energy is the size of the tank; power is how fast you fill or drain it.',
            learningObjectives: [
              'Separate total energy (kWh) from flow rate (watts) on real bills and specs.',
              'Estimate charging times and home appliance costs without guessing.',
              'Make smarter decisions about solar, batteries, and home energy.',
            ],
          },
        ],
      },
      {
        id: 'physics-u3-judgment',
        number: 3,
        title: 'First-Principles Judgment',
        summary: 'Use physical reasoning to separate good decisions from hype and wishful thinking.',
        lessons: [
          {
            id: 'lab-physics-3-1',
            slug: 'breaking-problems-down-to-basics',
            number: '3.1',
            title: 'Breaking Problems Down to Basics',
            question: 'Strip away buzzwords and opinions until only hard facts and real constraints remain.',
            pocketRule: 'Before copying how something is usually done, ask what the fundamental constraints actually require.',
            learningObjectives: [
              'Separate inherited assumptions from physical or logical constraints.',
              'Build a bottom-up sanity check for costs, timelines, and designs.',
              'Tell the difference between reasoning by analogy and reasoning from first principles.',
            ],
          },
          {
            id: 'lab-physics-3-2',
            slug: 'feedback-loops-and-tipping-points',
            number: '3.2',
            title: 'Feedback Loops & Tipping Points',
            question: 'Why some systems steady themselves automatically while others spiral out of control.',
            pocketRule: 'Balancing feedback stabilizes a system; reinforcing feedback amplifies small nudges into big swings.',
            learningObjectives: [
              'Identify balancing vs. runaway feedback loops in nature, tech, and habits.',
              'See how delays in feedback cause overcorrection and oscillation.',
              'Spot tipping points before a small problem becomes irreversible.',
            ],
          },
          {
            id: 'lab-physics-3-3',
            slug: 'scale-why-bigger-changes-the-rules',
            number: '3.3',
            title: 'Scale: Why Bigger Changes the Rules',
            question: 'Why you cannot simply scale up a mouse into an elephant — or a prototype into a factory — without the physics changing.',
            pocketRule: 'When size doubles, surface area grows 4× while volume and weight grow 8× — changing heat, strength, and cost.',
            learningObjectives: [
              'Understand why surface area and volume grow at different rates.',
              'Explain why giant animals, tall buildings, and big batteries face new limits.',
              'Catch scaling mistakes when evaluating projects and businesses.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'math',
    title: 'Basic Math',
    tagline: 'A sharp brush-up on the everyday math that actually matters',
    description:
      'Skip dusty textbook drills. Sharpen the core mental math you actually use — percentages, proportions, growth over time, and reading numbers without getting misled.',
    whyItMatters:
      'Everyday life runs on numbers: paychecks, loans, prices, headlines, and odds. A few rock-solid habits protect you from costly mistakes.',
    units: [
      {
        id: 'math-u1-everyday',
        number: 1,
        title: 'Percentages, Rates & Estimation',
        summary: 'Read prices, discounts, rates, and claims cleanly in your head.',
        lessons: [
          {
            id: 'lab-math-1-1',
            slug: 'percentages-without-getting-fooled',
            number: '1.1',
            title: 'Percentages Without Getting Fooled',
            question: 'Why "up 50% then down 50%" does not bring you back to even, and how to read discounts and stats fast.',
            pocketRule: 'Always ask: a percentage of what? Percentage changes depend on the starting base.',
            learningObjectives: [
              'Compute quick percentages in your head using 10% and 1% anchors.',
              'Tell percentage points apart from relative percent change.',
              'Avoid the classic asymmetric gain-and-loss percentage trap.',
            ],
          },
          {
            id: 'lab-math-1-2',
            slug: 'ratios-rates-and-comparing-fairly',
            number: '1.2',
            title: 'Ratios, Rates & Comparing Fairly',
            question: 'Compare prices, speeds, and per-person stats cleanly instead of getting tricked by raw totals.',
            pocketRule: 'Put two choices on the same unit ("per ounce", "per hour", "per 1,000 people") before comparing.',
            learningObjectives: [
              'Normalize raw numbers into fair per-unit comparisons.',
              'Scale recipes, budgets, and timelines cleanly using ratios.',
              'Catch misleading charts that compare raw totals across unequal groups.',
            ],
          },
          {
            id: 'lab-math-1-3',
            slug: 'mental-estimation-and-sanity-checks',
            number: '1.3',
            title: 'Mental Estimation & Sanity Checks',
            question: 'Round smartly in your head to catch bad bills, broken spreadsheets, and absurd claims in seconds.',
            pocketRule: 'A rough estimate to within 10% catches 90% of real-world number mistakes immediately.',
            learningObjectives: [
              'Use order-of-magnitude rounding to check answers before trusting a calculator.',
              'Break big unfamiliar numbers into smaller everyday chunks.',
              'Spot off-by-10x errors in quotes, budgets, and news stories.',
            ],
          },
        ],
      },
      {
        id: 'math-u2-growth',
        number: 2,
        title: 'Growth, Compounding & Time',
        summary: 'See how steady percentage changes quietly snowball over years.',
        lessons: [
          {
            id: 'lab-math-2-1',
            slug: 'linear-vs-exponential-growth',
            number: '2.1',
            title: 'Linear vs. Exponential Growth',
            question: 'Why steady percentage growth looks slow at first and then explodes — in savings, debt, and viral spread.',
            pocketRule: 'Linear growth adds the same amount each step; exponential growth multiplies, so each step gets bigger.',
            learningObjectives: [
              'Tell additive growth apart from multiplicative growth at a glance.',
              'See why early stages of exponential curves look deceptively flat.',
              'Apply this intuition to savings, debt, and technology adoption.',
            ],
          },
          {
            id: 'lab-math-2-2',
            slug: 'compounding-interest-and-small-fees',
            number: '2.2',
            title: 'Compounding, Interest & Small Fees',
            question: 'How small yearly rates quietly reshape decades of loans, investments, and recurring fees.',
            pocketRule: 'Small percentage differences compound every year — working for you in savings and against you in fees and debt.',
            learningObjectives: [
              'See how a 1%–2% fee compounds into a huge share of long-term returns.',
              'Compare paying down high-interest debt vs. investing.',
              'Understand why starting earlier beats trying to catch up later.',
            ],
          },
          {
            id: 'lab-math-2-3',
            slug: 'doubling-time-in-your-head',
            number: '2.3',
            title: 'Doubling Time in Your Head',
            question: 'One simple mental shortcut to tell how fast any growing number will double.',
            pocketRule: 'Divide 72 by the yearly percentage rate to estimate how many years it takes to double.',
            learningObjectives: [
              'Use the Rule of 72 to estimate doubling time for savings, inflation, and debt.',
              'See how many doublings fit inside a 10-, 20-, or 30-year horizon.',
              'Sanity-check long-term financial projections in seconds.',
            ],
          },
        ],
      },
      {
        id: 'math-u3-decisions',
        number: 3,
        title: 'Averages, Odds & Smart Bets',
        summary: 'Make clear decisions when numbers are messy or outcomes are uncertain.',
        lessons: [
          {
            id: 'lab-math-3-1',
            slug: 'averages-can-lie-mean-vs-median',
            number: '3.1',
            title: 'Averages Can Lie (Mean vs. Median)',
            question: 'Why one billionaire in a coffee shop makes the "average" customer rich, and which number to trust instead.',
            pocketRule: 'Extreme outliers pull the mean; check the median to see what is actually typical.',
            learningObjectives: [
              'Distinguish mean, median, and spread using real income and housing examples.',
              'Recognize when a single "average" hides two very different groups.',
              'Ask the right follow-up question whenever someone quotes an average.',
            ],
          },
          {
            id: 'lab-math-3-2',
            slug: 'reading-odds-and-risk-plainly',
            number: '3.2',
            title: 'Reading Odds & Risk Plainly',
            question: 'Turn scary headlines like "doubles your risk" into plain out-of-1,000 counts you can actually act on.',
            pocketRule: 'Always convert relative risk into plain counts (e.g. "from 1 in 1,000 to 2 in 1,000") before reacting.',
            learningObjectives: [
              'Translate relative risk headlines into absolute numbers.',
              'Understand why rare events create lots of false alarms on screening tests.',
              'Evaluate medical, safety, and news statistics calmly.',
            ],
          },
          {
            id: 'lab-math-3-3',
            slug: 'expected-value-weighing-good-bets',
            number: '3.3',
            title: 'Expected Value: Weighing Good Bets',
            question: 'How to weigh warranties, insurance, and everyday choices when you cannot know the outcome in advance.',
            pocketRule: 'Weigh both how likely an outcome is and how big the upside or downside would be.',
            learningObjectives: [
              'Compute simple expected value for everyday choices and warranties.',
              'Understand why insuring against catastrophic loss makes sense even when small warranties do not.',
              'Separate a good decision from a lucky or unlucky outcome.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'biology',
    title: 'Biology',
    tagline: 'How living systems — and your own body — actually work',
    description:
      'Understand the living machinery inside you and around you: cells, metabolism, sleep, immunity, DNA, and evolution explained in clear, grounded terms.',
    whyItMatters:
      'Your health, energy, longevity, and environment are biological systems. Knowing how they actually work cuts through endless health myths.',
    units: [
      {
        id: 'biology-u1-body',
        number: 1,
        title: 'Cells, Fuel & Recovery',
        summary: 'How your body turns food, oxygen, and rest into living energy.',
        lessons: [
          {
            id: 'lab-biology-1-1',
            slug: 'cells-the-tiny-factories-inside-you',
            number: '1.1',
            title: 'Cells: The Tiny Factories Inside You',
            question: 'How trillions of microscopic rooms read instructions, build proteins, and keep you alive every second.',
            pocketRule: 'Every organ in your body is a coordinated community of specialized cells running on the same core machinery.',
            learningObjectives: [
              'See what a cell actually does: boundaries, energy, instructions, and repair.',
              'Understand how cells with the same DNA become muscle, skin, or brain tissue.',
              'Connect cellular maintenance to everyday aging and healing.',
            ],
          },
          {
            id: 'lab-biology-1-2',
            slug: 'food-fuel-and-metabolism',
            number: '1.2',
            title: 'Food, Fuel & Metabolism',
            question: 'What actually happens between eating a meal and powering your muscles and brain.',
            pocketRule: 'Metabolism is your body’s supply chain: breaking food into usable cellular energy and building blocks.',
            learningObjectives: [
              'Track how carbohydrates, fats, and proteins are used differently by the body.',
              'Understand blood sugar, insulin, and energy storage in plain terms.',
              'Separate real metabolic facts from fad diet claims.',
            ],
          },
          {
            id: 'lab-biology-1-3',
            slug: 'sleep-recovery-and-your-body-clock',
            number: '1.3',
            title: 'Sleep, Recovery & Your Body Clock',
            question: 'Why light, timing, and deep sleep control memory, mood, and physical repair.',
            pocketRule: 'Sleep is active maintenance: your brain consolidates memories and clears waste while your body repairs tissue.',
            learningObjectives: [
              'Understand how your internal circadian clock syncs to morning and evening light.',
              'See what different sleep stages actually do for learning and recovery.',
              'Make practical, evidence-backed choices around sleep and caffeine.',
            ],
          },
        ],
      },
      {
        id: 'biology-u2-defense',
        number: 2,
        title: 'Defense, Signals & Health',
        summary: 'How your body communicates internally and defends itself against threats.',
        lessons: [
          {
            id: 'lab-biology-2-1',
            slug: 'how-your-immune-system-recognizes-threats',
            number: '2.1',
            title: 'How Your Immune System Recognizes Threats',
            question: 'How your body tells friend from invader, remembers past infections, and sometimes overreacts.',
            pocketRule: 'Fast front-line defenses buy time while adaptive immune cells learn to recognize and remember specific invaders.',
            learningObjectives: [
              'Distinguish fast innate defenses from targeted adaptive immunity.',
              'Understand how immune memory works after infection or vaccination.',
              'See why allergies and autoimmune flares happen when targeting misfires.',
            ],
          },
          {
            id: 'lab-biology-2-2',
            slug: 'nerves-hormones-and-fast-vs-slow-signals',
            number: '2.2',
            title: 'Nerves, Hormones & Fast vs. Slow Signals',
            question: 'Why a reflex happens in milliseconds while stress and growth signals reshape your body over hours and weeks.',
            pocketRule: 'Nerves are fast point-to-point cables; hormones are broadcast messages that tune whole organs over time.',
            learningObjectives: [
              'Compare electrical nerve signals with chemical hormone broadcasts.',
              'Understand the acute stress response vs. chronic stress.',
              'See how feedback loops keep body temperature, heart rate, and mood in balance.',
            ],
          },
          {
            id: 'lab-biology-2-3',
            slug: 'the-microbiome-life-living-with-you',
            number: '2.3',
            title: 'The Microbiome: Life Living With You',
            question: 'How trillions of microbes in your gut help digest food, train immunity, and affect daily health.',
            pocketRule: 'You are an ecosystem: beneficial microbes crowd out pathogens, break down fiber, and signal your immune system.',
            learningObjectives: [
              'Understand what gut microbes actually do and what they feed on.',
              'See why broad antibiotics disrupt both harmful and helpful bacteria.',
              'Distinguish solid microbiome science from overhyped supplement claims.',
            ],
          },
        ],
      },
      {
        id: 'biology-u3-evolution',
        number: 3,
        title: 'DNA, Evolution & Living Systems',
        summary: 'How life stores instructions, adapts over generations, and interconnects.',
        lessons: [
          {
            id: 'lab-biology-3-1',
            slug: 'dna-recipes-not-destiny',
            number: '3.1',
            title: 'DNA: Recipes, Not Destiny',
            question: 'What genes actually encode, and how environment turns the same genetic recipe in different directions.',
            pocketRule: 'DNA is a library of protein recipes; which recipes get cooked — and how often — responds to environment and lifestyle.',
            learningObjectives: [
              'Understand genes as instructions for building proteins, not simple switches for traits.',
              'See how gene expression lets identical DNA behave differently across conditions.',
              'Interpret genetic risk tests sensibly without fatalism.',
            ],
          },
          {
            id: 'lab-biology-3-2',
            slug: 'evolution-and-natural-selection-in-action',
            number: '3.2',
            title: 'Evolution & Natural Selection in Action',
            question: 'How tiny random variations plus survival pressure build complex traits — and drive antibiotic resistance today.',
            pocketRule: 'Variation + selection + time produces adaptation — no plan required.',
            learningObjectives: [
              'Trace natural selection step by step without teleological myths.',
              'See why bacteria evolve resistance quickly when antibiotics are misused.',
              'Understand why human bodies carry evolutionary tradeoffs.',
            ],
          },
          {
            id: 'lab-biology-3-3',
            slug: 'ecosystems-and-why-everything-connects',
            number: '3.3',
            title: 'Ecosystems & Why Everything Connects',
            question: 'How energy flows through food webs and why removing one species can flip an entire environment.',
            pocketRule: 'Ecosystems are tightly linked networks — changing one link cascades up and down the food web.',
            learningObjectives: [
              'Trace energy flow from sunlight through plants, herbivores, and predators.',
              'Understand keystone species and trophic cascades with concrete examples.',
              'See how biodiversity creates resilience against shocks.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'ai',
    title: 'AI',
    tagline: 'How modern AI works and how to actually use it well',
    description:
      'Demystify modern AI without hype or jargon. Learn what language models are really doing under the hood, where they hallucinate, and how to work with them skillfully.',
    whyItMatters:
      'AI is reshaping work, research, and daily tools right now. Understanding how it works puts you in control instead of guessing.',
    units: [
      {
        id: 'ai-u1-how-it-works',
        number: 1,
        title: 'How Modern AI Actually Works',
        summary: 'Look under the hood so AI stops feeling like either magic or a mystery box.',
        lessons: [
          {
            id: 'lab-ai-1-1',
            slug: 'predicting-the-next-piece-of-text',
            number: '1.1',
            title: 'Predicting the Next Piece of Text',
            question: 'How language models turn words into patterns and predict what comes next — without thinking like a human.',
            pocketRule: 'A language model predicts the most likely next token given your prompt — fluency is not the same as understanding.',
            learningObjectives: [
              'See how text is broken into tokens and predicted step by step.',
              'Understand what temperature / randomness changes in an AI reply.',
              'Recognize why sounding confident is built into the mechanism.',
            ],
          },
          {
            id: 'lab-ai-1-2',
            slug: 'training-data-and-why-examples-matter',
            number: '1.2',
            title: 'Training, Data & Why Examples Matter',
            question: 'Where AI gets its abilities, why it reflects its training data, and what fine-tuning actually changes.',
            pocketRule: 'Models learn statistical patterns from massive examples — strong on common patterns, brittle on rare or brand-new facts.',
            learningObjectives: [
              'Separate pre-training, instruction tuning, and the context you give at runtime.',
              'Understand why models have knowledge cutoffs and blind spots.',
              'See why showing 2 good examples beats writing a paragraph of vague rules.',
            ],
          },
          {
            id: 'lab-ai-1-3',
            slug: 'why-ai-makes-things-up',
            number: '1.3',
            title: 'Why AI Makes Things Up (Hallucinations)',
            question: 'Why a model can sound 100% confident while inventing facts, citations, or numbers — and how to catch it.',
            pocketRule: 'Without grounded sources in front of it, AI fills gaps with plausible-sounding guesses.',
            learningObjectives: [
              'Understand why hallucinations happen naturally in next-token prediction.',
              'Know which tasks carry high hallucination risk (dates, citations, niche rules).',
              'Ground AI with your own documents and web search before trusting specifics.',
            ],
          },
        ],
      },
      {
        id: 'ai-u2-using-it',
        number: 2,
        title: 'Using AI Well Every Day',
        summary: 'Practical habits that turn AI from a novelty into a reliable daily tool.',
        lessons: [
          {
            id: 'lab-ai-2-1',
            slug: 'giving-clear-context-beats-clever-tricks',
            number: '2.1',
            title: 'Giving Clear Context Beats Clever Tricks',
            question: 'Why sharing your goal, source material, and examples works far better than secret "prompt hacks."',
            pocketRule: 'Clear goal + relevant context + concrete constraints beats every viral prompt trick.',
            learningObjectives: [
              'Structure a high-signal request in four plain parts: goal, context, format, constraints.',
              'Know what background details to paste in so the model stops guessing.',
              'Turn vague asks into sharp, reusable workflows.',
            ],
          },
          {
            id: 'lab-ai-2-2',
            slug: 'checking-iterating-and-staying-in-the-drivers-seat',
            number: '2.2',
            title: 'Checking, Iterating & Staying in the Driver’s Seat',
            question: 'A practical workflow for verifying AI outputs, catching subtle mistakes, and steering drafts to high quality.',
            pocketRule: 'Treat the first reply as a fast rough draft — verify key facts and steer in short loops.',
            learningObjectives: [
              'Run fast verification checks on numbers, dates, and logic.',
              'Give targeted critique that improves the next draft instead of starting over.',
              'Keep your own voice and judgment in anything that carries your name.',
            ],
          },
          {
            id: 'lab-ai-2-3',
            slug: 'tools-search-and-agents-that-take-action',
            number: '2.3',
            title: 'Tools, Search & Agents That Take Action',
            question: 'What changes when AI can browse the web, run code, and call apps instead of just chatting.',
            pocketRule: 'Tools let AI check real facts and take real actions — which raises both its usefulness and the need for clear guardrails.',
            learningObjectives: [
              'Understand how tool-calling lets a model search, calculate, and edit files accurately.',
              'Know when to let an agent act autonomously vs. ask for approval first.',
              'Design safe, verifiable multi-step tasks.',
            ],
          },
        ],
      },
      {
        id: 'ai-u3-future',
        number: 3,
        title: 'Thinking Clearly in an AI World',
        summary: 'Protect your privacy, sharpen your judgment, and learn faster without outsourcing your brain.',
        lessons: [
          {
            id: 'lab-ai-3-1',
            slug: 'where-ai-shines-vs-where-humans-win',
            number: '3.1',
            title: 'Where AI Shines vs. Where Humans Win',
            question: 'How to split work between fast pattern machines and human judgment, taste, and accountability.',
            pocketRule: 'Delegate synthesis, drafting, and exploration; keep problem framing, taste, and final responsibility human.',
            learningObjectives: [
              'Identify tasks where AI gives a 10× speedup vs. tasks where it adds hidden drag.',
              'Use AI to broaden options before making a human decision.',
              'Build durable skills that get more valuable alongside AI.',
            ],
          },
          {
            id: 'lab-ai-3-2',
            slug: 'privacy-trust-and-spotting-synthetic-media',
            number: '3.2',
            title: 'Privacy, Trust & Spotting Synthetic Media',
            question: 'What not to paste into chatbots, and how to verify images, audio, and claims in a noisy world.',
            pocketRule: 'Never share secrets you would not put on a postcard, and verify surprising media at the original source.',
            learningObjectives: [
              'Keep personal credentials, medical records, and private company data safe.',
              'Apply source-checking habits to suspicious videos, voice clips, and articles.',
              'Recognize common AI-assisted scams and impersonation tactics.',
            ],
          },
          {
            id: 'lab-ai-3-3',
            slug: 'learning-faster-with-ai',
            number: '3.3',
            title: 'Learning Faster With AI (Without Outsourcing Your Brain)',
            question: 'How to use AI as a patient tutor and sparring partner instead of a crutch that keeps you from actually learning.',
            pocketRule: 'Ask AI to quiz you, test your explanations, and give hints — not just hand you finished answers.',
            learningObjectives: [
              'Turn any AI chat into an active Socratic tutor that checks your understanding.',
              'Spot the "illusion of competence" that happens when you only read polished answers.',
              'Pair AI explanations with real practice and self-testing.',
            ],
          },
        ],
      },
    ],
  },
];

export const COURSES: CourseMeta[] = COURSE_SEEDS.map((c) => ({
  id: c.id,
  domainId: c.id,
  title: c.title,
  tagline: c.tagline,
  description: c.description,
  whyItMatters: c.whyItMatters,
  units: c.units.map((u) => ({
    id: u.id,
    number: u.number,
    title: u.title,
    summary: u.summary,
    lessonIds: u.lessons.map((l) => l.id),
  })),
}));

export const LABS: Lesson[] = COURSE_SEEDS.flatMap((course) =>
  course.units.flatMap((unit) =>
    unit.lessons.map((seed): Lesson => {
      const status = seed.status ?? 'placeholder';
      return {
        id: seed.id,
        slug: seed.slug,
        labId: seed.labId ?? seed.slug,
        domainId: course.id,
        status,
        courseId: course.id,
        courseTitle: course.title,
        unitId: unit.id,
        unitNumber: unit.number,
        unitTitle: `Unit ${unit.number}: ${unit.title}`,
        number: seed.number,
        title: seed.title,
        question: seed.question,
        pocketRule: seed.pocketRule,
        learningObjectives: seed.learningObjectives,
        estimatedMinutes: seed.estimatedMinutes ?? 8,
        checkpoints: seed.checkpoints ?? [
          { id: `${seed.id}-check-1`, kind: 'check', label: 'Concept check 1 (coming soon)' },
          { id: `${seed.id}-check-2`, kind: 'check', label: 'Concept check 2 (coming soon)' },
        ],
      };
    })
  )
);

export function getDomainById(id: CourseId): DomainMeta {
  return DOMAINS.find((d) => d.id === id) ?? DOMAINS[0];
}

export function getCourseById(id: CourseId): CourseMeta {
  return COURSES.find((c) => c.id === id) ?? COURSES[0];
}

export function getUnitById(course: CourseMeta, unitId: string): UnitMeta | undefined {
  return course.units.find((u) => u.id === unitId);
}

export interface LessonContext {
  domain: DomainMeta;
  lesson: Lesson;
  course: CourseMeta;
  unit: UnitMeta;
  nextLesson?: Lesson;
}

export function getAllAvailableLessons(): LessonContext[] {
  return LABS.map((l, idx) => {
    const course = getCourseById(l.courseId);
    const unit = getUnitById(course, l.unitId) ?? course.units[0];
    const candidateNext = idx < LABS.length - 1 ? LABS[idx + 1] : undefined;
    const sameCourseNext = candidateNext && candidateNext.courseId === l.courseId ? candidateNext : undefined;
    return {
      domain: getDomainById(l.domainId),
      lesson: l,
      course,
      unit,
      nextLesson: sameCourseNext,
    };
  });
}

export function getLiveLessons(): LessonContext[] {
  return getAllAvailableLessons().filter((ctx) => ctx.lesson.status === 'live');
}

export function getLessonsForCourse(courseId: CourseId): LessonContext[] {
  return getAllAvailableLessons().filter((ctx) => ctx.lesson.courseId === courseId);
}

export function getLessonContextBySlug(slug: string): LessonContext | undefined {
  return getAllAvailableLessons().find((ctx) => ctx.lesson.slug === slug);
}
