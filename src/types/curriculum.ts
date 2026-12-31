export type PillarId = 'all' | 'physics' | 'health' | 'money' | 'time' | 'ai';
export type DomainId = Exclude<PillarId, 'all'>;
export type ThemePreference = 'light' | 'dark' | 'system';

/** Folder name under `src/lessons/` holding `model.ts`, `figures.tsx`, and `lesson.mdx`. */
export type LabId = string;

export type LessonFormat = 'course' | 'legacy';

export interface DomainMeta {
  id: DomainId;
  title: string;
  tagline: string;
  accentVar: string;
  accentSoftVar: string;
}

export interface UpcomingLessonMeta {
  number: string;
  title: string;
  summary: string;
}

export interface UnitMeta {
  id: string;
  number: number;
  title: string;
  summary: string;
  lessonIds: string[];
  upcoming?: UpcomingLessonMeta[];
}

export interface CourseMeta {
  id: string;
  domainId: DomainId;
  title: string;
  subtitle: string;
  description: string;
  audience: string;
  units: UnitMeta[];
}

export interface LabCheckpointMeta {
  id: string;
  kind: 'predict' | 'mission' | 'check';
  label: string;
}

export interface Lesson {
  id: string;
  slug: string;
  labId: LabId;
  domainId: DomainId;
  /** Course lessons follow the structured Course > Unit > Lesson standard; legacy lessons are the archived two-minute experiments. */
  format?: LessonFormat;
  courseId?: string;
  unitId?: string;
  unitTitle?: string;
  courseTitle?: string;
  number: string;
  title: string;
  /** The guiding question or lesson summary shown on the home page. */
  question: string;
  /** The key takeaway (also printed on the summary sheet). */
  pocketRule: string;
  /** Concrete learning objectives for structured course lessons. */
  learningObjectives?: string[];
  estimatedMinutes: number;
  checkpoints: LabCheckpointMeta[];
}

export interface CompletedLessonRecord {
  completedAt: string;
  checkpointsPassed: number;
  checkpointsTotal: number;
}

export interface CheckpointAnswerRecord {
  passed: boolean;
  attempts: number;
}

/** One committed blind estimate, kept so calibration can be tracked over time. */
export interface CalibrationRecord {
  estimate: number;
  actual: number;
  at: string;
}

/** Leitner-box spaced-retrieval card, keyed `${labId}:${promptId}`. */
export interface ReviewCardRecord {
  box: number;
  due: string;
  seen: number;
  correct: number;
  lastAnsweredAt?: string;
}

export interface LearnerProfileProgress {
  id: string;
  name: string;
  createdAt: string;
  completedLessons: Record<string, CompletedLessonRecord>;
  checkpointAnswers: Record<string, CheckpointAnswerRecord>;
  lastVisitedLessonId?: string;
  calibration?: Record<string, CalibrationRecord>;
  review?: Record<string, ReviewCardRecord>;
}

export interface UserProgressStoreV2 {
  version: 2;
  theme?: ThemePreference;
  activeLearnerId: string;
  learners: Record<string, LearnerProfileProgress>;
}
