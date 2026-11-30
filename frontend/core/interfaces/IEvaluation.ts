import type { ISection } from "./ISection";

export type EvaluationStatus = "not_started" | "draft" | "submitted" | "approved" | "returned";

export type ScoreComponent = "attendance" | "assignment" | "midterm" | "final";

export type IWeights = Record<ScoreComponent, number>;

export interface IEvaluationStudent {
   enrollmentId: number;
   studentId: number;
   studentCode: string;
   titleTh: string;
   titleEn: string;
   nameTh: string;
   nameEn: string;
   gradeLevel: number;
   attendance: number | null;
   assignment: number | null;
   midterm: number | null;
   final: number | null;
   total: number | null;
   grade: string | null;
}

export interface IEvaluationStats {
   enrolled: number;
   graded: number;
   average: number | null;
   max: number | null;
   min: number | null;
   sd: number | null;
   gpa: number | null;
   passRate: number | null;
   distribution: Array<{ grade: string; count: number }>;
}

export interface IHistoryEntry {
   id: number;
   action: "saved" | "submitted" | "approved" | "returned" | "file_added" | "file_removed";
   actorName: string;
   comment: string | null;
   createdAt: string;
}

export interface IAttachment {
   id: number;
   fileName: string;
   contentType: string;
   size: number;
   uploadedByName: string;
   createdAt: string;
   downloadUrl: string;
}

export interface IEvaluationDetail {
   id: number;
   sectionId: number;
   status: EvaluationStatus;
   weights: IWeights;
   reviewComment: string | null;
   submittedAt: string | null;
   reviewedAt: string | null;
   submittedByName: string | null;
   reviewedByName: string | null;
   updatedAt: string;
   section: ISection;
   students: IEvaluationStudent[];
   stats: IEvaluationStats;
   history: IHistoryEntry[];
   attachments: IAttachment[];
   permissions: { canEdit: boolean; canSubmit: boolean; canReview: boolean };
}

export interface IEvaluationListItem {
   id: number;
   status: EvaluationStatus;
   section: ISection;
   enrolled: number;
   graded: number;
   updatedAt: string;
}

export interface IEvaluationFilter {
   page: number;
   limit: number;
   academicYear: number | "";
   semester: number | "";
   status: EvaluationStatus | "";
   teacherId: number | "";
   search: string;
}

export interface IEvaluationSummary {
   total: number;
   notStarted: number;
   draft: number;
   submitted: number;
   approved: number;
   returned: number;
}

export interface IScoreRow {
   enrollmentId: number;
   attendance: number | null;
   assignment: number | null;
   midterm: number | null;
   final: number | null;
}
