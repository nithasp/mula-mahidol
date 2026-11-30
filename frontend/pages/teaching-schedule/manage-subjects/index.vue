<template>
   <div id="filter-search" class="bg-white py-4 px-6 rounded-xl mb-[14px]">
      <div class="grid grid-cols-2 lg:grid-cols-6 gap-3">
         <Select :label="$t('academic_year')" :placeholder="$t('academic_year')" :options="withAll(options.academicYears)"
            v-model="filter.academicYear" />
         <Select :label="$t('semester')" :placeholder="$t('semester')" :options="withAll(options.semesters)"
            v-model="filter.semester" />
         <Select :label="$t('curriculum')" :placeholder="$t('curriculum')" :options="withAll(options.curricula)"
            v-model="filter.curriculumId" />
         <Select :label="$t('branch_or_field')" :placeholder="$t('branch_or_field')" :options="withAll(options.branches)"
            v-model="filter.branchId" />
         <Select :label="$t('grade_level')" :placeholder="$t('grade_level')" :options="withAll(options.gradeLevels)"
            v-model="filter.gradeLevel" />
         <Input :label="$t('search')" :placeholder="$t('search_subject')" v-model="filter.search"
            icon="i-heroicons-magnifying-glass-20-solid" @keyup="handleSearch" />
         <Select :label="$t('teacher')" :placeholder="$t('teacher')" :options="withAll(options.teachers)"
            v-model="filter.teacherId" searchable :searchablePlaceholder="$t('search')" class="lg:col-span-2" />
         <Select :label="$t('subject_group')" :placeholder="$t('subject_group')" :options="withAll(options.subjectGroups)"
            v-model="filter.subjectGroupId" class="lg:col-span-2" />
         <div class="content-end">
            <UButton @click="getSectionList" icon="i-heroicons-magnifying-glass"
               class="col-auto mr-[9px] border border-solid border-[#AD841F]" />
            <UButton @click="handleResetFilter" icon="i-heroicons-arrow-path"
               class="col-auto !bg-white [&_span]:!text-primaryy-500 border border-solid border-[#AD841F] hover:!bg-white" />
         </div>
      </div>
   </div>
   <div class="bg-white overflow-hidden rounded-xl">
      <div class="flex flex-wrap items-center justify-between gap-3 py-5 px-6 mb-1">
         <div class="flex items-center">
            <span class="text-sm text-grayy-75 mr-3.5">{{ $t("show") }}</span>
            <Select :options="limitRowTable" v-model="filter.limit" />
            <div class="flex items-center gap-1 font-kanit-medium rounded-full text-sm py-1 px-2 ml-2">
               <span>{{ $t("of") }}</span>
               <span>{{ paginationData.totalItems }}</span>
               <span>{{ $t("items") }}</span>
            </div>
         </div>
         <div class="flex items-center gap-2">
            <UButton icon="i-heroicons-arrow-down-tray" :label="$t('export')" :loading="isExporting" @click="handleExport"
               class="!bg-white [&_span]:!text-primaryy-500 border border-solid border-[#AD841F] hover:!bg-[#FBF6EA]" />
            <UButton v-if="auth.permissions.manageSections" icon="i-heroicons-plus" :label="$t('add_subject')"
               @click="navigateTo('/teaching-schedule/manage-subjects/add')" />
         </div>
      </div>
      <UTable :rows="sectionList" :loading="isLoading" :empty-state="{ icon: 'i-heroicons-circle-stack-20-solid', label: $t('no_data') }"
         :columns="columns">
         <template #id-data="{ index }">
            <div class="text-center">
               {{ getNumCountPagination(index, filter.page, filter.limit) }}
            </div>
         </template>
         <template #subject-data="{ row }">
            <div class="flex items-center gap-1.5 min-w-[220px] whitespace-normal">
               <UIcon v-if="row.locked" name="i-heroicons-lock-closed-20-solid" class="w-4 h-4 text-grayy-75 shrink-0"
                  :title="$t('locked_hint')" />
               <span>{{ subjectLabel(row.subject, locale) }}</span>
            </div>
         </template>
         <template #credits-data="{ row }">{{ creditsLabel(row.subject) }}</template>
         <template #classGroup-data="{ row }">
            <div class="text-center">{{ row.classGroup }}</div>
         </template>
         <template #gradeLevel-data="{ row }">
            <div v-for="level in row.gradeLevels" :key="level" class="whitespace-nowrap">{{ gradeLevelLabel(level, locale) }}</div>
         </template>
         <template #day-data="{ row }">
            <span v-if="row.schedule">{{ dayName(row.schedule.dayOfWeek) }}</span>
            <Badge v-else type="orange" :label="$t('not_scheduled')" />
         </template>
         <template #time-data="{ row }">
            <span class="whitespace-nowrap">{{ timeRange(row.schedule) }}</span>
         </template>
         <template #studentsCount-data="{ row }">
            <div class="text-center">{{ row.studentsCount }}</div>
         </template>
         <template #classroom-data="{ row }">
            <span class="whitespace-nowrap">{{ nameOf(row.classroom, locale) }}</span>
         </template>
         <template #teacher-data="{ row }">
            <span class="whitespace-nowrap">{{ nameOf(row.teacher, locale) }}</span>
         </template>
         <template #subjectGroup-data="{ row }">
            <span class="inline-flex items-center gap-1.5 whitespace-nowrap">
               <span class="w-2 h-2 rounded-full" :style="{ background: row.subjectGroup.color }"></span>
               {{ nameOf(row.subjectGroup, locale) }}
            </span>
         </template>
         <template #note-data="{ row }">
            <span class="block max-w-[180px] truncate" :title="row.note || ''">{{ row.note || "-" }}</span>
         </template>
         <template #actions-data="{ row }">
            <div class="text-center">
               <UDropdown :items="getMenuTable(row)">
                  <NuxtIcon name="menu-dots-vertical" size="lg" color="text-[#374957]" />
               </UDropdown>
            </div>
         </template>
      </UTable>
      <div class="flex justify-center px-6 py-3">
         <UPagination :prev-button="{ icon: 'i-heroicons-chevron-left-solid', color: 'gray' }"
            :next-button="{ icon: 'i-heroicons-chevron-right-solid', trailing: true, color: 'gray' }"
            v-model="filter.page" :total="paginationData.totalItems" :page-count="filter.limit"
            @update:modelValue="onPageChange" />
      </div>
   </div>
   <DialogConfirm :title="$t('delete_subject_title')" :desc="deleteDescription" icon="danger" colorConfirm="red"
      :labelCancel="$t('cancel')" :labelConfirm="$t('delete')" :isDialogOpen="deleteTarget !== null"
      :dialogCancel="() => (deleteTarget = null)" :dialogConfirm="confirmDelete" />
   <Loading v-if="isDeleting" />
</template>

<script setup lang="ts">
import Input from "~/components/form/u-input.vue";
import Select from "~/components/form/u-select.vue";
import Loading from "~/components/loading.vue";
import Badge from "~/components/badge/badge.vue";
import DialogConfirm from "~/components/dialog/confirm.vue";
import NuxtIcon from "~/components/ui/nuxtIcon.vue";
import EditIcon from "~/assets/icons/fi-rs-edit.svg";
import ViewIcon from "~/assets/icons/fi-rs-eye.svg";
import DeleteIcon from "~/assets/icons/fi-rs-trash.svg";
import useSectionService from "~/core/services/section";
import type { ISection, ISectionFilter } from "~/core/interfaces/ISection";
import { useAuthStore } from "~/stores/auth";

definePageMeta({ titleKey: "manage_subjects" });

const sectionService = useSectionService();
const auth = useAuthStore();
const { t, locale } = useI18n();
const { load, lookups, options, withAll } = useLookups();
const { showError, showSuccess } = useApiMessage();

const isLoading = ref<boolean>(false);
const isExporting = ref<boolean>(false);
const isDeleting = ref<boolean>(false);
const sectionList = ref<ISection[]>([]);
const deleteTarget = ref<ISection | null>(null);

const emptyFilter = (): ISectionFilter => ({
   limit: 10,
   page: 1,
   academicYear: lookups.value?.currentTerm?.academicYear ?? "",
   semester: lookups.value?.currentTerm?.semester ?? "",
   curriculumId: "",
   branchId: "",
   gradeLevel: "",
   teacherId: "",
   subjectGroupId: "",
   search: "",
});
const filter = ref<ISectionFilter>(emptyFilter());
const paginationData = ref({ totalItems: 0, totalPages: 0 });
const limitRowTable = ref([
   { id: 10, name: 10 },
   { id: 20, name: 20 },
   { id: 50, name: 50 },
   { id: 100, name: 100 },
]);

const columns = computed(() => [
   { key: "id", label: t("id"), class: "w-[60px] text-center" },
   { key: "subject", label: t("subject") },
   { key: "credits", label: t("credits") },
   { key: "classGroup", label: t("class_group"), class: "text-center" },
   { key: "gradeLevel", label: t("grade_level") },
   { key: "day", label: t("day") },
   { key: "time", label: t("time") },
   { key: "studentsCount", label: t("students_count"), class: "text-center" },
   { key: "classroom", label: t("classroom") },
   { key: "teacher", label: t("teacher") },
   { key: "subjectGroup", label: t("subject_group") },
   { key: "note", label: t("note") },
   { key: "actions", label: t("action"), sortable: false, class: "text-center" },
]);

const dayName = (day: number) => options.value.days.find((option) => option.id === day)?.name ?? "-";

const deleteDescription = computed(() =>
   deleteTarget.value
      ? t("delete_subject_desc", { subject: subjectLabel(deleteTarget.value.subject, locale.value), group: deleteTarget.value.classGroup })
      : ""
);

onMounted(async () => {
   await load();
   filter.value = emptyFilter();
   await getSectionList();
});

watch(
   () => ({
      limit: filter.value.limit,
      academicYear: filter.value.academicYear,
      semester: filter.value.semester,
      curriculumId: filter.value.curriculumId,
      branchId: filter.value.branchId,
      gradeLevel: filter.value.gradeLevel,
      teacherId: filter.value.teacherId,
      subjectGroupId: filter.value.subjectGroupId,
   }),
   (newValue, oldValue) => {
      if (JSON.stringify(newValue) === JSON.stringify(oldValue)) return;
      filter.value.page = 1;
      getSectionList();
   }
);

const handleResetFilter = () => {
   const hadSearch = Boolean(filter.value.search);
   filter.value = emptyFilter();
   if (hadSearch) getSectionList();
};

const getSectionList = async () => {
   isLoading.value = true;
   try {
      const res = await sectionService.getSections(filter.value);
      if (res.statusCode === 200) {
         sectionList.value = res.data.data;
         paginationData.value.totalItems = res.data.totalItems;
         paginationData.value.totalPages = res.data.totalPages;
      } else {
         showError(res);
      }
   } finally {
      isLoading.value = false;
   }
};

const handleSearch = debounce(() => {
   filter.value.page = 1;
   getSectionList();
}, 500);

const onPageChange = (newPage: number) => {
   filter.value.page = newPage;
   getSectionList();
};

const handleExport = async () => {
   isExporting.value = true;
   const { page: _page, limit: _limit, ...rest } = filter.value;
   const res = await sectionService.exportSections({ ...rest, lang: locale.value });
   isExporting.value = false;
   if (res.statusCode !== 200) showError(res);
};

const confirmDelete = async () => {
   const target = deleteTarget.value;
   if (!target) return;
   deleteTarget.value = null;
   isDeleting.value = true;
   const res = await sectionService.deleteSection(target.id);
   isDeleting.value = false;
   if (res.statusCode === 200) {
      showSuccess(t("deleted_success"));
      if (sectionList.value.length === 1 && filter.value.page > 1) filter.value.page -= 1;
      await getSectionList();
   } else {
      showError(res);
   }
};

const getMenuTable = (row: ISection) => {
   const items = [
      {
         label: t("view"),
         avatar: { src: ViewIcon },
         click: () => navigateTo(`/teaching-schedule/manage-subjects/view?id=${row.id}`),
      },
   ];
   if (auth.permissions.manageSections && !row.locked) {
      items.push(
         {
            label: t("edit"),
            avatar: { src: EditIcon },
            click: () => navigateTo(`/teaching-schedule/manage-subjects/edit?id=${row.id}`),
         },
         {
            label: t("delete"),
            avatar: { src: DeleteIcon },
            click: () => {
               deleteTarget.value = row;
            },
         }
      );
   }
   return [items];
};
</script>
