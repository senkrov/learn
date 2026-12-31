import type { CourseMeta, DomainId, DomainMeta, Lesson, PillarId, UnitMeta } from '../types/curriculum';

export const DOMAINS: DomainMeta[] = [
  {
    id: 'physics',
    title: 'Physics',
    tagline: 'Build physical intuition from first principles — through live simulations, graphs, and derivation.',
    accentVar: '--accent-physics',
    accentSoftVar: '--accent-physics-soft',
  },
  {
    id: 'health',
    title: 'Health',
    tagline: 'Make sense of test results and scary headlines.',
    accentVar: '--accent-health',
    accentSoftVar: '--accent-health-soft',
  },
  {
    id: 'money',
    title: 'Money',
    tagline: 'See how small money habits add up over the years.',
    accentVar: '--accent-money',
    accentSoftVar: '--accent-money-soft',
  },
  {
    id: 'time',
    title: 'Time',
    tagline: 'Judge waits, lines, and packed schedules.',
    accentVar: '--accent-time',
    accentSoftVar: '--accent-time-soft',
  },
  {
    id: 'ai',
    title: 'AI',
    tagline: 'Know when to trust a chatbot and when to check.',
    accentVar: '--accent-ai',
    accentSoftVar: '--accent-ai-soft',
  },
];

export const COURSES: CourseMeta[] = [
  {
    id: 'physics-first-principles',
    domainId: 'physics',
    title: 'Physics from First Principles',
    subtitle: 'Foundational mechanics, built from scratch',
    description:
      'Learn how the physical world works without memorizing mystery formulas. Every concept starts from a basic question, comes alive in an interactive lab, and is derived step by step.',
    audience: 'For curious adults and sharp young learners',
    units: [
      {
        id: 'motion-and-change',
        number: 1,
        title: 'Motion & Change',
        summary: 'Before forces or energy, physics asks one question: where is something, and how is that changing?',
        lessonIds: ['lab-motion-first-principles'],
        upcoming: [
          {
            number: '1.2',
            title: 'Free Fall & Gravity',
            summary: 'Why heavy and light objects fall together when air gets out of the way.',
          },
          {
            number: '1.3',
            title: 'Motion in Two Dimensions',
            summary: 'Splitting horizontal drift from vertical fall to predict any arc.',
          },
        ],
      },
      {
        id: 'forces-and-newton',
        number: 2,
        title: 'Forces & Newton’s Laws',
        summary: 'Why objects keep moving on their own, and what it actually takes to change their velocity.',
        lessonIds: [],
        upcoming: [
          {
            number: '2.1',
            title: 'Inertia & Reference Frames',
            summary: 'Why rest and constant velocity are physically indistinguishable.',
          },
          {
            number: '2.2',
            title: 'Force, Mass, and Acceleration (F = ma)',
            summary: 'Connecting pushes and pulls to the rate of change of motion.',
          },
        ],
      },
    ],
  },
];

/**
 * Legacy micro-lesson helper (archived two-minute everyday decision lessons).
 */
function legacyLesson(
  number: number,
  labId: string,
  domainId: DomainId,
  prefix: string,
  slug: string,
  title: string,
  question: string,
  pocketRule: string
): Lesson {
  return {
    id: `lab-${labId}`,
    slug,
    labId,
    domainId,
    format: 'legacy',
    number: String(number).padStart(2, '0'),
    title,
    question,
    pocketRule,
    estimatedMinutes: 2,
    checkpoints: [
      { id: `${prefix}-guess`, kind: 'predict', label: 'Guessed before seeing the answer' },
      { id: `${prefix}-try`, kind: 'mission', label: 'Tried it with your own numbers' },
    ],
  };
}

export const LABS: Lesson[] = [
  // Featured Course: Physics from First Principles — Unit 1: Motion & Change
  {
    id: 'lab-motion-first-principles',
    slug: 'position-velocity-and-acceleration',
    labId: 'motion-first-principles',
    domainId: 'physics',
    format: 'course',
    courseId: 'physics-first-principles',
    courseTitle: 'Physics from First Principles',
    unitId: 'motion-and-change',
    unitTitle: 'Unit 1: Motion & Change',
    number: '1.1',
    title: 'Position, Velocity, and Acceleration',
    question:
      'Build the language of motion from scratch: how position, velocity, and acceleration connect through rates of change, slopes, and area.',
    pocketRule:
      'Velocity is the rate of change of position (slope of x-t); acceleration is the rate of change of velocity (slope of v-t). Same signs speed up; opposite signs slow down.',
    learningObjectives: [
      'Distinguish position, velocity, and acceleration — including their signs and units.',
      'Read velocity as the slope of a position-time graph and displacement as the area under a velocity-time graph.',
      'Explain why an object can have zero velocity while still accelerating, and why negative acceleration does not always mean slowing down.',
      'Derive and apply x(t) = v₀t + ½at² from geometry rather than memorizing it.',
    ],
    estimatedMinutes: 10,
    checkpoints: [
      { id: 'mfp-check-peak', kind: 'check', label: 'Check: velocity vs. acceleration at the turning point' },
      { id: 'mfp-check-signs', kind: 'check', label: 'Check: signs of velocity and acceleration' },
      { id: 'mfp-check-calc', kind: 'check', label: 'Practice: distance under constant acceleration' },
    ],
  },

  // Archived legacy micro-lessons (Health, Money, Time, AI)
  legacyLesson(1, 'positive-test', 'health', 'pt', 'a-positive-test-isnt-a-diagnosis',
    'A positive test isn’t a diagnosis',
    'You feel fine, yet a 90% accurate test came back positive. How likely is it real?',
    'When an illness is rare, most positive tests are false alarms. Ask how common it is, and test a second way.'),
  legacyLesson(2, 'retest', 'health', 'rt', 'why-doctors-test-twice',
    'Why doctors test twice',
    'Your home rapid test is positive. Should you repeat the same strip or get a lab test?',
    'Follow a surprise positive with a different kind of test, not the exact same one twice.'),
  legacyLesson(3, 'relative-risk', 'health', 'rr', 'doubles-your-risk-from-what',
    '“Doubles your risk” — from what?',
    'A headline says daily coffee doubles your risk. Should you quit?',
    'When a headline says “doubles your risk,” ask “from one in how many?” Doubling a tiny risk stays tiny.'),

  legacyLesson(4, 'fees', 'money', 'fe', 'small-fees-big-losses',
    'Small fees, big losses',
    'An advisor charges a 1% yearly fee on your retirement fund. What does it take over 30 years?',
    'A 1% yearly fee eats about a quarter of a 30-year retirement balance. Pick low-fee index funds.'),
  legacyLesson(5, 'doubling', 'money', 'db', 'how-fast-money-doubles',
    'How fast money doubles',
    'At 7% a year, how long until your savings (or debt) doubles?',
    'Divide 72 by the yearly rate to see how many years money or debt takes to double.'),
  legacyLesson(6, 'start-early', 'money', 'se', 'why-starting-early-wins',
    'Why starting early wins',
    'Save $400 a month in your twenties, or for three times as long starting at 35. Who retires ahead?',
    'Dollars saved early get the most doublings. Starting a few years sooner beats decades of catching up.'),

  legacyLesson(7, 'busy-waits', 'time', 'bw', 'why-almost-full-means-long-waits',
    'Why “almost full” means long waits',
    'A walk-in clinic is booked 90% of each hour. Why is the lobby wait 90 minutes?',
    'Past 80% full, small rushes have no gap to clear and waits shoot up. Leave breathing room.'),
  legacyLesson(8, 'line-wait', 'time', 'lw', 'count-the-line-know-your-wait',
    'Count the line, know your wait',
    'Six people are ahead of you on your lunch break. Do you have time to stay?',
    'Your wait is about: people ahead × minutes per person ÷ open counters.'),
  legacyLesson(9, 'other-line', 'time', 'ol', 'why-the-other-line-moves-faster',
    'Why the other line always moves faster',
    'You pick one of three grocery lines and the next one speeds ahead. Are you cursed?',
    'With several lines or lanes, yours finishes first only once in that many tries. Stay put.'),

  legacyLesson(10, 'creativity-dial', 'ai', 'cd', 'the-ai-creativity-dial',
    'Why AI gives different answers each time',
    'Ask a chatbot what to cook tonight five times and you get new picks. Why?',
    'AI rolls weighted dice for each next word. Lower temperature repeats the top pick; higher explores.'),
  legacyLesson(11, 'long-answers', 'ai', 'la', 'why-long-ai-answers-go-wrong',
    'Why long AI answers go wrong',
    'You ask AI for a 30-detail weekend trip plan. At 98% per detail, how often is it spotless?',
    'Small error rates stack up in long AI replies. Keep asks short and verify dates, prices, and numbers.'),
  legacyLesson(12, 'made-up', 'ai', 'mu', 'why-ai-makes-things-up',
    'Why AI makes things up',
    'You ask a chatbot a store’s return policy without your receipt. Why does it sound so sure?',
    'Without the document in front of it, AI guesses a typical-sounding answer. Paste the source in first.'),
];

export function getDomainById(id: DomainId): DomainMeta {
  return DOMAINS.find((d) => d.id === id) ?? DOMAINS[0];
}

export function getCourseById(id: string): CourseMeta | undefined {
  return COURSES.find((c) => c.id === id);
}

export function getUnitById(course: CourseMeta, unitId: string): UnitMeta | undefined {
  return course.units.find((u) => u.id === unitId);
}

export interface LessonContext {
  domain: DomainMeta;
  lesson: Lesson;
  course?: CourseMeta;
  unit?: UnitMeta;
  nextLesson?: Lesson;
}

export function getAllAvailableLessons(): LessonContext[] {
  return LABS.map((l, idx) => {
    const course = l.courseId ? getCourseById(l.courseId) : undefined;
    const unit = course && l.unitId ? getUnitById(course, l.unitId) : undefined;
    const candidateNext = idx < LABS.length - 1 ? LABS[idx + 1] : undefined;
    const sameTrackNext =
      candidateNext && (candidateNext.format ?? 'legacy') === (l.format ?? 'legacy') && candidateNext.courseId === l.courseId
        ? candidateNext
        : undefined;
    return {
      domain: getDomainById(l.domainId),
      lesson: l,
      course,
      unit,
      nextLesson: sameTrackNext,
    };
  });
}

export function getCourseLessons(): LessonContext[] {
  return getAllAvailableLessons().filter((ctx) => ctx.lesson.format === 'course');
}

export function getLegacyLessons(): LessonContext[] {
  return getAllAvailableLessons().filter((ctx) => ctx.lesson.format !== 'course');
}

export function getLessonsForFilter(filter: PillarId): LessonContext[] {
  const all = getAllAvailableLessons();
  if (filter === 'all') return all;
  return all.filter((ctx) => ctx.lesson.domainId === filter);
}

export function getLessonContextBySlug(slug: string): LessonContext | undefined {
  return getAllAvailableLessons().find((ctx) => ctx.lesson.slug === slug);
}
