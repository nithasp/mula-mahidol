<template>
   <div class="bg-white py-4 px-6 rounded-xl mb-[14px]">
      <div class="flex flex-wrap items-end justify-between gap-3">
         <div class="min-w-0 max-w-full">
            <p class="text-sm font-kanit-medium text-grayy-400 mb-1">{{ $t("master_data.type") }}</p>
            <div class="overflow-x-auto">
               <div role="tablist" class="inline-flex rounded-lg border border-[#D0D5DD] overflow-hidden">
                  <button v-for="item in kinds" :key="item.kind" type="button" role="tab" :aria-selected="item.kind === kind"
                     :class="['text-sm py-[9px] px-4 transition-colors whitespace-nowrap',
                        item.kind === kind ? 'bg-primaryy-500 text-white' : 'text-grayy-400 hover:bg-grayy-50']"
                     @click="selectKind(item.kind)">
                     {{ item.title }}
                  </button>
               </div>
            </div>
         </div>
         <div class="flex items-end gap-2 w-full sm:w-auto">
            <Input :label="$t('search')" :placeholder="current.searchHint" v-model="filter.search" class="flex-1 sm:w-[300px]"
               icon="i-heroicons-magnifying-glass-20-solid" @keyup="handleSearch" />
            <UButton icon="i-heroicons-arrow-path" :aria-label="$t('master_data.reset')" @click="resetSearch"
               class="!bg-white [&_span]:!text-primaryy-500 border border-solid border-[#AD841F] hover:!bg-[#FBF6EA]" />
         </div>
      </div>
      <p class="text-xs text-grayy-75 mt-3">
         {{ canManage ? $t("master_data.hint") : $t("master_data.read_only_hint") }}
      </p>
   </div>

   <div class="bg-white overflow-hidden rounded-xl">
      <div class="flex flex-wrap items-center justify-between gap-3 py-5 px-6 mb-1">
         <div class="flex items-center">
            <span class="text-sm text-grayy-75 mr-3.5">{{ $t("show") }}</span>
            <Select :options="pageSizes" v-model="filter.limit" />
            <div class="flex items-center gap-1 font-kanit-medium text-sm py-1 px-2 ml-2">
               <span>{{ $t("of") }}</span>
               <span>{{ totalItems }}</span>
               <span>{{ $t("items") }}</span>
            </div>
         </div>
         <UButton v-if="canManage" icon="i-heroicons-plus" :label="$t('master_data.add', { item: current.item })" @click="openForm(null)" />
      </div>
      <UTable :rows="records" :columns="columns" :loading="isLoading"
         :empty-state="{ icon: 'i-heroicons-circle-stack-20-solid', label: $t('no_data') }">
         <template #no-data="{ index }">
            <div class="text-center">{{ getNumCountPagination(index, filter.page, filter.limit) }}</div>
         </template>
         <template v-for="column in current.columns" :key="column.key" #[cellSlot(column.key)]="{ row }">
            <div :class="['flex items-center gap-2', column.class?.includes('text-center') ? 'justify-center' : '']">
               <span v-if="column.dot" class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ background: column.dot(row) }"></span>
               <div class="min-w-0">
                  <div class="whitespace-nowrap">{{ column.text(row) }}</div>
                  <div v-if="column.sub" class="text-xs text-grayy-75 whitespace-nowrap">{{ column.sub(row) }}</div>
               </div>
               <Badge v-if="column.badge?.(row)" type="green" :label="column.badge(row) ?? ''" />
            </div>
         </template>
         <template #usage-data="{ row }">
            <Badge v-if="row.usageCount" type="white-gray" :label="$t('master_data.used_by', { count: row.usageCount })" />
            <span v-else class="text-xs text-grayy-75">{{ $t("master_data.unused") }}</span>
         </template>
         <template #actions-data="{ row }">
            <div class="text-center">
               <UDropdown :items="rowMenu(row)">
                  <NuxtIcon name="menu-dots-vertical" size="lg" color="text-[#374957]" />
               </UDropdown>
            </div>
         </template>
      </UTable>
      <div class="flex justify-center px-6 py-3">
         <UPagination :prev-button="{ icon: 'i-heroicons-chevron-left-solid', color: 'gray' }"
            :next-button="{ icon: 'i-heroicons-chevron-right-solid', trailing: true, color: 'gray' }"
            v-model="filter.page" :total="totalItems" :page-count="filter.limit" @update:modelValue="getRecords" />
      </div>
   </div>

   <RecordModal v-model:open="formOpen" :config="current" :record="editing" @saved="onSaved" />
   <DialogConfirm :title="$t('master_data.delete_title', { item: current.item })" :desc="deleteDescription" icon="danger"
      colorConfirm="red" :labelCancel="$t('cancel')" :labelConfirm="$t('delete')" :isDialogOpen="deleteTarget !== null"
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
import RecordModal from "~/components/masterData/recordModal.vue";
import EditIcon from "~/assets/icons/fi-rs-edit.svg";
import DeleteIcon from "~/assets/icons/fi-rs-trash.svg";
import useMasterDataService from "~/core/services/masterData";
import { MASTER_DATA_KINDS, type IMasterDataFilter, type IMasterRecord, type MasterDataKind } from "~/core/interfaces/IMasterData";
import { useAuthStore } from "~/stores/auth";

definePageMeta({ titleKey: "master_data.menu" });

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const { t } = useI18n();
const { load } = useLookups();
const { kinds } = useMasterDataKinds();
const { showError, showSuccess } = useApiMessage();
const masterDataService = useMasterDataService();

const isKind = (value: unknown): value is MasterDataKind => MASTER_DATA_KINDS.includes(value as MasterDataKind);

// The open tab lives in the URL, so a refresh or a shared link lands on the same list
const kind = ref<MasterDataKind>(isKind(route.query.tab) ? route.query.tab : "subjects");
const current = computed(() => kinds.value.find((item) => item.kind === kind.value)!);
const canManage = computed(() => auth.permissions.manageMasterData);

const filter = ref<IMasterDataFilter>({ search: "", page: 1, limit: 10 });
const pageSizes = [10, 20, 50, 100].map((size) => ({ id: size, name: size }));
const records = ref<IMasterRecord[]>([]);
const totalItems = ref(0);
const isLoading = ref(false);
const isDeleting = ref(false);
const formOpen = ref(false);
const editing = ref<IMasterRecord | null>(null);
const deleteTarget = ref<IMasterRecord | null>(null);

const columns = computed(() => [
   { key: "no", label: t("id"), class: "w-[60px] text-center" },
   ...current.value.columns.map((column) => ({ key: column.key, label: column.label, class: column.class })),
   { key: "usage", label: t("master_data.usage") },
   ...(canManage.value ? [{ key: "actions", label: t("action"), class: "text-center" }] : []),
]);

const cellSlot = (key: string) => `${key}-data`;

const deleteDescription = computed(() =>
   deleteTarget.value ? t("master_data.delete_desc", { name: current.value.describe(deleteTarget.value) }) : ""
);

onMounted(async () => {
   await load();
   await getRecords();
});

watch(
   () => filter.value.limit,
   () => {
      filter.value.page = 1;
      getRecords();
   }
);

async function getRecords() {
   isLoading.value = true;
   const requested = kind.value;
   try {
      const res = await masterDataService.getRecords(requested, filter.value);
      // A slow answer for a tab the user already left must not overwrite the new tab's rows
      if (requested !== kind.value) return;
      if (res.statusCode === 200) {
         records.value = res.data.data;
         totalItems.value = res.data.totalItems;
      } else {
         showError(res);
      }
   } finally {
      if (requested === kind.value) isLoading.value = false;
   }
}

const selectKind = (next: MasterDataKind) => {
   if (next === kind.value) return;
   kind.value = next;
   router.replace({ query: { ...route.query, tab: next } });
   filter.value = { ...filter.value, search: "", page: 1 };
   records.value = [];
   totalItems.value = 0;
   getRecords();
};

const handleSearch = debounce(() => {
   filter.value.page = 1;
   getRecords();
}, 500);

const resetSearch = () => {
   filter.value.search = "";
   filter.value.page = 1;
   getRecords();
};

const openForm = (record: IMasterRecord | null) => {
   editing.value = record;
   formOpen.value = true;
};

const onSaved = async (record: IMasterRecord) => {
   showSuccess(t("master_data.saved", { name: current.value.describe(record) }));
   await Promise.all([getRecords(), load(true)]);
};

const confirmDelete = async () => {
   const target = deleteTarget.value;
   if (!target) return;
   deleteTarget.value = null;
   isDeleting.value = true;
   const res = await masterDataService.deleteRecord(kind.value, target.id as number);
   isDeleting.value = false;
   if (res.statusCode !== 200) {
      showError(res);
      return;
   }
   showSuccess(t("deleted_success"));
   if (records.value.length === 1 && filter.value.page > 1) filter.value.page -= 1;
   await Promise.all([getRecords(), load(true)]);
};

const rowMenu = (row: IMasterRecord) => [
   [
      { label: t("edit"), avatar: { src: EditIcon }, click: () => openForm(row) },
      row.usageCount > 0
         ? { label: t("master_data.in_use"), avatar: { src: DeleteIcon }, disabled: true }
         : { label: t("delete"), avatar: { src: DeleteIcon }, click: () => (deleteTarget.value = row) },
   ],
];
</script>
