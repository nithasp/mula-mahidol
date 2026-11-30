import type { ILookups, IOption } from "~/core/interfaces/ILookups";
import useLookupService from "~/core/services/lookup";

export function useLookups() {
   const lookups = useState<ILookups | null>("mula-lookups", () => null);
   const { locale, t } = useI18n();
   const lookupService = useLookupService();

   const load = async (force = false): Promise<ILookups | null> => {
      if (lookups.value && !force) return lookups.value;
      const res = await lookupService.getLookups();
      if (res.statusCode === 200) lookups.value = res.data as ILookups;
      return lookups.value;
   };

   const all = computed<IOption>(() => ({ id: "", name: t("all") }));

   const options = computed(() => {
      const data = lookups.value;
      const name = (item: { nameTh: string; nameEn: string }) => nameOf(item, locale.value);
      if (!data) {
         return { academicYears: [], semesters: [], terms: [], curricula: [], branches: [], subjectGroups: [], gradeLevels: [], teachers: [], classrooms: [], subjects: [], days: [] } as Record<string, IOption[]>;
      }
      return {
         academicYears: data.academicYears.map((year) => ({ id: year, name: String(year) })),
         semesters: data.semesters.map((semester) => ({ id: semester.value, name: name(semester) })),
         terms: data.terms.map((term) => ({ id: term.id, name: name(term) })),
         curricula: data.curricula.map((item) => ({ id: item.id, name: name(item) })),
         branches: data.branches.map((item) => ({ id: item.id, name: name(item) })),
         subjectGroups: data.subjectGroups.map((item) => ({ id: item.id, name: name(item) })),
         gradeLevels: data.gradeLevels.map((level) => ({ id: level.value, name: name(level) })),
         teachers: data.teachers.map((teacher) => ({ id: teacher.id, name: name(teacher) })),
         classrooms: data.classrooms.map((room) => ({ id: room.id, name: `${name(room)} (${room.capacity})` })),
         subjects: data.subjects.map((subject) => ({ id: subject.id, name: subjectLabel(subject, locale.value) })),
         days: data.daysOfWeek.map((day) => ({ id: day.value, name: name(day) })),
      } as Record<string, IOption[]>;
   });

   const withAll = (list: IOption[]): IOption[] => [all.value, ...list];

   return { lookups, load, options, withAll };
}
