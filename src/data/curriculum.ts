import type { DomainId, DomainMeta, Lesson, PillarId } from '../types/curriculum';

export const DOMAINS: DomainMeta[] = [
  {
    id: 'decisions',
    title: 'Decisions & Evidence',
    shortTitle: 'Decisions',
    mobileTitle: 'Decisions',
    tagline: 'Base rates, noisy signals, and why high test accuracy does not mean high probability.',
    accentVar: '--accent-decisions',
    accentSoftVar: '--accent-decisions-soft',
  },
  {
    id: 'systems',
    title: 'Systems & Bottlenecks',
    shortTitle: 'Systems',
    mobileTitle: 'Systems',
    tagline: 'Queues, slack, and why real-world infrastructure breaks before it looks full.',
    accentVar: '--accent-systems',
    accentSoftVar: '--accent-systems-soft',
  },
  {
    id: 'money',
    title: 'Money & Scale',
    shortTitle: 'Money & Scale',
    mobileTitle: 'Money',
    tagline: 'Doubling clocks, inflation, and how small annual drags consume exponential growth.',
    accentVar: '--accent-money',
    accentSoftVar: '--accent-money-soft',
  },
  {
    id: 'ai',
    title: 'AI & Computing',
    shortTitle: 'AI & Computing',
    mobileTitle: 'AI',
    tagline: 'How language models score candidates, attend to context, and hallucinate under uncertainty.',
    accentVar: '--accent-ai',
    accentSoftVar: '--accent-ai-soft',
  },
];

export const LABS: Lesson[] = [
  {
    id: 'lab-false-positive-trap',
    slug: 'the-false-positive-trap',
    labId: 'false-positive-trap',
    domainId: 'decisions',
    number: '01',
    title: 'The False-Positive Trap',
    question:
      'You test positive on a “90% accurate” screen for a 1-in-100 condition. What are the real odds you actually have it?',
    subtitle:
      'Why rarity overwhelms single-test accuracy across 1,000 citizens—and how a second independent confirmation screen restores clinical precision.',
    pocketRule:
      'Accuracy is not probability: whenever a condition is rare, false alarms from the huge healthy crowd easily outnumber real cases—always ask “out of how many healthy people?” or confirm twice.',
    glyphId: 'false-positive-grid',
    estimatedMinutes: 6,
    checkpoints: [
      { id: 'fp-predict', kind: 'predict', label: 'Estimate calibrated on 1,000-person scan' },
      { id: 'fp-mission', kind: 'mission', label: 'Two-step clinic protocol stabilized (≥80% precision)' },
    ],
    steps: [
      {
        id: 'fp-stage-1',
        heading: 'A “90% Accurate” Positive Result',
        prose: 'Estimate the true positive odds before scanning 1,000 people.',
      },
      {
        id: 'fp-stage-2',
        heading: 'A Small Slice of a Huge Crowd Wins',
        prose: 'Why 10% of 990 healthy neighbors dwarfs 90% of 10 real cases.',
      },
      {
        id: 'fp-stage-3',
        heading: 'Two Modest Screens Beat One Miracle Test',
        prose: 'Re-test only the flagged pool to concentrate the base rate.',
      },
    ],
  },
  {
    id: 'lab-queue-jam',
    slug: 'why-systems-jam-at-90-percent',
    labId: 'queue-jam',
    domainId: 'systems',
    number: '02',
    title: 'Why Systems Jam at 90% Capacity',
    question:
      'If a highway, ER, team, or cloud server is 92% busy, it still has 8% spare room—so why do wait times suddenly explode 11×?',
    subtitle:
      'How unbankable idle gaps and bursty arrivals divide every backlog by vanishing slack—and how headroom plus pacing stabilize rush-hour load.',
    pocketRule:
      'Idle minutes cannot be banked for later: whenever arrivals come in random bursts, pushing utilization past ~80–85% divides every clump by near-zero slack.',
    glyphId: 'queue-hockey-stick',
    estimatedMinutes: 7,
    checkpoints: [
      { id: 'qj-predict', kind: 'predict', label: 'Estimate calibrated against 92% utilization spike' },
      { id: 'qj-mission', kind: 'mission', label: 'Rush-hour surge stabilized under ≤2.0m wait & ≤$118/hr' },
    ],
    steps: [
      {
        id: 'qj-stage-1',
        heading: 'The “100% Efficiency” Trap',
        prose: 'Compare wait times at 50% utilization versus 92% utilization.',
      },
      {
        id: 'qj-stage-2',
        heading: 'Idle Minutes Cannot Be Saved in a Jar',
        prose: 'Contrast a zero-jitter conveyor belt against clumpy real-world arrivals.',
      },
      {
        id: 'qj-stage-3',
        heading: 'Taming a Rush-Hour Surge Under Budget',
        prose: 'Pair modest capacity headroom with arrival pacing.',
      },
    ],
  },
  {
    id: 'lab-compounding-cliff',
    slug: 'the-compounding-cliff',
    labId: 'compounding-cliff',
    number: '03',
    domainId: 'money',
    title: 'The Compounding Cliff & Silent Drag',
    question:
      'Why does 8.5% growth look flat for a decade before going vertical—and how does a “tiny 1.8% annual fee” quietly eat 44% of your fortune?',
    subtitle:
      'Seeing exponential trajectories through doubling clocks, compounded fee wedges, and real inflation-adjusted purchasing power.',
    pocketRule:
      'Half of all exponential wealth arrives in the final doubling—so starting one doubling earlier and eliminating a 1.5% annual drag beats saving twice as hard later.',
    glyphId: 'compounding-wedge',
    estimatedMinutes: 7,
    checkpoints: [
      { id: 'cc-predict', kind: 'predict', label: 'Estimate calibrated on 35-year compounded fee drag' },
      { id: 'cc-mission', kind: 'mission', label: 'Reached ≥$500k real buying power within ≤$550/mo cap' },
    ],
    steps: [
      {
        id: 'cc-stage-1',
        heading: '“It’s Only a 1.8% Annual Fee”',
        prose: 'Measure what a small annual drag extracts over 35 compounding years.',
      },
      {
        id: 'cc-stage-2',
        heading: 'Half the Magic Arrives in the Final Doubling',
        prose: 'Why losing a single doubling at the end erases half of the outcome.',
      },
      {
        id: 'cc-stage-3',
        heading: 'Real Buying Power After Inflation',
        prose: 'Reach $500k in today’s dollars within a constrained monthly budget.',
      },
    ],
  },
  {
    id: 'lab-llm-next-word',
    slug: 'how-ai-picks-the-next-word',
    labId: 'llm-next-word',
    domainId: 'ai',
    number: '04',
    title: 'How AI Actually Picks the Next Word',
    question:
      'AI models don’t look up facts in a database—so how do word scores become fluent answers, and why do models hallucinate so confidently?',
    subtitle:
      'Softmax score amplification, context attention routing, sampling temperature, and why source grounding is required for factual reliability.',
    pocketRule:
      'Language models must deal 100% of probability onto next words even when guessing—never rely on memory for specific facts; put source text in the context window and cool the temperature.',
    glyphId: 'ai-softmax-arcs',
    estimatedMinutes: 7,
    checkpoints: [
      { id: 'ai-predict', kind: 'predict', label: 'Estimate calibrated on Softmax score amplification' },
      { id: 'ai-mission', kind: 'mission', label: 'Grounded assistant to ≥92% verified accuracy & ≤3% tail risk' },
    ],
    steps: [
      {
        id: 'ai-stage-1',
        heading: 'How Word Scores Become Choices',
        prose: 'Why a 2× raw logit lead becomes an 81% Softmax landslide.',
      },
      {
        id: 'ai-stage-2',
        heading: 'Why Models Sound Confident While Inventing Fiction',
        prose: 'Context attention arcs, temperature scaling, and ungrounded guesswork.',
      },
      {
        id: 'ai-stage-3',
        heading: 'Grounding a Hallucinating Assistant',
        prose: 'Combine retrieved statutory text in context with low sampling temperature.',
      },
    ],
  },
];

export function getDomainById(id: DomainId): DomainMeta {
  return DOMAINS.find((d) => d.id === id) ?? DOMAINS[0];
}

export interface LessonContext {
  domain: DomainMeta;
  lesson: Lesson;
  lessonIndex: number;
  previousLesson?: Lesson;
  nextLesson?: Lesson;
}

export function getAllAvailableLessons(): LessonContext[] {
  return LABS.map((lesson, idx) => ({
    domain: getDomainById(lesson.domainId),
    lesson,
    lessonIndex: idx,
    previousLesson: idx > 0 ? LABS[idx - 1] : undefined,
    nextLesson: idx < LABS.length - 1 ? LABS[idx + 1] : undefined,
  }));
}

export function getLessonsForFilter(filter: PillarId): LessonContext[] {
  const all = getAllAvailableLessons();
  if (filter === 'all') return all;
  return all.filter((ctx) => ctx.lesson.domainId === filter);
}

export function getLessonContextBySlug(slug: string): LessonContext | undefined {
  return getAllAvailableLessons().find((ctx) => ctx.lesson.slug === slug);
}
