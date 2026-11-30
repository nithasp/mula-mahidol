<template>
   <UModal :modelValue="open" @update:modelValue="(value) => !value && $emit('close')" :ui="{ width: 'sm:max-w-[560px]', rounded: 'rounded-xl' }">
      <div v-if="section" class="p-6">
         <div class="flex items-start justify-between gap-3">
            <div>
               <p class="text-xs text-grayy-75">{{ nameOf(section.term, locale) }}</p>
               <h2 class="font-kanit-semibold text-lg text-[#152536]">{{ subjectLabel(section.subject, locale) }}</h2>
               <p class="text-sm text-grayy-75">
                  {{ $t("class_group") }} {{ section.classGroup }} · {{ nameOf(section.teacher, locale) }} ·
                  {{ $t("students_count") }} {{ section.studentsCount }} · {{ $t("weekly_hours") }} {{ section.weeklyHours }}
               </p>
            </div>
            <span class="w-3 h-3 mt-1.5 rounded-full shrink-0" :style="{ background: section.subjectGroup.color }"></span>
         </div>

         <div v-if="!editable" class="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div><span class="text-grayy-75">{{ $t("day") }}:</span> {{ dayName }}</div>
            <div><span class="text-grayy-75">{{ $t("time") }}:</span> {{ timeRange(section.schedule) }}</div>
            <div class="col-span-2"><span class="text-grayy-75">{{ $t("classroom") }}:</span> {{ nameOf(section.classroom, locale) }}</div>
            <p v-if="section.locked" class="col-span-2 text-xs text-error-600">{{ $t("locked_hint") }}</p>
         </div>

         <div v-else class="mt-5 grid grid-cols-2 gap-3">
            <Select :label="$t('day')" :options="days" v-model="form.dayOfWeek" class="col-span-2 sm:col-span-1" />
            <Select :label="$t('classroom')" :options="classrooms" v-model="form.classroomId" searchable
               :searchablePlaceholder="$t('search')" class="col-span-2 sm:col-span-1" />
            <Select :label="$t('start_time')" :options="startOptions" v-model="form.startTime" />
            <Select :label="$t('end_time')" :options="endOptions" v-model="form.endTime" />
            <p class="col-span-2 text-xs text-grayy-75">{{ $t("duration_hint", { hours: durationHours, planned: section.weeklyHours }) }}</p>
         </div>

         <div v-if="conflicts.length" class="mt-4 rounded-lg border border-error-200 bg-error-50 p-3">
            <p class="text-sm font-kanit-medium text-error-700 flex items-center gap-1.5">
               <UIcon name="i-heroicons-exclamation-triangle-20-solid" class="w-4 h-4" /> {{ $t("conflict_title") }}
            </p>
            <ul class="mt-2 space-y-1.5">
               <li v-for="conflict in conflicts" :key="conflict.sectionId" class="text-xs text-error-700">
                  <span class="font-kanit-medium">{{ byLocale(locale, conflict.subjectCodeTh, conflict.subjectCodeEn) }}
                     ({{ $t("group_short", { group: conflict.classGroup }) }})</span>
                  {{ days.find((day) => day.id === conflict.dayOfWeek)?.name }} {{ conflict.startTime }}-{{ conflict.endTime }} —
                  <template v-if="conflict.kinds.includes('teacher')">{{ $t("conflict_teacher", { name: byLocale(locale, conflict.teacherNameTh, conflict.teacherNameEn) }) }}</template>
                  <template v-if="conflict.kinds.length === 2"> · </template>
                  <template v-if="conflict.kinds.includes('classroom')">{{ $t("conflict_room", { name: byLocale(locale, conflict.classroomNameTh ?? '', conflict.classroomNameEn ?? '') }) }}</template>
               </li>
            </ul>
         </div>

         <div class="flex flex-wrap justify-between gap-2 mt-6">
            <UButton v-if="editable && section.schedule" icon="i-heroicons-x-circle" :label="$t('remove_from_timetable')" :loading="busy"
               class="!bg-white [&_span]:!text-error-500 border border-error-300 hover:!bg-error-50" @click="$emit('clear', section)" />
            <span v-else></span>
            <div class="flex gap-2">
               <UButton v-if="section.evaluationId" :label="$t('open_grading')" icon="i-heroicons-clipboard-document-check"
                  class="!bg-white [&_span]:!text-primaryy-500 border border-primaryy-500 hover:!bg-[#FBF6EA]"
                  @click="navigateTo(`/evaluation-educational/${section.evaluationId}`)" />
               <UButton :label="editable ? $t('cancel') : $t('close')"
                  class="!bg-white [&_span]:!text-grayy-400 border border-grayy-100 hover:!bg-grayy-50" @click="$emit('close')" />
               <UButton v-if="editable" :label="$t('save')" :loading="busy" :disabled="!valid" @click="save" />
            </div>
         </div>
      </div>
   </UModal>
</template>

<script setup lang="ts">
import Select from "~/components/form/u-select.vue";
import { SLOT_MINUTES, TIMETABLE_END, TIMETABLE_START } from "~/core/constants";
import type { IOption } from "~/core/interfaces/ILookups";
import type { IScheduleConflict, IScheduleRequest, ISection } from "~/core/interfaces/ISection";

const props = defineProps<{
   open: boolean;
   section: ISection | null;
   preset: { dayOfWeek: number; startTime: string } | null;
   editable: boolean;
   busy: boolean;
   conflicts: IScheduleConflict[];
   days: IOption[];
   classrooms: IOption[];
}>();

const emit = defineEmits<{
   (event: "close"): void;
   (event: "save", payload: IScheduleRequest): void;
   (event: "clear", section: ISection): void;
}>();

const { locale } = useI18n();
const form = ref({ dayOfWeek: 1, startTime: "08:30", endTime: "11:30", classroomId: null as number | null });

const slots = Array.from(
   { length: ((TIMETABLE_END - TIMETABLE_START) * 60) / SLOT_MINUTES + 1 },
   (_, i) => fromMinutes(TIMETABLE_START * 60 + i * SLOT_MINUTES)
);
const startOptions = slots.slice(0, -1).map((time) => ({ id: time, name: time }));
const endOptions = computed(() =>
   slots.filter((time) => toMinutes(time) > toMinutes(form.value.startTime)).map((time) => ({ id: time, name: time }))
);
const durationHours = computed(() => (toMinutes(form.value.endTime) - toMinutes(form.value.startTime)) / 60);
const valid = computed(() => durationHours.value > 0 && Boolean(form.value.classroomId));
const dayName = computed(() => props.days.find((day) => day.id === props.section?.schedule?.dayOfWeek)?.name ?? "-");

watch(
   () => [props.open, props.section, props.preset] as const,
   ([open, section, preset]) => {
      if (!open || !section) return;
      const start = preset?.startTime ?? section.schedule?.startTime ?? "08:30";
      const length = section.schedule && !preset
         ? toMinutes(section.schedule.endTime) - toMinutes(section.schedule.startTime)
         : Math.round(section.weeklyHours * 60 / SLOT_MINUTES) * SLOT_MINUTES;
      const end = Math.min(TIMETABLE_END * 60, toMinutes(start) + Math.max(SLOT_MINUTES, length));
      form.value = {
         dayOfWeek: preset?.dayOfWeek ?? section.schedule?.dayOfWeek ?? 1,
         startTime: start,
         endTime: fromMinutes(end),
         classroomId: section.classroom?.id ?? null,
      };
   },
   { immediate: true }
);

watch(
   () => form.value.startTime,
   (start) => {
      if (toMinutes(form.value.endTime) <= toMinutes(start)) form.value.endTime = fromMinutes(Math.min(TIMETABLE_END * 60, toMinutes(start) + 60));
   }
);

const save = () => {
   emit("save", { ...form.value });
};
</script>
