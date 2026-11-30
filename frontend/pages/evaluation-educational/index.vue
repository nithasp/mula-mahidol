<template>
   <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-[14px]">
      <StatCard v-for="card in cards" :key="card.key" :label="card.label" :value="card.value" :color="card.color"
         :active="filter.status === card.status" @select="filter.status = card.status" />
   </div>

   <div class="bg-white py-4 px-6 rounded-xl mb-[14px]">
      <div class="grid grid-cols-2 lg:grid-cols-6 gap-3 items-end">
         <Select :label="$t('academic_year')" :options="withAll(options.academicYears)" v-model="filter.academicYear" />
         <Select :label="$t('semester')" :options="withAll(options.semesters)" v-model="filter.semester" />
         <Select :label="$t('status_label')" :options="statusOptions" v-model="filter.status" />
         <Select v-if="auth.permissions.gradeAllSections" :label="$t('teacher')" :options="withAll(options.teachers)"
            v-model="filter.teacherId" searchable :searchablePlaceholder="$t('search')" />
         <Input :label="$t('search')" :placeholder="$t('search_subject')" v-model="filter.search"
            icon="i-heroicons-magnifying-glass-20-solid" @keyup="handleSearch" :class="auth.permissions.gradeAllSections ? '' : 'lg:col-span-2'" />
         <div class="content-end">
            <UButton @click="getEvaluationList" icon="i-heroicons-magnifying-glass" class="mr-[9px] border border-solid border-[#AD841F]" />
            <UButton @click="resetFilter" icon="i-heroicons-arrow-path"
               class="!bg-white [&_span]:!text-primaryy-500 border border-solid border-[#AD841F] hover:!bg-white" />
         </div>
      </div>
      <p v-if="!auth.permissions.gradeAllSections" class="text-xs text-grayy-75 mt-3">{{ $t("own_sections_only") }}</p>
   </div>

   <div class="bg-white overflow-hidden rounded-xl">
      <div class="flex items-center py-5 px-6 mb-1">
         <span class="text-sm text-grayy-75 mr-3.5">{{ $t("show") }}</span>
         <Select :options="limitRowTable" v-model="filter.limit" />
         <div class="flex items-center gap-1 font-kanit-medium text-sm py-1 px-2 ml-2">
            <span>{{ $t("of") }}</span><span>{{ paginationData.totalItems }}</span><span>{{ $t("items") }}</span>
         </div>
      </div>
      <UTable :rows="rows" :columns="columns" :loading="isLoading"
         :empty-state="{ icon: 'i-heroicons-clipboard-document-list', label: $t('no_data') }">
         <template #id-data="{ index }">
            <div class="text-center">{{ getNumCountPagination(index, filter.page, filter.limit) }}</div>
         </template>
         <template #subject-data="{ row }">
            <div class="min-w-[240px] whitespace-normal">
               <p class="text-[#152536]">{{ subjectLabel(row.section.subject, locale) }}</p>
               <p class="text-xs text-grayy-75">{{ nameOf(row.section.term, locale) }}</p>
            </div>
         </template>
         <template #classGroup-data="{ row }"><div class="text-center">{{ row.section.classGroup }}</div></template>
         <template #teacher-data="{ row }"><span class="whitespace-nowrap">{{ nameOf(row.section.teacher, locale) }}</span></template>
         <template #progress-data="{ row }">
            <div class="min-w-[150px]">
               <div class="flex justify-between text-xs text-grayy-75 mb-1">
                  <span>{{ $t("graded_of", { graded: row.graded, enrolled: row.enrolled }) }}</span>
                  <span>{{ row.enrolled ? Math.round((row.graded / row.enrolled) * 100) : 0 }}%</span>
               </div>
               <UProgress :value="row.graded" :max="Math.max(1, row.enrolled)" size="sm"
                  :color="row.graded === row.enrolled && row.enrolled ? 'green' : 'amber'" />
            </div>
         </template>
         <template #status-data="{ row }"><StatusBadge :status="row.status" /></template>
         <template #updatedAt-data="{ row }">
            <span class="whitespace-nowrap text-xs">{{ formatDateTime(row.updatedAt, locale) }}</span>
         </template>
         <template #actions-data="{ row }">
            <UButton size="xs" :label="actionLabel(row)" :icon="actionIcon(row)"
               @click="navigateTo(`/evaluation-educational/${row.id}`)" />
         </template>
      </UTable>
      <div class="flex justify-center px-6 py-3">
         <UPagination :prev-button="{ icon: 'i-heroicons-chevron-left-solid', color: 'gray' }"
            :next-button="{ icon: 'i-heroicons-chevron-right-solid', trailing: true, color: 'gray' }"
            v-model="filter.page" :total="paginationData.totalItems" :page-count="filter.limit" @update:modelValue="onPageChange" />
      </div>
   </div>
</template>

<script setup lang="ts">
import Input from "~/components/form/u-input.vue";
import Select from "~/components/form/u-select.vue";
import StatCard from "~/components/ui/statCard.vue";
import StatusBadge from "~/components/badge/statusBadge.vue";
import useEvaluationService from "~/core/services/evaluation";
import type { EvaluationStatus, IEvaluationFilter, IEvaluationListItem, IEvaluationSummary } from "~/core/interfaces/IEvaluation";
import { useAuthStore } from "~/stores/auth";

definePageMeta({ titleKey: "evaluation_menu" });

const { t, locale } = useI18n();
const auth = useAuthStore();
const evaluationService = useEvaluationService();
const { load, lookups, options, withAll } = useLookups();
const { showError } = useApiMessage();

const isLoading = ref(false);
const rows = ref<IEvaluationListItem[]>([]);
const summary = ref<IEvaluationSummary | null>(null);
const paginationData = ref({ totalItems: 0, totalPages: 0 });
const limitRowTable = [10, 20, 50].map((value) => ({ id: value, name: value }));

const emptyFilter = (): IEvaluationFilter => ({
   page: 1,
   limit: 10,
   academicYear: lookups.value?.currentTerm?.academicYear ?? "",
   semester: lookups.value?.currentTerm?.semester ?? "",
   status: "",
   teacherId: "",
   search: "",
});
const filter = ref<IEvaluationFilter>(emptyFilter());

const STATUS_COLORS: Record<EvaluationStatus | "all", string> = {
   all: "#1D4F91",
   not_started: "#98A2B3",
   draft: "#E76E31",
   submitted: "#561EF3",
   approved: "#0E9860",
   returned: "#F04438",
};

const cards = computed(() => [
   { key: "all", status: "" as const, label: t("all_sections"), value: summary.value?.total ?? "-", color: STATUS_COLORS.all },
   { key: "not_started", status: "not_started" as const, label: t("status.not_started"), value: summary.value?.notStarted ?? "-", color: STATUS_COLORS.not_started },
   { key: "draft", status: "draft" as const, label: t("status.draft"), value: summary.value?.draft ?? "-", color: STATUS_COLORS.draft },
   { key: "submitted", status: "submitted" as const, label: t("status.submitted"), value: summary.value?.submitted ?? "-", color: STATUS_COLORS.submitted },
   { key: "returned", status: "returned" as const, label: t("status.returned"), value: summary.value?.returned ?? "-", color: STATUS_COLORS.returned },
   { key: "approved", status: "approved" as const, label: t("status.approved"), value: summary.value?.approved ?? "-", color: STATUS_COLORS.approved },
]);

const statusOptions = computed(() => [
   { id: "", name: t("all") },
   ...(["not_started", "draft", "submitted", "returned", "approved"] as const).map((status) => ({ id: status, name: t(`status.${status}`) })),
]);

const columns = computed(() => [
   { key: "id", label: t("id"), class: "w-[60px] text-center" },
   { key: "subject", label: t("subject") },
   { key: "classGroup", label: t("class_group"), class: "text-center" },
   { key: "teacher", label: t("teacher") },
   { key: "progress", label: t("grading_progress") },
   { key: "status", label: t("status_label") },
   { key: "updatedAt", label: t("last_updated") },
   { key: "actions", label: t("action"), class: "text-center" },
]);

const actionLabel = (row: IEvaluationListItem) =>
   row.status === "submitted" && auth.permissions.reviewEvaluations
      ? t("review")
      : ["approved", "submitted"].includes(row.status)
        ? t("view")
        : t("enter_grades");

const actionIcon = (row: IEvaluationListItem) =>
   row.status === "submitted" && auth.permissions.reviewEvaluations
      ? "i-heroicons-check-badge"
      : ["approved", "submitted"].includes(row.status)
        ? "i-heroicons-eye"
        : "i-heroicons-pencil-square";

onMounted(async () => {
   await load();
   filter.value = emptyFilter();
   await Promise.all([getEvaluationList(), getSummary()]);
   ready.value = true;
});

const ready = ref(false);

watch(
   () => [filter.value.academicYear, filter.value.semester, filter.value.teacherId],
   () => {
      if (!ready.value) return;
      filter.value.page = 1;
      getEvaluationList();
      getSummary();
   }
);

watch(
   () => [filter.value.status, filter.value.limit],
   () => {
      if (!ready.value) return;
      filter.value.page = 1;
      getEvaluationList();
   }
);

const getEvaluationList = async () => {
   isLoading.value = true;
   const res = await evaluationService.getEvaluations(filter.value);
   isLoading.value = false;
   if (res.statusCode === 200) {
      rows.value = res.data.data;
      paginationData.value = { totalItems: res.data.totalItems, totalPages: res.data.totalPages };
   } else {
      showError(res);
   }
};

const getSummary = async () => {
   const res = await evaluationService.getSummary({
      academicYear: filter.value.academicYear,
      semester: filter.value.semester,
      teacherId: filter.value.teacherId,
   });
   if (res.statusCode === 200 && res.data) summary.value = res.data.evaluationSummary;
};

const handleSearch = debounce(() => {
   filter.value.page = 1;
   getEvaluationList();
}, 500);

const onPageChange = (page: number) => {
   filter.value.page = page;
   getEvaluationList();
};

const resetFilter = () => {
   const hadSearch = Boolean(filter.value.search);
   filter.value = emptyFilter();
   if (hadSearch) getEvaluationList();
};
</script>
