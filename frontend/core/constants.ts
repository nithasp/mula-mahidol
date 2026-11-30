export const LANDING_PAGE = "/teaching-schedule/manage-subjects";

export const TIMETABLE_START = 8;
export const TIMETABLE_END = 20;
export const SLOT_MINUTES = 30;

export const SCORE_COMPONENTS = ["attendance", "assignment", "midterm", "final"] as const;

export const GRADE_SCALE = [
   { grade: "A", min: 80, points: 4 },
   { grade: "B+", min: 75, points: 3.5 },
   { grade: "B", min: 70, points: 3 },
   { grade: "C+", min: 65, points: 2.5 },
   { grade: "C", min: 60, points: 2 },
   { grade: "D+", min: 55, points: 1.5 },
   { grade: "D", min: 50, points: 1 },
   { grade: "F", min: 0, points: 0 },
] as const;

export const DAY_COLORS: Record<number, string> = {
   1: "#FACC15",
   2: "#F472B6",
   3: "#22C55E",
   4: "#FB923C",
   5: "#38BDF8",
   6: "#A78BFA",
   7: "#EF4444",
};
