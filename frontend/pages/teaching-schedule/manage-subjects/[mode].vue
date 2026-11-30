<template>
   <div id="teaching-schedule-form" class="bg-white rounded-xl">
      <div class="flex flex-wrap items-center justify-between gap-3 p-6">
         <div class="flex items-center gap-3">
            <img :src="BrowserVariant" />
            <h1 class="font-kanit-medium text-[20px] text-[#333333]">{{ $t(`form_title.${mode}`) }}</h1>
            <StatusBadge v-if="section" :status="section.evaluationStatus" />
         </div>
         <UButton v-if="mode === 'view' && canEdit" icon="i-heroicons-pencil-square" :label="$t('edit')"
            @click="navigateTo(`/teaching-schedule/manage-subjects/edit?id=${section?.id}`)" />
      </div>
      <UDivider class="mb-1" />
      <div v-if="section?.locked" class="mx-6 mt-5 rounded-lg bg-[#FEF3F2] text-[#B42318] text-sm px-4 py-3 flex items-center gap-2">
         <UIcon name="i-heroicons-lock-closed-20-solid" class="w-5 h-5" /> {{ $t("locked_hint") }}
      </div>
      <SkeletonForm v-if="isPageLoading" :count="6" class="p-6" />
      <UForm v-else :schema="schema" :state="formGroup" @submit="onSubmit" class="p-6">
         <div class="border rounded-xl border-solid border-[#D0D5DD] p-8">
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-4 mt-4">
               <div class="grid grid-cols-[130px_1fr] items-start gap-4">
                  <div class="h-9 flex items-center">
                     <p class="leading-5">
                        <span>{{ $t("subject_name") }}</span>
                        <span class="text-red-400">*</span>
                        <span>:</span>
                     </p>
                  </div>
                  <Select :placeholder="$t('subject_name')" name="subjectId" :options="options.subjects" v-model="formGroup.subjectId"
                     searchable :searchablePlaceholder="$t('search_subject')" :disabled="readOnly" class="w-full" />
               </div>
               <div class="grid grid-cols-[130px_1fr] items-start gap-4">
                  <div class="h-9 flex items-center">
                     <p class="leading-5">
                        <span>{{ $t("credit_units") }}</span>
                        <span>:</span>
                     </p>
                  </div>
                  <Input :placeholder="$t('credit_units')" :modelValue="selectedSubject ? creditsLabel(selectedSubject) : ''" class="w-full" disabled />
               </div>
               <div class="grid grid-cols-[130px_1fr] items-start gap-4">
                  <div class="h-9 flex items-center">
                     <p class="leading-5">
                        <span>{{ $t("academic_year") }}</span>
                        <span>:</span>
                     </p>
                  </div>
                  <Input :placeholder="$t('academic_year')" :modelValue="selectedTerm ? String(selectedTerm.academicYear) : ''" class="w-full" disabled />
               </div>
               <div class="grid grid-cols-[130px_1fr] items-start gap-4">
                  <div class="h-9 flex items-center">
                     <p class="leading-5">
                        <span>{{ $t("semester") }}</span>
                        <span class="text-red-400">*</span>
                        <span>:</span>
                     </p>
                  </div>
                  <Select :placeholder="$t('semester')" name="termId" :options="options.terms" v-model="formGroup.termId"
                     :disabled="readOnly" class="w-full" />
               </div>
               <div class="grid grid-cols-[130px_1fr] items-start gap-4">
                  <div class="h-9 flex items-center">
                     <p class="leading-5">
                        <span>{{ $t("curriculum") }}</span>
                        <span>:</span>
                     </p>
                  </div>
                  <Input :placeholder="$t('curriculum')" :modelValue="selectedSubject ? nameOf(selectedSubject.curriculum, locale) : ''" class="w-full" disabled />
               </div>
               <div class="grid grid-cols-[130px_1fr] items-start gap-4">
                  <div class="h-9 flex items-center">
                     <p class="leading-5">
                        <span>{{ $t("subject_group") }}</span>
                        <span>:</span>
                     </p>
                  </div>
                  <Select :placeholder="$t('subject_group')" name="subjectGroupId" :options="options.subjectGroups"
                     v-model="formGroup.subjectGroupId" :disabled="readOnly" class="w-full" />
               </div>
               <div class="grid grid-cols-[130px_1fr] items-start gap-4">
                  <div class="h-9 flex items-center">
                     <p class="leading-5">
                        <span>{{ $t("grade_level") }}</span>
                        <span class="text-red-400">*</span>
                        <span>:</span>
                     </p>
                  </div>
                  <Select :placeholder="$t('grade_level')" name="gradeLevels" :options="options.gradeLevels" v-model="formGroup.gradeLevels"
                     multiple :disabled="readOnly" class="w-full" />
               </div>
               <div class="grid grid-cols-[130px_1fr] items-start gap-4">
                  <div class="h-9 flex items-center">
                     <p class="leading-5">
                        <span>{{ $t("class_group") }}</span>
                        <span>:</span>
                     </p>
                  </div>
                  <div class="grid grid-cols-[1fr_auto] gap-3 items-center">
                     <Select :placeholder="formGroup.autoClassGroup ? $t('auto') : $t('class_group')" name="classGroup"
                        :options="classGroupOptions" v-model="formGroup.classGroup" :disabled="readOnly || formGroup.autoClassGroup" class="w-full" />
                     <div class="max-w-[190px]">
                        <Checkbox v-model="formGroup.autoClassGroup" :label="$t('follow_class_group')" :subLabel="$t('follow_class_group_hint')"
                           :disabled="readOnly" />
                     </div>
                  </div>
               </div>
               <div class="grid grid-cols-[130px_1fr] items-start gap-4">
                  <div class="h-9 flex items-center">
                     <p class="leading-5">
                        <span>{{ $t("students_count") }}</span>
                        <span class="text-red-400">*</span>
                        <span>:</span>
                     </p>
                  </div>
                  <Input :placeholder="$t('students_count')" name="studentsCount" v-model="formGroup.studentsCount" class="w-full" type="number"
                     :disabled="readOnly" />
               </div>
               <div class="grid grid-cols-[130px_1fr] items-start gap-4">
                  <div class="h-9 flex items-center">
                     <p class="leading-5">
                        <span>{{ $t("classroom") }}</span>
                        <span class="text-red-400">*</span>
                        <span>:</span>
                     </p>
                  </div>
                  <div>
                     <Select :placeholder="$t('classroom')" name="classroomId" :options="options.classrooms" v-model="formGroup.classroomId"
                        searchable :searchablePlaceholder="$t('search')" :disabled="readOnly" class="w-full" />
                     <p v-if="selectedClassroom" class="text-xs text-grayy-75 mt-1">
                        {{ $t("room_capacity", { capacity: selectedClassroom.capacity }) }} · {{ nameOf({ nameTh: selectedClassroom.buildingTh, nameEn: selectedClassroom.buildingEn }, locale) }}
                     </p>
                  </div>
               </div>
               <div class="grid grid-cols-[130px_1fr] items-start gap-4">
                  <div class="h-9 flex items-center">
                     <p class="leading-5">
                        <span>{{ $t("teacher_name") }}</span>
                        <span class="text-red-400">*</span>
                        <span>:</span>
                     </p>
                  </div>
                  <Select :placeholder="$t('teacher_name')" name="teacherId" :options="options.teachers" v-model="formGroup.teacherId"
                     searchable :searchablePlaceholder="$t('search')" :disabled="readOnly" class="w-full" />
               </div>
               <div class="grid grid-cols-[130px_1fr] items-start gap-4">
                  <div class="h-9 flex items-center">
                     <p class="leading-5">
                        <span>{{ $t("weekly_hours") }}</span>
                        <span class="text-red-400">*</span>
                        <span>:</span>
                     </p>
                  </div>
                  <Input :placeholder="$t('weekly_hours')" name="weeklyHours" v-model="formGroup.weeklyHours" class="w-full" type="number"
                     :disabled="readOnly" />
               </div>
               <div class="grid grid-cols-[130px_1fr] items-start gap-4 lg:col-span-2">
                  <div class="h-9 flex items-center">
                     <p class="leading-5">
                        <span>{{ $t("note") }}</span>
                        <span>:</span>
                     </p>
                  </div>
                  <Input :placeholder="$t('note')" name="note" v-model="formGroup.note" class="w-full" :disabled="readOnly" />
               </div>
            </div>

            <div v-if="section" class="mt-6 rounded-lg bg-[#F5F8FC] px-4 py-3 text-sm flex flex-wrap items-center justify-between gap-2">
               <div class="flex flex-wrap items-center gap-x-6 gap-y-1">
                  <span class="font-kanit-medium">{{ $t("teaching_schedule") }}:</span>
                  <span v-if="section.schedule">
                     {{ options.days.find((day) => day.id === section.schedule.dayOfWeek)?.name }} {{ timeRange(section.schedule) }}
                     · {{ nameOf(section.classroom, locale) }}
                  </span>
                  <Badge v-else type="orange" :label="$t('not_scheduled')" />
                  <span>{{ $t("enrolled_students", { count: section.enrolledCount }) }}</span>
               </div>
               <div class="flex gap-2">
                  <UButton size="xs" icon="i-heroicons-calendar-days" :label="$t('open_schedule')"
                     class="!bg-white [&_span]:!text-primaryy-500 border border-primaryy-500 hover:!bg-[#FBF6EA]"
                     @click="navigateTo(`/teaching-schedule/schedule?view=teacher&teacherId=${section.teacher.id}`)" />
                  <UButton v-if="section.evaluationId" size="xs" icon="i-heroicons-clipboard-document-check" :label="$t('open_grading')"
                     class="!bg-white [&_span]:!text-primaryy-500 border border-primaryy-500 hover:!bg-[#FBF6EA]"
                     @click="navigateTo(`/evaluation-educational/${section.evaluationId}`)" />
               </div>
            </div>

            <div class="text-right mt-4">
               <UButton
                  class="mx-2 min-w-[67px] h-[36px] justify-center !bg-white [&_span]:!text-grayy-400 border border-grayy-100 hover:!bg-grayy-50"
                  size="md"
                  :label="readOnly ? $t('back') : $t('cancel')"
                  @click="navigateTo(`/teaching-schedule/manage-subjects`)"
               />
               <UButton v-if="!readOnly" class="border border-grayy-100 min-w-[67px] h-[36px] justify-center text-white" size="md" color="white"
                  :label="$t('save')" type="submit" />
            </div>
         </div>
      </UForm>
   </div>
   <DialogConfirm
      :icon="dialogConfirmProps.icon"
      :title="dialogConfirmProps.title"
      :desc="dialogConfirmProps.desc"
      :colorConfirm="dialogConfirmProps.colorConfirm"
      :labelCancel="$t('cancel')"
      :labelConfirm="$t('confirm')"
      :isDialogOpen="isDialogConfirmOpen"
      :dialogCancel="dialogConfirmCancel"
      :dialogConfirm="dialogConfirmSubmit"
   />
   <DialogAlert
      :title="dialogAlertProps.title"
      :desc="dialogAlertProps.desc"
      :type="dialogAlertProps.type"
      :isOpen="isDialogAlertOpen"
      :setDialog="handleCloseDialogAlert"
      :btnName="$t('close')"
   />
   <Loading v-if="isLoading" />
</template>

<script setup lang="ts">
import Input from "~/components/form/u-input.vue";
import Checkbox from "~/components/form/checkbox.vue";
import Select from "~/components/form/u-select.vue";
import Loading from "~/components/loading.vue";
import Badge from "~/components/badge/badge.vue";
import StatusBadge from "~/components/badge/statusBadge.vue";
import SkeletonForm from "~/components/ui/skeleton/form.vue";
import DialogConfirm from "~/components/dialog/confirm.vue";
import DialogAlert from "~/components/dialog/alert.vue";
import BrowserVariant from "~/assets/icons/fi-rs-browser-variant.svg";
import useSectionService from "~/core/services/section";
import type { ISection, ISectionRequest } from "~/core/interfaces/ISection";
import { useAuthStore } from "~/stores/auth";
import { z } from "zod";

definePageMeta({ titleKey: "manage_subjects" });

const route = useRoute();
const { t, locale } = useI18n();
const auth = useAuthStore();
const sectionService = useSectionService();
const { load, lookups, options } = useLookups();
const { showError } = useApiMessage();

const mode = computed(() => (["add", "edit", "view"].includes(String(route.params.mode)) ? String(route.params.mode) : "view"));
const sectionId = computed(() => Number(route.query.id) || null);
const section = ref<ISection | null>(null);
const isPageLoading = ref(true);
const isLoading = ref<boolean>(false);

const canEdit = computed(() => auth.permissions.manageSections && !section.value?.locked);
const readOnly = computed(() => mode.value === "view" || !canEdit.value);

const formGroup = ref<any>({
   subjectId: null,
   termId: null,
   subjectGroupId: null,
   gradeLevels: [],
   classGroup: null,
   autoClassGroup: true,
   studentsCount: null,
   classroomId: null,
   teacherId: null,
   weeklyHours: 3,
   note: "",
});

const selectedSubject = computed(() => lookups.value?.subjects.find((subject) => subject.id === formGroup.value.subjectId) ?? null);
const selectedTerm = computed(() => lookups.value?.terms.find((term) => term.id === formGroup.value.termId) ?? null);
const selectedClassroom = computed(() => lookups.value?.classrooms.find((room) => room.id === formGroup.value.classroomId) ?? null);
const classGroupOptions = Array.from({ length: 20 }, (_, i) => ({ id: i + 1, name: `${i + 1}` }));

watch(
   () => formGroup.value.subjectId,
   () => {
      if (mode.value === "add" && selectedSubject.value) formGroup.value.subjectGroupId = selectedSubject.value.subjectGroup.id;
   }
);

const required = () => ({ required_error: t("required"), invalid_type_error: t("required") });

const schema = computed(() =>
   z
      .object({
         subjectId: z.number(required()).min(1, t("required")),
         termId: z.number(required()).min(1, t("required")),
         gradeLevels: z.array(z.number()).min(1, t("required")),
         classGroup: formGroup.value.autoClassGroup ? z.any() : z.number(required()).int().min(1, t("required")),
         studentsCount: z.number(required()).int(t("whole_number")).min(1, t("min_value", { min: 1 })).max(999, t("max_value", { max: 999 })),
         classroomId: z.number(required()).min(1, t("required")),
         teacherId: z.number(required()).min(1, t("required")),
         weeklyHours: z
            .number(required())
            .min(0.5, t("min_value", { min: 0.5 }))
            .max(40, t("max_value", { max: 40 }))
            .refine((value) => Number.isInteger(value * 2), t("half_hour_steps")),
         note: z.string().max(500, t("max_length", { max: 500 })).nullable().optional(),
      })
      .refine((state) => !selectedClassroom.value || !state.studentsCount || state.studentsCount <= selectedClassroom.value.capacity, {
         message: t("over_capacity", { capacity: selectedClassroom.value?.capacity ?? 0 }),
         path: ["studentsCount"],
      })
);

onMounted(async () => {
   await load();
   if (mode.value === "add") {
      if (!auth.permissions.manageSections) return navigateTo("/teaching-schedule/manage-subjects");
      formGroup.value.termId = lookups.value?.currentTerm?.id ?? null;
   } else if (sectionId.value) {
      const res = await sectionService.getSection(sectionId.value);
      if (res.statusCode !== 200) {
         showError(res);
         return navigateTo("/teaching-schedule/manage-subjects");
      }
      section.value = res.data;
      fillForm(res.data);
   }
   isPageLoading.value = false;
});

const fillForm = (data: ISection) => {
   formGroup.value = {
      subjectId: data.subject.id,
      termId: data.term.id,
      subjectGroupId: data.subjectGroup.id,
      gradeLevels: [...data.gradeLevels],
      classGroup: data.classGroup,
      autoClassGroup: false,
      studentsCount: data.studentsCount,
      classroomId: data.classroom?.id ?? null,
      teacherId: data.teacher.id,
      weeklyHours: data.weeklyHours,
      note: data.note ?? "",
   };
};

const requestBody = (): ISectionRequest => ({
   termId: formGroup.value.termId,
   subjectId: formGroup.value.subjectId,
   subjectGroupId: formGroup.value.subjectGroupId,
   classGroup: formGroup.value.autoClassGroup ? null : formGroup.value.classGroup,
   autoClassGroup: formGroup.value.autoClassGroup,
   gradeLevels: formGroup.value.gradeLevels,
   studentsCount: formGroup.value.studentsCount,
   classroomId: formGroup.value.classroomId,
   teacherId: formGroup.value.teacherId,
   weeklyHours: formGroup.value.weeklyHours,
   note: formGroup.value.note?.trim() || null,
});

const dialogConfirmProps = ref<any>({ title: "", desc: "", icon: "warning" });
const dialogAlertProps = ref<any>({ title: "", desc: "", type: "" });

async function onSubmit() {
   dialogConfirmProps.value = {
      title: t("save_title"),
      desc: t("save_desc"),
      icon: "warning",
   };
   isDialogConfirmOpen.value = true;
}

const isDialogConfirmOpen = ref<boolean>(false);
const dialogConfirmSubmit = async () => {
   isDialogConfirmOpen.value = false;
   isLoading.value = true;
   const res =
      mode.value === "edit" && sectionId.value
         ? await sectionService.updateSection(sectionId.value, requestBody())
         : await sectionService.createSection(requestBody());
   isLoading.value = false;

   if (res.statusCode === 200 || res.statusCode === 201) {
      dialogAlertProps.value = {
         title: t("success"),
         desc: t("saved_section", { subject: subjectLabel(res.data.subject, locale.value), group: res.data.classGroup }),
         type: "success",
      };
      isDialogAlertOpen.value = true;
   } else {
      showError(res);
   }
};
const dialogConfirmCancel = () => {
   isDialogConfirmOpen.value = false;
};

const isDialogAlertOpen = ref<boolean>(false);
const handleCloseDialogAlert = (status: boolean) => {
   isDialogAlertOpen.value = status;
   if (dialogAlertProps.value.type === "success") {
      navigateTo("/teaching-schedule/manage-subjects");
   }
};
</script>
