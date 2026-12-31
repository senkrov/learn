export type CourseId = 'physics' | 'math' | 'biology' | 'ai';
export type DomainId = CourseId;
export type PillarId = 'all' | CourseId;
export type ThemePreference = 'light' | 'dark' | 'system';

/** Folder name under `src/lessons/` for live interactive lessons. */
export type LabId = string;

export type LessonStatus = 'live' | 'placeholder';

export interface DomainMeta {
  id: CourseId;
  title: string;
  shortTitle: string;
  tagline: string;
  accentVar: string;
  accentSoftVar: string;
}

export interface UnitMeta {
  id: string;
  number: number;
  title: string;
  summary: string;
  lessonIds: string[];
}

export interface CourseMeta {
  id: CourseId;
  domainId: CourseId;
  title: string;
  tagline: string;
  description: string;
  whyItMatters: string;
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
  domainId: CourseId;
  status: LessonStatus;
  courseId: CourseId;
  courseTitle: string;
  unitId: string;
  unitNumber: number;
  unitTitle: string;
  number: string;
  title: string;
  /** Plain one-line description shown on Home and Course pages. */
  question: string;
  /** Plain-language key takeaway (also printed on the summary sheet). */
  pocketRule: string;
  /** Concrete learning objectives for this lesson. */
  learningObjectives: string[];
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

/** Gentle daily streak record. */
export interface StreakRecord {
  current: number;
  longest: number;
  lastActiveDate?: string;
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
  /** Total Experience Points earned. */
  xp?: number;
  /** Completed lesson section/step checkpoints, keyed `${lessonId}:${stepId}`. */
  completedSteps?: Record<string, string>;
  /** Placeholder lessons marked as previewed (0 XP). */
  previewedLessons?: Record<string, string>;
  /** Gentle daily streak. */
  streak?: StreakRecord;
  /** ADHD-friendly one-section-at-a-time focus mode (defaults to true for new learners). */
  focusMode?: boolean;
  /** Preferred "Explain it" style for lesson explanations (defaults to standard). */
  explainStyle?: ExplainStyle;
}

export type ExplainStyle = 'standard' | 'simpler' | 'game' | 'reallife';

export interface UserProgressStoreV2 {
  version: 2;
  theme?: ThemePreference;
  activeLearnerId: string;
  learners: Record<string, LearnerProfileProgress>;
}
