import { Section } from './section.types';

export const EVALUATION_STATUSES = ['not_started', 'draft', 'submitted', 'approved', 'returned'] as const;

export type EvaluationStatus = (typeof EVALUATION_STATUSES)[number];

export const GRADES = ['A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'F'] as const;

export type Grade = (typeof GRADES)[number];

export const SCORE_COMPONENTS = ['attendance', 'assignment', 'midterm', 'final'] as const;

export type ScoreComponent = (typeof SCORE_COMPONENTS)[number];

export type Weights = Record<ScoreComponent, number>;

export type Scores = Record<ScoreComponent, number | null>;

export interface EvaluationStudent extends Scores {
  enrollmentId: number;
  studentId: number;
  studentCode: string;
  titleTh: string;
  titleEn: string;
  nameTh: string;
  nameEn: string;
  gradeLevel: number;
  total: number | null;
  grade: Grade | null;
}

export interface GradeCount {
  grade: Grade;
  count: number;
}

export interface EvaluationStats {
  enrolled: number;
  graded: number;
  average: number | null;
  max: number | null;
  min: number | null;
  sd: number | null;
  gpa: number | null;
  passRate: number | null;
  distribution: GradeCount[];
}

export const HISTORY_ACTIONS = [
  'saved',
  'submitted',
  'approved',
  'returned',
  'file_added',
  'file_removed',
] as const;

export type HistoryAction = (typeof HISTORY_ACTIONS)[number];

export interface HistoryEntry {
  id: number;
  action: HistoryAction;
  actorName: string;
  comment: string | null;
  createdAt: Date;
}

export interface EvaluationAttachment {
  id: number;
  fileName: string;
  contentType: string;
  size: number;
  uploadedByName: string;
  createdAt: Date;
  downloadUrl: string;
}

export interface StoredAttachment extends Omit<EvaluationAttachment, 'downloadUrl'> {
  evaluationId: number;
  storageKey: string;
}

export interface EvaluationRecord {
  id: number;
  sectionId: number;
  status: EvaluationStatus;
  weights: Weights;
  reviewComment: string | null;
  submittedAt: Date | null;
  reviewedAt: Date | null;
  submittedByName: string | null;
  reviewedByName: string | null;
  updatedAt: Date;
}

export interface EvaluationPermissions {
  canEdit: boolean;
  canSubmit: boolean;
  canReview: boolean;
}

export interface EvaluationDetail extends EvaluationRecord {
  section: Section;
  students: EvaluationStudent[];
  stats: EvaluationStats;
  history: HistoryEntry[];
  attachments: EvaluationAttachment[];
  permissions: EvaluationPermissions;
}

export interface EvaluationListItem {
  id: number;
  status: EvaluationStatus;
  section: Section;
  enrolled: number;
  graded: number;
  updatedAt: Date;
}

export interface EvaluationFilter {
  termId?: number | undefined;
  academicYear?: number | undefined;
  semester?: number | undefined;
  status?: EvaluationStatus | undefined;
  teacherId?: number | undefined;
  search?: string | undefined;
}

export type EvaluationSummary = Record<EvaluationStatus, number> & { total: number };

export interface ScoreRow extends Scores {
  enrollmentId: number;
}

export interface ScoreSave {
  weights?: Weights | undefined;
  scores: ScoreRow[];
}

export interface GradedScoreRow extends ScoreRow {
  grade: Grade | null;
}
