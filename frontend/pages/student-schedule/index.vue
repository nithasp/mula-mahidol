<template>
   <main class="min-h-screen bg-white pb-16">
      <div class="max-w-[1320px] mx-auto px-4">
         <div class="flex items-center justify-between pt-8">
            <button type="button" class="rounded-full bg-primaryy-500 hover:bg-[#8a6e2b] text-white pl-3 pr-4 py-1.5 flex items-center gap-1 text-sm font-kanit-semibold transition-colors"
               @click="goBack">
               <UIcon name="i-heroicons-chevron-left-20-solid" class="w-5 h-5" /> {{ $t("back") }}
            </button>
            <ToggleLanguage />
         </div>
         <img :src="MulaLogo" alt="Mahidol University, Faculty of Liberal Arts" class="mx-auto -mt-2 w-[230px] sm:w-[270px]" />

         <section class="relative mt-10 rounded-[40px] overflow-hidden h-[190px] sm:h-[210px] bg-gradient-to-r from-[#C8F3FF] via-[#D7E8FF] to-[#E3DDFF]">
            <UIcon name="i-heroicons-clock" class="absolute left-[4%] top-[22%] w-12 h-12 text-[#1D4F91]/25" />
            <UIcon name="i-heroicons-paper-clip" class="absolute left-[9%] top-[12%] w-8 h-8 text-[#1D4F91]/20 rotate-12" />
            <UIcon name="i-heroicons-light-bulb" class="absolute left-[50%] top-[10%] w-14 h-14 text-[#1D4F91]/15" />
            <UIcon name="i-heroicons-paper-clip" class="absolute left-[60%] bottom-[18%] w-9 h-9 text-[#1D4F91]/20 -rotate-12" />
            <div class="absolute left-[13%] top-1/2 -translate-y-1/2">
               <p class="font-kanit-bold text-[#1D4F91] text-[48px] sm:text-[72px] leading-none">{{ $t("banner_title") }}</p>
               <p class="font-kanit-semibold text-[#1D4F91] text-[34px] sm:text-[48px] leading-tight">{{ $t("banner_subtitle") }}</p>
            </div>
            <div class="hidden md:block absolute right-[6%] bottom-0 w-[340px] h-full">
               <div class="absolute bottom-0 left-6 right-0 h-5 rounded-t-md bg-[#F97316]"></div>
               <div class="absolute bottom-5 left-12 right-6 h-6 rounded-t-md bg-[#FDE7C8]"></div>
               <div class="absolute bottom-11 left-4 right-10 h-7 rounded-t-md bg-[#2563EB]"></div>
               <div class="absolute bottom-[4.5rem] left-14 right-2 h-6 rounded-t-md bg-[#FFF4E0]"></div>
               <div class="absolute bottom-[6rem] left-8 right-16 h-7 rounded-t-md bg-[#93C5FD]"></div>
               <UIcon name="i-heroicons-academic-cap-solid" class="absolute right-10 top-3 w-24 h-24 text-[#1E3A8A]" />
               <UIcon name="i-heroicons-book-open-solid" class="absolute left-20 top-8 w-14 h-14 text-[#F59E0B]" />
            </div>
         </section>

         <h2 class="text-center text-[#017DEB] text-[22px] sm:text-[26px] font-kanit-medium mt-10">{{ pageTitle }}</h2>
         <p class="text-center text-lg text-[#152536]">{{ pageSubtitle }}</p>

         <section class="mt-5 rounded-xl bg-[#0A78E2] px-6 lg:px-20 py-4 grid grid-cols-2 lg:grid-cols-5 gap-4 [&_label]:!text-white">
            <Select :label="$t('academic_year')" :options="options.academicYears" v-model="filter.academicYear" />
            <Select :label="$t('semester')" :options="options.semesters" v-model="filter.semester" />
            <Select :label="$t('branch_or_field')" :options="withAll(options.branches)" v-model="filter.branchId" />
            <Select :label="$t('curriculum')" :options="withAll(options.curricula)" v-model="filter.curriculumId" />
            <Select :label="$t('grade_level')" :options="withAll(options.gradeLevels)" v-model="filter.gradeLevel" />
         </section>

         <section class="mt-3 rounded-xl border border-[#E4E7EC] p-4 sm:p-6">
            <div class="flex flex-wrap items-end justify-center gap-3">
               <Input :label="$t('search_code_name')" :placeholder="$t('search_code_name')" v-model="filter.search"
                  icon="i-heroicons-magnifying-glass-20-solid" class="w-full sm:w-[240px]" @keyup="handleSearch" />
               <Select :label="$t('teacher')" :placeholder="$t('teacher')" :options="withAll(options.teachers)" v-model="filter.teacherId"
                  searchable :searchablePlaceholder="$t('search')" class="w-full sm:w-[200px]" />
               <Select :label="$t('subject_group')" :placeholder="$t('subject_group')" :options="withAll(options.subjectGroups)"
                  v-model="filter.subjectGroupId" class="w-full sm:w-[200px]" />
               <div class="flex gap-2">
                  <UButton icon="i-heroicons-magnifying-glass" @click="getSchedule" />
                  <UButton icon="i-heroicons-arrow-path" @click="resetFilter"
                     class="!bg-white [&_span]:!text-primaryy-500 border border-solid border-[#AD841F] hover:!bg-white" />
               </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3 mt-6 mb-3">
               <div class="flex items-center">
                  <template v-if="mode === 'table'">
                     <span class="text-sm text-grayy-75 mr-3.5">{{ $t("show") }}</span>
                     <Select :options="limitRowTable" v-model="filter.limit" />
                  </template>
                  <div class="flex items-center gap-1 font-kanit-medium text-sm py-1 px-2 ml-2">
                     <span>{{ $t("of") }}</span><span>{{ totalItems }}</span><span>{{ $t("items") }}</span>
                  </div>
               </div>
               <div class="flex items-center gap-2">
                  <div class="flex rounded-lg border border-[#D0D5DD] overflow-hidden text-sm">
                     <button v-for="item in modes" :key="item.id" type="button" @click="mode = item.id"
                        :class="['px-3 py-1.5 flex items-center gap-1', mode === item.id ? 'bg-primaryy-500 text-white' : 'text-grayy-400 hover:bg-grayy-50']">
                        <UIcon :name="item.icon" class="w-4 h-4" />{{ item.name }}
                     </button>
                  </div>
                  <UButton icon="i-heroicons-arrow-down-tray" :label="$t('export')" :loading="isExporting" @click="exportSchedule" />
               </div>
            </div>

            <UTable v-if="mode === 'table'" :rows="rows" :columns="columns" :loading="isLoading"
               :empty-state="{ icon: 'i-heroicons-calendar', label: $t('no_classes') }">
               <template #id-data="{ index }"><div class="text-center">{{ getNumCountPagination(index, filter.page, filter.limit) }}</div></template>
               <template #subject-data="{ row }"><div class="min-w-[260px] whitespace-normal">{{ subjectLabel(row.subject, locale) }}</div></template>
               <template #credits-data="{ row }">
                  <span class="whitespace-nowrap">{{ row.subject.credits }} <span class="ml-3">{{ row.subject.creditPattern }}</span></span>
               </template>
               <template #classGroup-data="{ row }"><div class="text-center">{{ row.classGroup }}</div></template>
               <template #gradeLevel-data="{ row }">
                  <div v-for="level in row.gradeLevels" :key="level" class="whitespace-nowrap text-center">{{ gradeLevelLabel(level, locale) }}</div>
               </template>
               <template #day-data="{ row }"><div class="text-center whitespace-nowrap">{{ dayName(row.schedule?.dayOfWeek) }}</div></template>
               <template #time-data="{ row }"><div class="text-center whitespace-nowrap">{{ timeRange(row.schedule) }}</div></template>
               <template #studentsCount-data="{ row }"><div class="text-center">{{ row.studentsCount }}</div></template>
               <template #classroom-data="{ row }"><div class="text-center whitespace-nowrap">{{ nameOf(row.classroom, locale) }}</div></template>
               <template #teacher-data="{ row }"><span class="whitespace-nowrap">{{ nameOf(row.teacher, locale) }}</span></template>
            </UTable>
            <div v-else class="relative">
               <TimetableGrid :sections="rows" :days="options.days" view="grade_level" :editable="false" @select="() => undefined" />
               <p class="text-xs text-grayy-75 mt-2 flex items-center gap-1.5">
                  <UIcon name="i-heroicons-exclamation-triangle-20-solid" class="w-4 h-4 text-error-500" /> {{ $t("student_clash_hint") }}
               </p>
            </div>

            <div v-if="mode === 'table'" class="flex justify-center pt-4">
               <UPagination :prev-button="{ icon: 'i-heroicons-chevron-left-solid', color: 'gray' }"
                  :next-button="{ icon: 'i-heroicons-chevron-right-solid', trailing: true, color: 'gray' }"
                  v-model="filter.page" :total="totalItems" :page-count="filter.limit" @update:modelValue="onPageChange" />
            </div>
         </section>
      </div>
   </main>
</template>

<script setup lang="ts">
import MulaLogo from "~/assets/images/login/mula-logo.png";
import ToggleLanguage from "~/components/ui/toggleLanguage.vue";
import Input from "~/components/form/u-input.vue";
import Select from "~/components/form/u-select.vue";
import TimetableGrid from "~/components/schedule/timetableGrid.vue";
import useSectionService from "~/core/services/section";
import { LANDING_PAGE } from "~/core/constants";
import type { ISection, ISectionFilter } from "~/core/interfaces/ISection";

definePageMeta({ layout: false });

const router = useRouter();
const { t, locale } = useI18n();
const sectionService = useSectionService();
const { load, lookups, options, withAll } = useLookups();
const { showError } = useApiMessage();

const rows = ref<ISection[]>([]);
const totalItems = ref(0);
const isLoading = ref(false);
const isExporting = ref(false);
const mode = ref<"table" | "timetable">("table");
const limitRowTable = [10, 20, 50].map((value) => ({ id: value, name: value }));

const modes = computed(() => [
   { id: "table" as const, name: t("table_view"), icon: "i-heroicons-table-cells" },
   { id: "timetable" as const, name: t("timetable_view"), icon: "i-heroicons-calendar-days" },
]);

const defaults = (): ISectionFilter => ({
   page: 1,
   limit: 10,
   academicYear: lookups.value?.currentTerm?.academicYear ?? "",
   semester: lookups.value?.currentTerm?.semester ?? "",
   branchId: lookups.value?.branches[0]?.id ?? "",
   curriculumId: lookups.value?.curricula[0]?.id ?? "",
   gradeLevel: 1,
   teacherId: "",
   subjectGroupId: "",
   search: "",
});
const filter = ref<ISectionFilter>(defaults());

const columns = computed(() => [
   { key: "id", label: t("id"), class: "w-[60px] text-center" },
   { key: "subject", label: t("subject"), class: "text-center" },
   { key: "credits", label: t("credits") },
   { key: "classGroup", label: t("class_group"), class: "text-center" },
   { key: "gradeLevel", label: t("grade_level"), class: "text-center" },
   { key: "day", label: t("day"), class: "text-center" },
   { key: "time", label: t("time"), class: "text-center" },
   { key: "studentsCount", label: t("students_count"), class: "text-center" },
   { key: "classroom", label: t("classroom"), class: "text-center" },
   { key: "teacher", label: t("teacher") },
]);

const dayName = (day?: number) => options.value.days.find((option) => option.id === day)?.name ?? "-";

const pageTitle = computed(() => {
   const branch = lookups.value?.branches.find((item) => item.id === filter.value.branchId);
   return t("student_schedule_title", { branch: branch ? nameOf(branch, locale.value) : t("all_categories") });
});

const pageSubtitle = computed(() => {
   const semester = lookups.value?.semesters.find((item) => item.value === filter.value.semester);
   return t("student_schedule_subtitle", {
      level: filter.value.gradeLevel ? gradeLevelLabel(Number(filter.value.gradeLevel), locale.value) : t("all_years"),
      semester: semester ? nameOf(semester, locale.value) : "",
      year: filter.value.academicYear || "-",
   });
});

const query = () => {
   const timetable = mode.value === "timetable";
   return { ...filter.value, page: timetable ? 1 : filter.value.page, limit: timetable ? 100 : filter.value.limit, scheduled: true, sort: "schedule" };
};

const getSchedule = async () => {
   isLoading.value = true;
   const res = await sectionService.getSections(query());
   isLoading.value = false;
   if (res.statusCode === 200) {
      rows.value = res.data.data;
      totalItems.value = res.data.totalItems;
   } else {
      showError(res);
   }
};

const ready = ref(false);

onMounted(async () => {
   await load();
   filter.value = defaults();
   await getSchedule();
   ready.value = true;
});

watch(
   () => JSON.stringify({ ...filter.value, page: 0, search: "" }) + mode.value,
   () => {
      if (!ready.value) return;
      filter.value.page = 1;
      getSchedule();
   }
);

const handleSearch = debounce(() => {
   filter.value.page = 1;
   getSchedule();
}, 500);

const onPageChange = (page: number) => {
   filter.value.page = page;
   getSchedule();
};

const resetFilter = () => {
   const hadSearch = Boolean(filter.value.search);
   filter.value = defaults();
   if (hadSearch) getSchedule();
};

const exportSchedule = async () => {
   isExporting.value = true;
   const { page: _page, limit: _limit, ...rest } = query();
   const res = await sectionService.exportSections({ ...rest, lang: locale.value });
   isExporting.value = false;
   if (res.statusCode !== 200) showError(res);
};

const goBack = () => {
   if (window.history.state?.back) router.back();
   else navigateTo(LANDING_PAGE);
};
</script>
