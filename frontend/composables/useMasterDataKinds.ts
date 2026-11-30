import { z } from "zod";
import type { IOption } from "~/core/interfaces/ILookups";
import { ROOM_TYPES, type IMasterForm, type IMasterRecord, type MasterDataKind } from "~/core/interfaces/IMasterData";

export interface IMasterColumn {
   key: string;
   label: string;
   class?: string;
   text: (row: IMasterRecord) => string;
   // A second, smaller line: the other language of a bilingual value
   sub?: (row: IMasterRecord) => string;
   dot?: (row: IMasterRecord) => string;
   badge?: (row: IMasterRecord) => string | null;
}

export type MasterFieldType = "text" | "number" | "select" | "color" | "date" | "checkbox";

export interface IMasterField {
   name: string;
   label: string;
   type: MasterFieldType;
   required?: boolean;
   placeholder?: string;
   hint?: string;
   options?: IOption[];
   wide?: boolean;
}

export interface IMasterKind {
   kind: MasterDataKind;
   title: string;
   item: string;
   searchHint: string;
   columns: IMasterColumn[];
   fields: IMasterField[];
   schema: z.ZodTypeAny;
   empty: () => IMasterForm;
   toForm: (record: IMasterRecord) => IMasterForm;
   describe: (record: IMasterRecord) => string;
}

type Bilingual = { nameTh: string; nameEn: string };

const pick = (record: IMasterRecord, keys: string[]): IMasterForm =>
   Object.fromEntries(keys.map((key) => [key, (record[key] as string | number | boolean | null | undefined) ?? ""]));

const idOf = (value: unknown): number => (value as { id: number }).id;

export function useMasterDataKinds() {
   const { t, locale } = useI18n();
   const { options, lookups } = useLookups();

   const kinds = computed<IMasterKind[]>(() => {
      const lang = locale.value;
      const name = (value: unknown) => nameOf(value as Bilingual, lang);
      const otherName = (value: unknown) => byLocale(lang, (value as Bilingual).nameEn, (value as Bilingual).nameTh);
      const label = (key: string) => t(`master_data.${key}`);
      const ex = (value: string) => t("master_data.example", { value });
      const kindText = (kind: MasterDataKind, key: string) => t(`master_data.kinds.${kind.replace("-", "_")}.${key}`);
      const texts = (kind: MasterDataKind) => ({
         kind,
         title: kindText(kind, "title"),
         item: kindText(kind, "item"),
         searchHint: kindText(kind, "search"),
      });

      // Mirrors the API's rules so most mistakes are caught before a request is sent
      const required = () => ({ required_error: t("required"), invalid_type_error: t("required") });
      const text = (max: number) => z.string(required()).trim().min(1, t("required")).max(max, t("max_length", { max }));
      const optionalText = (max: number) => z.string().max(max, t("max_length", { max })).nullable().optional();
      const whole = (min: number, max: number) =>
         z.number(required()).int(t("whole_number")).min(min, t("min_value", { min })).max(max, t("max_value", { max }));
      const reference = () => z.number(required()).min(1, t("required"));
      const date = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, t("master_data.invalid_date")).nullable().optional();

      const codeColumn: IMasterColumn = { key: "code", label: label("code"), text: (row) => String(row.code) };
      const nameColumn: IMasterColumn = { key: "name", label: label("name"), class: "min-w-[200px]", text: name, sub: otherName };
      const namedShape = { code: text(20), nameTh: text(200), nameEn: text(200) };
      const NAMED_KEYS = ["code", "nameTh", "nameEn"];
      const describeNamed = (row: IMasterRecord) => `${row.code} ${name(row)}`;

      const named = (kind: "curricula" | "branches", codeExample: string): IMasterKind => ({
         ...texts(kind),
         columns: [codeColumn, nameColumn],
         fields: [
            { name: "code", label: label("code"), type: "text", required: true, placeholder: ex(codeExample) },
            { name: "nameTh", label: label("name_th"), type: "text", required: true, wide: true },
            { name: "nameEn", label: label("name_en"), type: "text", required: true, wide: true },
         ],
         schema: z.object(namedShape),
         empty: () => ({ code: "", nameTh: "", nameEn: "" }),
         toForm: (row) => pick(row, NAMED_KEYS),
         describe: describeNamed,
      });

      const roomTypes = ROOM_TYPES.map((type) => ({ id: type, name: t(`master_data.room_types.${type}`) }));

      return [
         {
            ...texts("subjects"),
            columns: [
               {
                  key: "code",
                  label: label("code"),
                  text: (row) => byLocale(lang, String(row.codeTh), String(row.codeEn)),
                  sub: (row) => byLocale(lang, String(row.codeEn), String(row.codeTh)),
               },
               nameColumn,
               { key: "credits", label: t("credits"), text: (row) => creditsLabel(row as unknown as { credits: number; creditPattern: string }) },
               { key: "curriculum", label: t("curriculum"), text: (row) => name(row.curriculum) },
               { key: "branch", label: label("branch"), text: (row) => name(row.branch) },
               {
                  key: "subjectGroup",
                  label: t("subject_group"),
                  text: (row) => name(row.subjectGroup),
                  dot: (row) => (row.subjectGroup as { color: string }).color,
               },
            ],
            fields: [
               { name: "codeTh", label: label("code_th"), type: "text", required: true, placeholder: ex("ศศภอ101") },
               { name: "codeEn", label: label("code_en"), type: "text", required: true, placeholder: ex("LAEN101") },
               { name: "nameTh", label: label("name_th"), type: "text", required: true, wide: true },
               { name: "nameEn", label: label("name_en"), type: "text", required: true, wide: true },
               { name: "credits", label: t("credits"), type: "number", required: true },
               { name: "creditPattern", label: label("credit_pattern"), type: "text", placeholder: ex("3-0-6"), hint: label("credit_pattern_hint") },
               { name: "curriculumId", label: t("curriculum"), type: "select", required: true, options: options.value.curricula, wide: true },
               { name: "branchId", label: label("branch"), type: "select", required: true, options: options.value.branches },
               { name: "subjectGroupId", label: t("subject_group"), type: "select", required: true, options: options.value.subjectGroups },
            ],
            schema: z.object({
               codeTh: text(20),
               codeEn: text(20),
               nameTh: text(200),
               nameEn: text(200),
               credits: whole(0, 12),
               creditPattern: z.string().regex(/^(\d{1,2}-\d{1,2}-\d{1,2})?$/, t("master_data.invalid_pattern")).nullable().optional(),
               curriculumId: reference(),
               branchId: reference(),
               subjectGroupId: reference(),
            }),
            empty: () => ({
               codeTh: "",
               codeEn: "",
               nameTh: "",
               nameEn: "",
               credits: 3,
               creditPattern: "",
               curriculumId: null,
               branchId: null,
               subjectGroupId: null,
            }),
            toForm: (row) => ({
               ...pick(row, ["codeTh", "codeEn", "nameTh", "nameEn", "credits", "creditPattern"]),
               curriculumId: idOf(row.curriculum),
               branchId: idOf(row.branch),
               subjectGroupId: idOf(row.subjectGroup),
            }),
            describe: (row) => `${byLocale(lang, String(row.codeTh), String(row.codeEn))} ${name(row)}`,
         },
         {
            ...texts("subject-groups"),
            columns: [
               codeColumn,
               { ...nameColumn, dot: (row) => String(row.color) },
               { key: "color", label: label("color"), text: (row) => String(row.color) },
            ],
            fields: [
               { name: "code", label: label("code"), type: "text", required: true, placeholder: ex("ENG") },
               { name: "color", label: label("color"), type: "color", required: true, hint: label("color_hint") },
               { name: "nameTh", label: label("name_th"), type: "text", required: true, wide: true },
               { name: "nameEn", label: label("name_en"), type: "text", required: true, wide: true },
            ],
            schema: z.object({
               ...namedShape,
               color: z.string(required()).regex(/^#[0-9A-Fa-f]{6}$/, t("master_data.invalid_color")),
            }),
            empty: () => ({ code: "", nameTh: "", nameEn: "", color: "#1D4F91" }),
            toForm: (row) => pick(row, [...NAMED_KEYS, "color"]),
            describe: describeNamed,
         },
         named("curricula", "BA-LA"),
         named("branches", "GE"),
         {
            ...texts("classrooms"),
            columns: [
               codeColumn,
               nameColumn,
               { key: "building", label: label("building"), text: (row) => byLocale(lang, String(row.buildingTh), String(row.buildingEn)) || "-" },
               { key: "capacity", label: label("capacity"), class: "text-center", text: (row) => String(row.capacity) },
               { key: "roomType", label: label("room_type"), text: (row) => t(`master_data.room_types.${row.roomType}`) },
            ],
            fields: [
               { name: "code", label: label("code"), type: "text", required: true, placeholder: ex("LA-101") },
               { name: "roomType", label: label("room_type"), type: "select", required: true, options: roomTypes },
               { name: "nameTh", label: label("name_th"), type: "text", required: true, wide: true },
               { name: "nameEn", label: label("name_en"), type: "text", required: true, wide: true },
               { name: "buildingTh", label: label("building_th"), type: "text" },
               { name: "buildingEn", label: label("building_en"), type: "text" },
               { name: "capacity", label: label("capacity"), type: "number", required: true },
            ],
            schema: z.object({
               code: text(20),
               roomType: z.enum(["lecture", "computer", "language_lab", "meeting"], required()),
               nameTh: text(150),
               nameEn: text(150),
               buildingTh: optionalText(150),
               buildingEn: optionalText(150),
               capacity: whole(1, 999),
            }),
            empty: () => ({ code: "", roomType: "lecture", nameTh: "", nameEn: "", buildingTh: "", buildingEn: "", capacity: 40 }),
            toForm: (row) => pick(row, [...NAMED_KEYS, "roomType", "buildingTh", "buildingEn", "capacity"]),
            describe: describeNamed,
         },
         {
            ...texts("teachers"),
            columns: [
               codeColumn,
               nameColumn,
               { key: "email", label: label("email"), text: (row) => (row.email as string | null) || "-" },
               { key: "maxWeeklyHours", label: label("max_weekly_hours"), class: "text-center", text: (row) => String(row.maxWeeklyHours) },
            ],
            fields: [
               { name: "code", label: label("code"), type: "text", required: true, placeholder: ex("T019") },
               { name: "email", label: label("email"), type: "text", placeholder: ex("name.sur@mahidol.ac.th") },
               { name: "titleTh", label: label("title_th"), type: "text", placeholder: ex("อ.ดร.") },
               { name: "titleEn", label: label("title_en"), type: "text", placeholder: ex("Dr.") },
               { name: "firstNameTh", label: label("first_name_th"), type: "text", required: true },
               { name: "lastNameTh", label: label("last_name_th"), type: "text", required: true },
               { name: "firstNameEn", label: label("first_name_en"), type: "text", required: true },
               { name: "lastNameEn", label: label("last_name_en"), type: "text", required: true },
               { name: "maxWeeklyHours", label: label("max_weekly_hours"), type: "number", required: true },
            ],
            schema: z.object({
               code: text(20),
               email: z.string().email(t("master_data.invalid_email")).max(150, t("max_length", { max: 150 })).or(z.literal("")).nullable().optional(),
               titleTh: optionalText(30),
               titleEn: optionalText(40),
               firstNameTh: text(100),
               lastNameTh: text(100),
               firstNameEn: text(100),
               lastNameEn: text(100),
               maxWeeklyHours: whole(1, 60),
            }),
            empty: () => ({
               code: "",
               email: "",
               titleTh: "",
               titleEn: "",
               firstNameTh: "",
               lastNameTh: "",
               firstNameEn: "",
               lastNameEn: "",
               maxWeeklyHours: 15,
            }),
            toForm: (row) =>
               pick(row, ["code", "email", "titleTh", "titleEn", "firstNameTh", "lastNameTh", "firstNameEn", "lastNameEn", "maxWeeklyHours"]),
            describe: (row) => name(row),
         },
         {
            ...texts("terms"),
            columns: [
               {
                  key: "term",
                  label: t("semester"),
                  class: "min-w-[200px]",
                  text: name,
                  badge: (row) => (row.isCurrent ? t("master_data.current_badge") : null),
               },
               {
                  key: "period",
                  label: label("period"),
                  text: (row) =>
                     row.startDate || row.endDate
                        ? `${formatDateTime(row.startDate as string | null, lang, false)} – ${formatDateTime(row.endDate as string | null, lang, false)}`
                        : "-",
               },
            ],
            fields: [
               { name: "academicYear", label: t("academic_year"), type: "number", required: true, placeholder: ex("2570") },
               { name: "semester", label: t("semester"), type: "select", required: true, options: options.value.semesters },
               { name: "startDate", label: label("start_date"), type: "date" },
               { name: "endDate", label: label("end_date"), type: "date" },
               { name: "isCurrent", label: label("is_current"), type: "checkbox", hint: label("is_current_hint"), wide: true },
            ],
            schema: z
               .object({
                  academicYear: whole(2500, 2700),
                  semester: reference(),
                  startDate: date,
                  endDate: date,
                  isCurrent: z.boolean().optional(),
               })
               .refine((term) => !term.startDate || !term.endDate || term.startDate <= term.endDate, {
                  message: t("master_data.end_before_start"),
                  path: ["endDate"],
               }),
            empty: () => ({
               academicYear: (lookups.value?.currentTerm?.academicYear ?? new Date().getFullYear() + 543) + 1,
               semester: 1,
               startDate: "",
               endDate: "",
               isCurrent: false,
            }),
            toForm: (row) => ({ ...pick(row, ["academicYear", "semester", "startDate", "endDate"]), isCurrent: Boolean(row.isCurrent) }),
            describe: name,
         },
      ];
   });

   return { kinds };
}
