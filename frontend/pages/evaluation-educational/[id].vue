<template>
   <div v-if="detail" class="grid gap-[14px]">
      <div class="bg-white rounded-xl p-6">
         <div class="flex flex-wrap items-start justify-between gap-4">
            <div class="min-w-0">
               <button type="button" class="text-sm text-grayy-75 hover:text-[#152536] flex items-center gap-1" @click="navigateTo('/evaluation-educational')">
                  <UIcon name="i-heroicons-chevron-left-20-solid" class="w-4 h-4" /> {{ $t("back_to_list") }}
               </button>
               <div class="flex flex-wrap items-center gap-2 mt-2">
                  <h2 class="font-kanit-semibold text-xl text-[#152536]">{{ subjectLabel(detail.section.subject, locale) }}</h2>
                  <StatusBadge :status="detail.status" />
               </div>
               <p class="text-sm text-grayy-75 mt-1">
                  {{ nameOf(detail.section.term, locale) }} · {{ $t("class_group") }} {{ detail.section.classGroup }} ·
                  {{ nameOf(detail.section.teacher, locale) }} · {{ creditsLabel(detail.section.subject) }} {{ $t("credits_unit") }}
               </p>
               <p class="text-sm text-grayy-75">
                  <template v-if="detail.section.schedule">
                     {{ dayName(detail.section.schedule.dayOfWeek) }} {{ timeRange(detail.section.schedule) }} · {{ nameOf(detail.section.classroom, locale) }}
                  </template>
                  <template v-else>{{ $t("not_scheduled") }}</template>
               </p>
            </div>
            <div class="flex flex-wrap gap-2">
               <UButton icon="i-heroicons-arrow-down-tray" :label="$t('export')" @click="exportSheet"
                  class="!bg-white [&_span]:!text-primaryy-500 border border-primaryy-500 hover:!bg-[#FBF6EA]" />
               <template v-if="detail.permissions.canEdit">
                  <UButton icon="i-heroicons-document-check" :label="$t('save_draft')" :disabled="!dirty || !sheetValid" @click="saveDraft()"
                     class="!bg-white [&_span]:!text-primaryy-500 border border-primaryy-500 hover:!bg-[#FBF6EA]" />
                  <UButton icon="i-heroicons-paper-airplane" :label="$t('submit_grades')" :disabled="!canSubmitNow" @click="dialog = 'submit'" />
               </template>
               <template v-if="detail.permissions.canReview">
                  <UButton icon="i-heroicons-arrow-uturn-left" :label="$t('return_grades')" @click="openReview('return')"
                     class="!bg-white [&_span]:!text-error-500 border border-error-300 hover:!bg-error-50" />
                  <UButton icon="i-heroicons-check-badge" :label="$t('approve_grades')" @click="openReview('approve')" />
               </template>
            </div>
         </div>

         <div v-if="detail.status === 'returned' && detail.reviewComment" class="mt-4 rounded-lg bg-[#FEF3F2] border border-[#FECDCA] px-4 py-3 text-sm text-[#B42318]">
            <p class="font-kanit-medium">{{ $t("returned_by", { name: actorOf("returned", detail.reviewedByName), date: formatDateTime(detail.reviewedAt, locale) }) }}</p>
            <p class="mt-0.5">“{{ detail.reviewComment }}”</p>
         </div>
         <div v-else-if="detail.status === 'submitted'" class="mt-4 rounded-lg bg-[#EEF4FF] border border-[#C7D7FE] px-4 py-3 text-sm text-[#3538CD]">
            {{ $t("submitted_by", { name: actorOf("submitted", detail.submittedByName), date: formatDateTime(detail.submittedAt, locale) }) }}
         </div>
         <div v-else-if="detail.status === 'approved'" class="mt-4 rounded-lg bg-[#ECFDF3] border border-[#A6F4C5] px-4 py-3 text-sm text-[#027A48]">
            {{ $t("approved_by", { name: actorOf("approved", detail.reviewedByName), date: formatDateTime(detail.reviewedAt, locale) }) }}
            <span v-if="detail.reviewComment"> — “{{ detail.reviewComment }}”</span>
         </div>
      </div>

      <div class="grid grid-cols-1 2xl:grid-cols-[1fr_340px] gap-[14px]">
         <div class="bg-white rounded-xl overflow-hidden">
            <div class="px-6 pt-5 pb-4 flex flex-wrap items-end justify-between gap-4">
               <div>
                  <h3 class="font-kanit-semibold text-[#152536]">{{ $t("score_sheet") }}</h3>
                  <p class="text-xs text-grayy-75">{{ detail.permissions.canEdit ? $t("score_sheet_hint") : $t("score_sheet_locked") }}</p>
               </div>
               <div class="flex flex-wrap items-end gap-3">
                  <label v-for="component in SCORE_COMPONENTS" :key="component" class="text-xs text-grayy-75 flex flex-col gap-1">
                     {{ $t(`component.${component}`) }}
                     <input type="number" min="0" max="100" step="1" :value="weights[component]" :disabled="!detail.permissions.canEdit"
                        @input="setWeight(component, $event)"
                        class="w-[72px] rounded-md border border-[#D1D2D3] px-2 py-1.5 text-sm text-[#152536] disabled:bg-[#F2F4F7] focus:outline-none focus:ring-2 focus:ring-primaryy-500" />
                  </label>
                  <span :class="['text-sm font-kanit-medium pb-1.5', weightsTotal === 100 ? 'text-success-600' : 'text-error-500']">
                     {{ $t("weights_total", { total: weightsTotal }) }}
                  </span>
               </div>
            </div>

            <div class="overflow-x-auto">
               <table class="w-full text-sm">
                  <thead class="bg-[#B1DAFF] text-[#152536] text-xs">
                     <tr>
                        <th class="px-3 py-3 text-center w-[50px]">{{ $t("id") }}</th>
                        <th class="px-3 py-3 text-left">{{ $t("student_id") }}</th>
                        <th class="px-3 py-3 text-left min-w-[200px]">{{ $t("student_name") }}</th>
                        <th class="px-3 py-3 text-center">{{ $t("year_short") }}</th>
                        <th v-for="component in SCORE_COMPONENTS" :key="component" class="px-2 py-3 text-center whitespace-nowrap">
                           {{ $t(`component.${component}`) }} <span class="text-grayy-75">/{{ weights[component] }}</span>
                        </th>
                        <th class="px-3 py-3 text-center">{{ $t("total") }}</th>
                        <th class="px-3 py-3 text-center">{{ $t("grade") }}</th>
                     </tr>
                  </thead>
                  <tbody>
                     <tr v-for="(row, index) in rows" :key="row.enrollmentId" class="border-b border-[#EEF0F3] hover:bg-[#F9FAFB]">
                        <td class="px-3 py-2 text-center text-grayy-75">{{ index + 1 }}</td>
                        <td class="px-3 py-2 font-mono text-xs">{{ row.studentCode }}</td>
                        <td class="px-3 py-2">{{ locale === "en" ? `${row.titleEn} ${row.nameEn}` : `${row.titleTh}${row.nameTh}` }}</td>
                        <td class="px-3 py-2 text-center">{{ row.gradeLevel }}</td>
                        <td v-for="component in SCORE_COMPONENTS" :key="component" class="px-2 py-1.5 text-center">
                           <input type="number" min="0" :max="weights[component]" step="0.5" :value="row[component] ?? ''"
                              :disabled="!detail.permissions.canEdit" :data-row="index" :data-col="component"
                              @input="setScore(row, component, $event)" @keydown="moveFocus($event, index, component)"
                              :class="[
                                 'w-[68px] rounded-md border px-2 py-1 text-center text-sm focus:outline-none focus:ring-2 focus:ring-primaryy-500 disabled:bg-transparent disabled:border-transparent',
                                 invalid(row[component], component) ? 'border-error-500 bg-error-50' : 'border-[#D1D2D3]',
                              ]" />
                        </td>
                        <td class="px-3 py-2 text-center font-kanit-medium">{{ formatNumber(totalOf(row)) }}</td>
                        <td class="px-3 py-2 text-center">
                           <span v-if="gradeOfRow(row)" :class="['inline-flex min-w-[34px] justify-center rounded-full px-2 py-0.5 text-xs font-kanit-semibold', gradeClass(gradeOfRow(row))]">
                              {{ gradeOfRow(row) }}
                           </span>
                           <span v-else class="text-grayy-75">-</span>
                        </td>
                     </tr>
                     <tr v-if="!rows.length">
                        <td colspan="10" class="px-3 py-10 text-center text-grayy-75">{{ $t("no_students") }}</td>
                     </tr>
                  </tbody>
               </table>
            </div>
            <div class="px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-grayy-75">
               <span>{{ $t("missing_scores", { count: missingCount }) }}</span>
               <span v-if="dirty" class="text-[#E76E31] flex items-center gap-1">
                  <UIcon name="i-heroicons-pencil-square" class="w-4 h-4" /> {{ $t("unsaved_changes") }}
               </span>
            </div>
         </div>

         <div class="grid gap-[14px] h-fit">
            <div class="bg-white rounded-xl p-5">
               <h3 class="font-kanit-semibold text-[#152536] mb-3">{{ $t("class_statistics") }}</h3>
               <div class="grid grid-cols-3 gap-2 text-center">
                  <div v-for="item in statItems" :key="item.label" class="rounded-lg bg-[#F5F8FC] py-2">
                     <p class="text-[11px] text-grayy-75">{{ item.label }}</p>
                     <p class="font-kanit-semibold text-[#152536]">{{ item.value }}</p>
                  </div>
               </div>
               <div class="mt-4">
                  <p class="text-xs text-grayy-75 mb-2">{{ $t("grade_distribution") }}</p>
                  <div class="flex items-end gap-1.5 h-[120px]">
                     <div v-for="bar in distribution" :key="bar.grade" class="flex-1 flex flex-col items-center justify-end h-full">
                        <span class="text-[11px] text-grayy-400 mb-0.5">{{ bar.count }}</span>
                        <div class="w-full rounded-t" :class="gradeBarClass(bar.grade)" :style="{ height: `${barHeight(bar.count)}%` }"></div>
                        <span class="text-[11px] font-kanit-medium text-[#152536] mt-1">{{ bar.grade }}</span>
                     </div>
                  </div>
               </div>
            </div>

            <div class="bg-white rounded-xl p-5">
               <div class="flex items-center justify-between">
                  <h3 class="font-kanit-semibold text-[#152536]">{{ $t("attachments") }}</h3>
                  <template v-if="detail.permissions.canEdit">
                     <input ref="fileInput" type="file" class="hidden" accept=".pdf,.docx,.xlsx,.png,.jpg,.jpeg" @change="onAttachmentChosen" />
                     <UButton size="xs" icon="i-heroicons-paper-clip" :label="$t('attach_file')" :loading="uploading" @click="fileInput?.click()" />
                  </template>
               </div>
               <p class="text-xs text-grayy-75 mt-1">{{ $t("attachments_hint", { size: MAX_ATTACHMENT_MB }) }}</p>
               <div v-if="!detail.attachments.length" class="text-sm text-grayy-75 py-4 text-center">{{ $t("no_attachments") }}</div>
               <ul class="mt-3 grid gap-2">
                  <li v-for="file in detail.attachments" :key="file.id" class="flex items-center gap-3 rounded-lg border border-[#EAECF0] px-3 py-2">
                     <UIcon :name="file.contentType.startsWith('image/') ? 'i-heroicons-photo' : 'i-heroicons-document-text'" class="w-5 h-5 text-primaryy-500 shrink-0" />
                     <button type="button" class="min-w-0 flex-1 text-left" @click="downloadAttachment(file)">
                        <p class="text-sm text-[#152536] truncate hover:underline">{{ file.fileName }}</p>
                        <p class="text-[11px] text-grayy-75">{{ formatFileSize(file.size) }} · {{ file.uploadedByName }} · {{ formatDateTime(file.createdAt, locale, false) }}</p>
                     </button>
                     <button v-if="detail.permissions.canEdit" type="button" class="text-grayy-75 hover:text-error-500" :title="$t('delete')" @click="removeAttachment(file)">
                        <UIcon name="i-heroicons-trash" class="w-4 h-4" />
                     </button>
                  </li>
               </ul>
            </div>

            <div class="bg-white rounded-xl p-5">
               <h3 class="font-kanit-semibold text-[#152536] mb-3">{{ $t("history") }}</h3>
               <div v-if="!detail.history.length" class="text-sm text-grayy-75">{{ $t("no_history") }}</div>
               <ol class="relative border-s border-[#EAECF0] ms-2">
                  <li v-for="entry in detail.history" :key="entry.id" class="ms-4 mb-4 last:mb-0">
                     <span class="absolute -start-[7px] mt-1 w-3 h-3 rounded-full border-2 border-white" :style="{ background: HISTORY_COLORS[entry.action] }"></span>
                     <p class="text-sm text-[#152536]">{{ $t(`history_action.${entry.action}`) }}</p>
                     <p class="text-[11px] text-grayy-75">{{ entry.actorName }} · {{ formatDateTime(entry.createdAt, locale) }}</p>
                     <p v-if="entry.comment" class="text-xs text-grayy-400 mt-0.5">“{{ entry.comment }}”</p>
                  </li>
               </ol>
            </div>
         </div>
      </div>
   </div>
   <SkeletonForm v-else :count="6" class="bg-white rounded-xl p-6" />

   <DialogConfirm :isDialogOpen="dialog === 'submit'" icon="warning" :title="$t('submit_title')"
      :desc="$t('submit_desc', { count: rows.length })" :labelCancel="$t('cancel')" :labelConfirm="$t('submit_grades')"
      :dialogCancel="() => (dialog = null)" :dialogConfirm="submitGrades" />

   <UModal :modelValue="dialog === 'approve' || dialog === 'return'" @update:modelValue="(value) => !value && (dialog = null)"
      :ui="{ width: 'sm:max-w-[440px]', rounded: 'rounded-xl' }">
      <div class="p-6">
         <h2 class="font-kanit-semibold text-lg text-[#152536]">{{ dialog === "approve" ? $t("approve_title") : $t("return_title") }}</h2>
         <p class="text-sm text-grayy-75 mt-1">{{ dialog === "approve" ? $t("approve_desc") : $t("return_desc") }}</p>
         <Textarea class="mt-4" :label="dialog === 'approve' ? $t('comment_optional') : $t('comment_required')" v-model="reviewComment" :rows="3" />
         <div class="flex justify-end gap-2 mt-5">
            <UButton :label="$t('cancel')" class="!bg-white [&_span]:!text-grayy-400 border border-grayy-100 hover:!bg-grayy-50" @click="dialog = null" />
            <UButton :label="dialog === 'approve' ? $t('approve_grades') : $t('return_grades')"
               :disabled="dialog === 'return' && !reviewComment.trim()" @click="submitReview" />
         </div>
      </div>
   </UModal>
   <Loading v-if="busy" />
</template>

<script setup lang="ts">
import Textarea from "~/components/form/u-textarea.vue";
import Loading from "~/components/loading.vue";
import DialogConfirm from "~/components/dialog/confirm.vue";
import StatusBadge from "~/components/badge/statusBadge.vue";
import SkeletonForm from "~/components/ui/skeleton/form.vue";
import useEvaluationService from "~/core/services/evaluation";
import { GRADE_SCALE, SCORE_COMPONENTS } from "~/core/constants";
import type { IAttachment, IEvaluationDetail, IEvaluationStudent, IWeights, ScoreComponent } from "~/core/interfaces/IEvaluation";

definePageMeta({ titleKey: "evaluation_menu" });

const route = useRoute();
const { t, locale } = useI18n();
const evaluationService = useEvaluationService();
const { load, options } = useLookups();
const { showError, showSuccess } = useApiMessage();

const evaluationId = Number(route.params.id);
const detail = ref<IEvaluationDetail | null>(null);
const rows = ref<IEvaluationStudent[]>([]);
const weights = ref<IWeights>({ attendance: 10, assignment: 20, midterm: 30, final: 40 });
const snapshot = ref("");
const busy = ref(false);
const uploading = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);
const dialog = ref<"submit" | "approve" | "return" | null>(null);
const reviewComment = ref("");

const HISTORY_COLORS: Record<string, string> = {
   saved: "#E76E31",
   submitted: "#561EF3",
   approved: "#0E9860",
   returned: "#F04438",
   file_added: "#1D4F91",
   file_removed: "#98A2B3",
};

const dayName = (day: number) => options.value.days.find((option) => option.id === day)?.name ?? "-";

const actorOf = (action: string, name: string | null) =>
   name ?? detail.value?.history.find((entry) => entry.action === action)?.actorName ?? "-";

const serialize = () =>
   JSON.stringify({ weights: weights.value, rows: rows.value.map((row) => SCORE_COMPONENTS.map((component) => row[component])) });

const applyDetail = (data: IEvaluationDetail) => {
   detail.value = data;
   weights.value = { ...data.weights };
   rows.value = data.students.map((student) => ({ ...student }));
   snapshot.value = serialize();
};

const dirty = computed(() => detail.value !== null && serialize() !== snapshot.value);
const weightsTotal = computed(() => SCORE_COMPONENTS.reduce((sum, component) => sum + (Number(weights.value[component]) || 0), 0));

const invalid = (value: number | null, component: ScoreComponent) =>
   value !== null &&
   (!Number.isFinite(value) || value < 0 || value > weights.value[component] || Math.abs(Math.round(value * 100) - value * 100) > 1e-6);

const sheetValid = computed(
   () => weightsTotal.value === 100 && rows.value.every((row) => SCORE_COMPONENTS.every((component) => !invalid(row[component], component)))
);

// The same rules the API applies, so what is shown while typing is what gets saved
const totalOf = (row: IEvaluationStudent): number | null => {
   if (SCORE_COMPONENTS.some((component) => row[component] === null || invalid(row[component], component))) return null;
   return Math.round(SCORE_COMPONENTS.reduce((sum, component) => sum + (row[component] ?? 0), 0) * 100) / 100;
};
const gradeOfRow = (row: IEvaluationStudent): string | null => {
   const total = totalOf(row);
   return total === null ? null : GRADE_SCALE.find((step) => total >= step.min)?.grade ?? "F";
};

const missingCount = computed(() => rows.value.filter((row) => totalOf(row) === null).length);
const canSubmitNow = computed(() => Boolean(detail.value?.permissions.canEdit) && rows.value.length > 0 && missingCount.value === 0 && sheetValid.value);

const liveStats = computed(() => {
   const totals = rows.value.map(totalOf).filter((value): value is number => value !== null);
   const grades = rows.value.map(gradeOfRow).filter((value): value is string => value !== null);
   const average = totals.length ? totals.reduce((sum, value) => sum + value, 0) / totals.length : null;
   const sd = average === null ? null : Math.sqrt(totals.reduce((sum, value) => sum + (value - average) ** 2, 0) / totals.length);
   const points = grades.map((grade) => GRADE_SCALE.find((step) => step.grade === grade)?.points ?? 0);
   return {
      average,
      sd,
      max: totals.length ? Math.max(...totals) : null,
      min: totals.length ? Math.min(...totals) : null,
      gpa: points.length ? points.reduce((sum, value) => sum + value, 0) / points.length : null,
      passRate: grades.length ? (grades.filter((grade) => grade !== "F").length / grades.length) * 100 : null,
      graded: totals.length,
      grades,
   };
});

const statItems = computed(() => [
   { label: t("stat.graded"), value: `${liveStats.value.graded}/${rows.value.length}` },
   { label: t("stat.average"), value: formatNumber(liveStats.value.average) },
   { label: t("stat.sd"), value: formatNumber(liveStats.value.sd) },
   { label: t("stat.max"), value: formatNumber(liveStats.value.max) },
   { label: t("stat.min"), value: formatNumber(liveStats.value.min) },
   { label: t("stat.gpa"), value: formatNumber(liveStats.value.gpa) },
]);

const distribution = computed(() =>
   GRADE_SCALE.map((step) => ({ grade: step.grade, count: liveStats.value.grades.filter((grade) => grade === step.grade).length }))
);
const barHeight = (count: number) => {
   const peak = Math.max(1, ...distribution.value.map((bar) => bar.count));
   return count ? Math.max(6, (count / peak) * 100) : 2;
};

const gradeClass = (grade: string | null) =>
   ({
      A: "bg-[#C3E5D7] text-[#0E9860]",
      "B+": "bg-[#C3E5D7] text-[#0E9860]",
      B: "bg-[#C9D1FF] text-[#561EF3]",
      "C+": "bg-[#C9D1FF] text-[#561EF3]",
      C: "bg-[#FEF0C7] text-[#B54708]",
      "D+": "bg-[#F9DBCB] text-[#E76E31]",
      D: "bg-[#F9DBCB] text-[#E76E31]",
      F: "bg-[#FBD0CD] text-[#F04438]",
   })[grade ?? ""] ?? "";

const gradeBarClass = (grade: string) =>
   ({ A: "bg-[#0E9860]", "B+": "bg-[#32D583]", B: "bg-[#561EF3]", "C+": "bg-[#7A5AF8]", C: "bg-[#FDB022]", "D+": "bg-[#F79009]", D: "bg-[#E76E31]", F: "bg-[#F04438]" })[grade] ?? "bg-grayy-100";

const setWeight = (component: ScoreComponent, event: Event) => {
   const value = (event.target as HTMLInputElement).value;
   weights.value[component] = value === "" ? 0 : Math.round(Number(value));
};

const setScore = (row: IEvaluationStudent, component: ScoreComponent, event: Event) => {
   const value = (event.target as HTMLInputElement).value;
   row[component] = value === "" ? null : Number(value);
};

const moveFocus = (event: KeyboardEvent, index: number, component: ScoreComponent) => {
   const step = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" || event.key === "Enter" ? 1 : 0;
   if (!step) return;
   event.preventDefault();
   const next = document.querySelector<HTMLInputElement>(`input[data-row="${index + step}"][data-col="${component}"]`);
   next?.focus();
   next?.select();
};

const fetchDetail = async () => {
   const res = await evaluationService.getEvaluation(evaluationId);
   if (res.statusCode !== 200) {
      showError(res);
      navigateTo("/evaluation-educational");
      return null;
   }
   return res.data as IEvaluationDetail;
};

onMounted(async () => {
   await load();
   const data = await fetchDetail();
   if (data) applyDetail(data);
   window.addEventListener("beforeunload", warnUnsaved);
});

onBeforeUnmount(() => window.removeEventListener("beforeunload", warnUnsaved));

const warnUnsaved = (event: BeforeUnloadEvent) => {
   if (dirty.value) event.preventDefault();
};

const saveDraft = async (quiet = false): Promise<boolean> => {
   if (!detail.value) return false;
   busy.value = true;
   const weightsChanged = JSON.stringify(weights.value) !== JSON.stringify(detail.value.weights);
   const res = await evaluationService.saveScores(evaluationId, {
      ...(weightsChanged ? { weights: weights.value } : {}),
      scores: rows.value.map((row) => ({
         enrollmentId: row.enrollmentId,
         attendance: row.attendance,
         assignment: row.assignment,
         midterm: row.midterm,
         final: row.final,
      })),
   });
   busy.value = false;
   if (res.statusCode === 200) {
      applyDetail(res.data);
      if (!quiet) showSuccess(t("scores_saved"));
      return true;
   }
   showError(res);
   return false;
};

const submitGrades = async () => {
   dialog.value = null;
   if (dirty.value && !(await saveDraft(true))) return;
   busy.value = true;
   const res = await evaluationService.submit(evaluationId);
   busy.value = false;
   if (res.statusCode === 200) {
      applyDetail(res.data);
      showSuccess(t("grades_submitted"));
   } else {
      showError(res);
   }
};

const openReview = (kind: "approve" | "return") => {
   reviewComment.value = "";
   dialog.value = kind;
};

const submitReview = async () => {
   const kind = dialog.value;
   dialog.value = null;
   busy.value = true;
   const res =
      kind === "approve"
         ? await evaluationService.approve(evaluationId, reviewComment.value.trim() || undefined)
         : await evaluationService.returnForRevision(evaluationId, reviewComment.value.trim());
   busy.value = false;
   if (res.statusCode === 200) {
      applyDetail(res.data);
      showSuccess(kind === "approve" ? t("grades_approved") : t("grades_returned"));
   } else {
      showError(res);
   }
};

const exportSheet = async () => {
   const res = await evaluationService.exportEvaluation(evaluationId, locale.value);
   if (res.statusCode !== 200) showError(res);
};

const refreshSidePanels = async () => {
   const data = await fetchDetail();
   if (data && detail.value) {
      detail.value.attachments = data.attachments;
      detail.value.history = data.history;
   }
};

const onAttachmentChosen = async (event: Event) => {
   const input = event.target as HTMLInputElement;
   const file = input.files?.[0];
   input.value = "";
   const problem = checkFile(file, DOCUMENT_TYPES, MAX_ATTACHMENT_MB);
   if (problem || !file) {
      showError({ code: problem ?? "file_required" });
      return;
   }
   uploading.value = true;
   const res = await evaluationService.uploadAttachment(evaluationId, file);
   uploading.value = false;
   if (res.statusCode === 201 || res.statusCode === 200) {
      showSuccess(t("file_attached"));
      await refreshSidePanels();
   } else {
      showError(res);
   }
};

const removeAttachment = async (file: IAttachment) => {
   busy.value = true;
   const res = await evaluationService.deleteAttachment(evaluationId, file.id);
   busy.value = false;
   if (res.statusCode === 200) await refreshSidePanels();
   else showError(res);
};

const downloadAttachment = async (file: IAttachment) => {
   const res = await evaluationService.downloadAttachment(file.downloadUrl, file.fileName);
   if (res.statusCode !== 200) showError(res);
};
</script>
