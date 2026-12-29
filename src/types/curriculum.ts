export type PillarId = 'all' | 'decisions' | 'systems' | 'money' | 'ai';
export type DomainId = Exclude<PillarId, 'all'>;
export type ThemePreference = 'light' | 'dark' | 'system';

export type LessonGlyphId =
  | 'false-positive-grid'
  | 'queue-hockey-stick'
  | 'compounding-wedge'
  | 'ai-softmax-arcs';

export type LabId =
  | 'false-positive-trap'
  | 'queue-jam'
  | 'compounding-cliff'
  | 'llm-next-word';

export interface DomainMeta {
  id: DomainId;
  title: string;
  shortTitle: string;
  mobileTitle: string;
  tagline: string;
  accentVar: string;
  accentSoftVar: string;
}

export interface LabCheckpointMeta {
  id: string;
  kind: 'predict' | 'mission';
  label: string;
}

export interface LessonStep {
  id: string;
  heading: string;
  prose: string;
}

export interface Lesson {
  id: string;
  slug: string;
  labId: LabId;
  domainId: DomainId;
  number: string;
  title: string;
  question: string;
  subtitle: string;
  pocketRule: string;
  glyphId: LessonGlyphId;
  estimatedMinutes: number;
  checkpoints: LabCheckpointMeta[];
  steps: LessonStep[];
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

export interface LessonStepProgressRecord {
  currentStep: number;
  furthestStep: number;
}

export interface LearnerProfileProgress {
  id: string;
  name: string;
  createdAt: string;
  completedLessons: Record<string, CompletedLessonRecord>;
  checkpointAnswers: Record<string, CheckpointAnswerRecord>;
  lessonStepState: Record<string, LessonStepProgressRecord>;
  lastVisitedLessonId?: string;
}

export interface UserProgressStoreV2 {
  version: 2;
  theme?: ThemePreference;
  activeLearnerId: string;
  learners: Record<string, LearnerProfileProgress>;
}
