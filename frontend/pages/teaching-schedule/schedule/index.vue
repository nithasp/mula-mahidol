<template>
   <div class="bg-white py-4 px-6 rounded-xl mb-[14px]">
      <div class="grid grid-cols-2 lg:grid-cols-6 gap-3 items-end">
         <Select :label="$t('academic_year')" :options="options.academicYears" v-model="filter.academicYear" />
         <Select :label="$t('semester')" :options="options.semesters" v-model="filter.semester" />
         <div class="col-span-2">
            <p class="text-sm font-kanit-medium text-grayy-400 mb-1">{{ $t("view_by") }}</p>
            <div class="flex rounded-lg border border-[#D0D5DD] overflow-hidden">
               <button v-for="item in viewOptions" :key="item.id" type="button" @click="setView(item.id)"
                  :class="['flex-1 text-sm py-[9px] px-2 transition-colors whitespace-nowrap', filter.view === item.id ? 'bg-primaryy-500 text-white' : 'text-grayy-400 hover:bg-grayy-50']">
                  {{ item.name }}
               </button>
            </div>
         </div>
         <Select v-if="filter.view === 'teacher'" :label="$t('teacher')" :options="options.teachers" v-model="filter.teacherId"
            searchable :searchablePlaceholder="$t('search')" class="col-span-2" />
         <Select v-else-if="filter.view === 'classroom'" :label="$t('classroom')" :options="options.classrooms" v-model="filter.classroomId"
            searchable :searchablePlaceholder="$t('search')" class="col-span-2" />
         <Select v-else-if="filter.view === 'grade_level'" :label="$t('grade_level')" :options="options.gradeLevels" v-model="filter.gradeLevel"
            class="col-span-2" />
         <Select v-else :label="$t('branch_or_field')" :options="withAll(options.branches)" v-model="filter.branchId" class="col-span-2" />
      </div>
   </div>

   <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-[14px]">
      <div class="bg-white rounded-xl p-4">
         <p class="text-sm text-grayy-75">{{ $t("sections_total") }}</p>
         <p class="font-kanit-semibold text-[26px] text-[#152536]">{{ summary?.totalSections ?? "-" }}</p>
      </div>
      <div class="bg-white rounded-xl p-4">
         <p class="text-sm text-grayy-75">{{ $t("on_timetable") }}</p>
         <p class="font-kanit-semibold text-[26px] text-[#0E9860]">{{ summary?.scheduledSections ?? "-" }}</p>
      </div>
      <div class="bg-white rounded-xl p-4">
         <p class="text-sm text-grayy-75">{{ $t("not_scheduled") }}</p>
         <p class="font-kanit-semibold text-[26px] text-[#E76E31]">{{ summary?.unscheduledSections ?? "-" }}</p>
      </div>
      <div class="bg-white rounded-xl p-4">
         <template v-if="summary?.loadPercent !== null && summary?.loadPercent !== undefined">
            <p class="text-sm text-grayy-75">
               {{ filter.view === "teacher" ? $t("teaching_load") : $t("room_usage") }}
               <span class="text-xs">({{ summary.scheduledHours }}/{{ summary.teacher?.maxWeeklyHours ?? 60 }} {{ $t("hours") }})</span>
            </p>
            <p class="font-kanit-semibold text-[26px]" :class="summary.loadPercent > 100 ? 'text-error-500' : 'text-[#1D4F91]'">{{ summary.loadPercent }}%</p>
            <UProgress :value="Math.min(100, summary.loadPercent)" :color="summary.loadPercent > 100 ? 'red' : 'blue'" size="sm" />
         </template>
         <template v-else>
            <p class="text-sm text-grayy-75">{{ $t("hours_per_week") }}</p>
            <p class="font-kanit-semibold text-[26px] text-[#1D4F91]">{{ summary?.scheduledHours ?? "-" }}</p>
         </template>
      </div>
   </div>

   <div class="grid grid-cols-1 2xl:grid-cols-[1fr_300px] gap-[14px]">
      <div class="bg-white rounded-xl overflow-hidden">
         <div class="flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-3">
            <div>
               <h2 class="font-kanit-semibold text-lg text-[#152536]">{{ timetableTitle }}</h2>
               <p class="text-xs text-grayy-75">{{ editable ? $t("drag_hint") : $t("read_only_hint") }}</p>
            </div>
            <div class="flex flex-wrap items-center gap-3">
               <span v-for="group in legend" :key="group.id" class="inline-flex items-center gap-1.5 text-xs text-grayy-400">
                  <span class="w-2.5 h-2.5 rounded-sm" :style="{ background: group.color }"></span>{{ nameOf(group, locale) }}
               </span>
               <UButton icon="i-heroicons-printer" size="sm" :label="$t('print')" @click="printPage"
                  class="!bg-white [&_span]:!text-primaryy-500 border border-primaryy-500 hover:!bg-[#FBF6EA] print:hidden" />
            </div>
         </div>
         <div v-if="filter.view === 'grade_level'" class="mx-6 mb-3 text-xs text-grayy-75 flex items-center gap-1.5">
            <UIcon name="i-heroicons-exclamation-triangle-20-solid" class="w-4 h-4 text-error-500" /> {{ $t("grade_clash_hint") }}
         </div>
         <div v-if="needsSelection" class="px-6 pb-10 pt-6 text-center text-grayy-75">{{ $t("choose_to_view") }}</div>
         <div v-else class="px-6 pb-6 relative">
            <TimetableGrid :sections="timetable?.scheduled ?? []" :days="options.days" :view="filter.view" :editable="editable"
               @select="openSection" @drop="onDrop" />
            <div v-if="isLoading" class="absolute inset-0 bg-white/60 flex items-center justify-center">
               <UIcon name="i-heroicons-arrow-path" class="w-6 h-6 animate-spin text-primaryy-500" />
            </div>
         </div>
      </div>

      <div class="bg-white rounded-xl p-5 h-fit">
         <div class="flex items-center justify-between">
            <h3 class="font-kanit-semibold text-[#152536]">{{ $t("unscheduled_sections") }}</h3>
            <Badge type="orange" :label="String(timetable?.unscheduled.length ?? 0)" />
         </div>
         <p class="text-xs text-grayy-75 mt-1 mb-3">{{ editable ? $t("unscheduled_hint") : $t("unscheduled_read_only") }}</p>
         <div v-if="!timetable?.unscheduled.length" class="text-sm text-grayy-75 py-6 text-center">{{ $t("all_scheduled") }}</div>
         <div class="grid sm:grid-cols-2 2xl:grid-cols-1 gap-2">
            <div v-for="section in timetable?.unscheduled ?? []" :key="section.id" :draggable="editable && !section.locked"
               @dragstart="onCardDrag($event, section)"
               class="rounded-lg border border-[#EAECF0] p-3 hover:border-primaryy-500 transition-colors"
               :class="editable ? 'cursor-grab active:cursor-grabbing' : ''"
               :style="{ borderLeft: `4px solid ${section.subjectGroup.color}` }">
               <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                     <p class="text-sm font-kanit-semibold text-[#152536] truncate">
                        {{ subjectCode(section.subject, locale) }} <span class="font-kanit text-grayy-75">({{ $t("group_short", { group: section.classGroup }) }})</span>
                     </p>
                     <p class="text-xs text-grayy-400 truncate">{{ nameOf(section.subject, locale) }}</p>
                     <p class="text-xs text-grayy-75 truncate mt-0.5">{{ nameOf(section.teacher, locale) }} · {{ section.weeklyHours }} {{ $t("hours") }}</p>
                  </div>
                  <UButton v-if="editable" size="2xs" :label="$t('assign')" @click="openSection(section)" />
               </div>
            </div>
         </div>
      </div>
   </div>

   <AssignDialog :open="dialog.open" :section="dialog.section" :preset="dialog.preset" :editable="editable && !dialog.section?.locked"
      :busy="isSaving" :conflicts="dialog.conflicts" :days="options.days" :classrooms="options.classrooms"
      @close="closeDialog" @save="saveSchedule" @clear="clearSchedule" />
</template>

<script setup lang="ts">
import Select from "~/components/form/u-select.vue";
import Badge from "~/components/badge/badge.vue";
import TimetableGrid from "~/components/schedule/timetableGrid.vue";
import AssignDialog from "~/components/schedule/assignDialog.vue";
import useScheduleService, { type ITimetableFilter } from "~/core/services/schedule";
import type { IScheduleConflict, IScheduleRequest, ISection, ITimetable, TimetableView } from "~/core/interfaces/ISection";
import { useAuthStore } from "~/stores/auth";

definePageMeta({ titleKey: "teaching_schedule" });

const route = useRoute();
const { t, locale } = useI18n();
const auth = useAuthStore();
const scheduleService = useScheduleService();
const { load, lookups, options, withAll } = useLookups();
const { showError, showSuccess } = useApiMessage();

const timetable = ref<ITimetable | null>(null);
const isLoading = ref(false);
const isSaving = ref(false);
const filter = ref<ITimetableFilter & { academicYear: number | ""; semester: number | "" }>({
   academicYear: "",
   semester: "",
   view: "all",
   teacherId: "",
   classroomId: "",
   gradeLevel: "",
   branchId: "",
});
const dialog = ref<{ open: boolean; section: ISection | null; preset: { dayOfWeek: number; startTime: string } | null; conflicts: IScheduleConflict[] }>({
   open: false,
   section: null,
   preset: null,
   conflicts: [],
});

const viewOptions = computed<Array<{ id: TimetableView; name: string }>>(() => [
   { id: "all", name: t("view_all") },
   { id: "teacher", name: t("view_teacher") },
   { id: "classroom", name: t("view_classroom") },
   { id: "grade_level", name: t("view_grade_level") },
]);

const summary = computed(() => timetable.value?.summary ?? null);
const editable = computed(() => auth.permissions.manageSections);
const needsSelection = computed(
   () =>
      (filter.value.view === "teacher" && !filter.value.teacherId) ||
      (filter.value.view === "classroom" && !filter.value.classroomId) ||
      (filter.value.view === "grade_level" && !filter.value.gradeLevel)
);

const legend = computed(() => {
   const used = new Set((timetable.value?.scheduled ?? []).map((section) => section.subjectGroup.id));
   return (lookups.value?.subjectGroups ?? []).filter((group) => used.has(group.id));
});

const timetableTitle = computed(() => {
   const term = timetable.value ? nameOf(timetable.value.term, locale.value) : "";
   const scope =
      filter.value.view === "teacher" && summary.value?.teacher
         ? nameOf(summary.value.teacher, locale.value)
         : filter.value.view === "classroom" && summary.value?.classroom
           ? nameOf(summary.value.classroom, locale.value)
           : filter.value.view === "grade_level" && filter.value.gradeLevel
             ? gradeLevelLabel(Number(filter.value.gradeLevel), locale.value)
             : t("view_all");
   return `${scope} · ${term}`;
});

onMounted(async () => {
   await load();
   const current = lookups.value?.currentTerm;
   const query = route.query;
   const view = String(query.view ?? "");
   filter.value = {
      ...filter.value,
      academicYear: current?.academicYear ?? "",
      semester: current?.semester ?? "",
      view: (["all", "teacher", "classroom", "grade_level"].includes(view) ? view : defaultView()) as TimetableView,
      teacherId: Number(query.teacherId) || (auth.user?.teacherId ?? ""),
      classroomId: Number(query.classroomId) || "",
      gradeLevel: Number(query.gradeLevel) || "",
   };
   await getTimetable();
   ready.value = true;
});

const defaultView = (): TimetableView => (auth.user?.teacherId && !auth.permissions.manageSections ? "teacher" : "all");

const ready = ref(false);

watch(
   () => JSON.stringify(filter.value),
   () => {
      if (ready.value) getTimetable();
   }
);

const setView = (view: TimetableView) => {
   filter.value.view = view;
   if (view === "teacher" && !filter.value.teacherId) filter.value.teacherId = auth.user?.teacherId ?? lookups.value?.teachers[0]?.id ?? "";
   if (view === "classroom" && !filter.value.classroomId) filter.value.classroomId = lookups.value?.classrooms[0]?.id ?? "";
   if (view === "grade_level" && !filter.value.gradeLevel) filter.value.gradeLevel = 1;
};

const getTimetable = async () => {
   if (needsSelection.value || !filter.value.academicYear || !filter.value.semester) return;
   isLoading.value = true;
   const res = await scheduleService.getTimetable(filter.value);
   isLoading.value = false;
   if (res.statusCode === 200 && res.data) timetable.value = res.data.timetable;
   else showError(res);
};

const findSection = (id: number) =>
   [...(timetable.value?.scheduled ?? []), ...(timetable.value?.unscheduled ?? [])].find((section) => section.id === id) ?? null;

const openSection = (section: ISection) => {
   dialog.value = { open: true, section, preset: null, conflicts: [] };
};

const onCardDrag = (event: DragEvent, section: ISection) => {
   if (!editable.value || section.locked) return event.preventDefault();
   event.dataTransfer?.setData("text/plain", String(section.id));
};

const onDrop = ({ sectionId, dayOfWeek, startTime }: { sectionId: number; dayOfWeek: number; startTime: string }) => {
   const section = findSection(sectionId);
   if (!section || section.locked) return;
   dialog.value = { open: true, section, preset: { dayOfWeek, startTime }, conflicts: [] };
};

const closeDialog = () => {
   dialog.value = { open: false, section: null, preset: null, conflicts: [] };
};

const saveSchedule = async (payload: IScheduleRequest) => {
   const section = dialog.value.section;
   if (!section) return;
   isSaving.value = true;
   const res = await scheduleService.assignSchedule(section.id, payload);
   isSaving.value = false;
   if (res.statusCode === 200) {
      showSuccess(t("schedule_saved", { subject: subjectCode(section.subject, locale.value), group: section.classGroup }));
      closeDialog();
      await getTimetable();
   } else if (res.code === "schedule_conflict") {
      dialog.value.conflicts = (res.details as { conflicts?: IScheduleConflict[] } | null)?.conflicts ?? [];
   } else {
      showError(res);
   }
};

const clearSchedule = async (section: ISection) => {
   isSaving.value = true;
   const res = await scheduleService.clearSchedule(section.id);
   isSaving.value = false;
   if (res.statusCode === 200) {
      showSuccess(t("schedule_cleared"));
      closeDialog();
      await getTimetable();
   } else {
      showError(res);
   }
};

const printPage = () => window.print();
</script>
