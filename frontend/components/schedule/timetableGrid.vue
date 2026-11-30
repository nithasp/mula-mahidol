<template>
   <div class="overflow-x-auto">
      <div class="min-w-[860px]">
         <div class="grid grid-cols-[110px_1fr] border-b border-[#E4E7EC]">
            <div class="text-xs text-grayy-75 px-3 py-2">{{ $t("day") }} / {{ $t("time") }}</div>
            <div class="relative h-8">
               <span v-for="hour in hours" :key="hour" class="absolute top-2 text-xs text-grayy-75 -translate-x-1/2"
                  :style="{ left: `${((hour - TIMETABLE_START) / (TIMETABLE_END - TIMETABLE_START)) * 100}%` }">
                  {{ String(hour).padStart(2, "0") }}:00
               </span>
            </div>
         </div>

         <div v-for="day in visibleDays" :key="day.id" class="grid grid-cols-[110px_1fr] border-b border-[#EEF0F3]">
            <div class="flex items-center gap-2 px-3 py-2">
               <span class="w-1.5 self-stretch rounded-full" :style="{ background: DAY_COLORS[day.id] }"></span>
               <span class="text-sm font-kanit-medium text-[#152536]">{{ day.name }}</span>
            </div>
            <div class="relative day-row" :class="[dropDay === day.id ? 'bg-[#FBF6EA]' : '']"
               :style="{ height: `${Math.max(1, lanesOf(day.id)) * LANE_HEIGHT + 8}px` }"
               @dragover.prevent="onDragOver($event, day.id)" @dragleave="dropDay = null" @drop.prevent="onDrop($event, day.id)">
               <div v-if="dropDay === day.id && dropMinutes !== null" class="absolute top-0 bottom-0 w-0.5 bg-primaryy-500 pointer-events-none"
                  :style="{ left: `${percentOf(dropMinutes)}%` }">
                  <span class="absolute -top-0.5 left-1 text-[10px] bg-primaryy-500 text-white rounded px-1">{{ fromMinutes(dropMinutes) }}</span>
               </div>
               <button v-for="block in blocksOf(day.id)" :key="block.section.id" type="button"
                  :draggable="editable && !block.section.locked"
                  @dragstart="onDragStart($event, block.section)" @click="$emit('select', block.section)"
                  :class="[
                     'absolute rounded-md text-left px-2 py-1 overflow-hidden transition-shadow hover:shadow-md hover:z-10 focus:outline-none focus:ring-2 focus:ring-primaryy-500',
                     block.clash ? 'ring-2 ring-error-500' : '',
                     editable && !block.section.locked ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer',
                  ]"
                  :style="{
                     left: `calc(${percentOf(block.start)}% + 2px)`,
                     width: `calc(${percentOf(block.end) - percentOf(block.start)}% - 4px)`,
                     top: `${block.lane * LANE_HEIGHT + 4}px`,
                     height: `${LANE_HEIGHT - 4}px`,
                     background: `${block.section.subjectGroup.color}1F`,
                     borderLeft: `4px solid ${block.section.subjectGroup.color}`,
                  }"
                  :title="tooltipOf(block.section)">
                  <div class="flex items-center gap-1 text-[12px] font-kanit-semibold text-[#152536] truncate">
                     <UIcon v-if="block.clash" name="i-heroicons-exclamation-triangle-20-solid" class="w-3.5 h-3.5 text-error-500 shrink-0" />
                     <UIcon v-else-if="block.section.locked" name="i-heroicons-lock-closed-20-solid" class="w-3 h-3 text-grayy-75 shrink-0" />
                     {{ subjectCode(block.section.subject, locale) }}
                     <span class="font-kanit text-grayy-75">({{ $t("group_short", { group: block.section.classGroup }) }})</span>
                  </div>
                  <div class="text-[11px] text-grayy-400 truncate">{{ timeRange(block.section.schedule) }} · {{ secondLine(block.section) }}</div>
               </button>
            </div>
         </div>
      </div>
   </div>
</template>

<script setup lang="ts">
import { DAY_COLORS, SLOT_MINUTES, TIMETABLE_END, TIMETABLE_START } from "~/core/constants";
import type { IOption } from "~/core/interfaces/ILookups";
import type { ISection, TimetableView } from "~/core/interfaces/ISection";

const props = defineProps<{
   sections: ISection[];
   days: IOption[];
   view: TimetableView;
   editable: boolean;
}>();

const emit = defineEmits<{
   (event: "select", section: ISection): void;
   (event: "drop", payload: { sectionId: number; dayOfWeek: number; startTime: string }): void;
}>();

const LANE_HEIGHT = 54;
const { locale } = useI18n();

const hours = Array.from({ length: TIMETABLE_END - TIMETABLE_START }, (_, i) => TIMETABLE_START + i);
const totalMinutes = (TIMETABLE_END - TIMETABLE_START) * 60;
const percentOf = (minutes: number) => ((minutes - TIMETABLE_START * 60) / totalMinutes) * 100;

const visibleDays = computed(() =>
   props.days.filter((day) => day.id !== 7 || props.sections.some((section) => section.schedule?.dayOfWeek === 7))
);

interface Block {
   section: ISection;
   start: number;
   end: number;
   lane: number;
   clash: boolean;
}

const layout = computed(() => {
   const byDay = new Map<number, Block[]>();
   for (const section of props.sections) {
      if (!section.schedule) continue;
      const list = byDay.get(section.schedule.dayOfWeek) ?? [];
      list.push({ section, start: toMinutes(section.schedule.startTime), end: toMinutes(section.schedule.endTime), lane: 0, clash: false });
      byDay.set(section.schedule.dayOfWeek, list);
   }
   for (const blocks of byDay.values()) {
      blocks.sort((a, b) => a.start - b.start || b.end - a.end);
      const laneEnds: number[] = [];
      for (const block of blocks) {
         const lane = laneEnds.findIndex((end) => end <= block.start);
         block.lane = lane === -1 ? laneEnds.length : lane;
         laneEnds[block.lane] = block.end;
      }
      // Two classes of the same year at the same time clash for its students
      if (props.view === "grade_level") {
         for (const block of blocks) {
            block.clash = blocks.some((other) => other !== block && other.start < block.end && block.start < other.end);
         }
      }
   }
   return byDay;
});

const blocksOf = (day: number) => layout.value.get(day) ?? [];
const lanesOf = (day: number) => blocksOf(day).reduce((max, block) => Math.max(max, block.lane + 1), 0);

const secondLine = (section: ISection) =>
   props.view === "teacher" ? nameOf(section.classroom, locale.value) : nameOf(section.teacher, locale.value);

const tooltipOf = (section: ISection) =>
   [
      subjectLabel(section.subject, locale.value),
      `${timeRange(section.schedule)}`,
      nameOf(section.teacher, locale.value),
      nameOf(section.classroom, locale.value),
   ].join("\n");

const dropDay = ref<number | null>(null);
const dropMinutes = ref<number | null>(null);

const minutesAt = (event: DragEvent): number => {
   const target = event.currentTarget as HTMLElement;
   const rect = target.getBoundingClientRect();
   const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
   const raw = TIMETABLE_START * 60 + ratio * totalMinutes;
   const snapped = Math.round(raw / SLOT_MINUTES) * SLOT_MINUTES;
   return Math.min(TIMETABLE_END * 60 - SLOT_MINUTES, Math.max(TIMETABLE_START * 60, snapped));
};

const onDragStart = (event: DragEvent, section: ISection) => {
   if (!props.editable || section.locked) return event.preventDefault();
   event.dataTransfer?.setData("text/plain", String(section.id));
   if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
};

const onDragOver = (event: DragEvent, day: number) => {
   if (!props.editable) return;
   dropDay.value = day;
   dropMinutes.value = minutesAt(event);
};

const onDrop = (event: DragEvent, day: number) => {
   const sectionId = Number(event.dataTransfer?.getData("text/plain"));
   const minutes = minutesAt(event);
   dropDay.value = null;
   dropMinutes.value = null;
   if (!props.editable || !sectionId) return;
   emit("drop", { sectionId, dayOfWeek: day, startTime: fromMinutes(minutes) });
};
</script>

<style scoped>
.day-row {
   background-image: repeating-linear-gradient(
      to right,
      #eef0f3 0,
      #eef0f3 1px,
      transparent 1px,
      transparent calc(100% / 24)
   );
}
</style>
