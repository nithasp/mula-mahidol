<template>
   <UModal :modelValue="open" @update:modelValue="$emit('update:open', $event)" :ui="{ width: 'sm:max-w-[640px]', rounded: 'rounded-xl' }">
      <div class="p-6">
         <div class="flex items-center justify-between mb-5">
            <h2 class="font-kanit-semibold text-lg text-[#152536]">{{ title }}</h2>
            <UButton icon="i-heroicons-x-mark-20-solid" variant="ghost" size="sm" square :aria-label="$t('close')"
               class="!bg-transparent hover:!bg-grayy-50 [&_span]:!text-grayy-400" @click="$emit('update:open', false)" />
         </div>

         <UForm ref="form" :key="formKey" :schema="config.schema" :state="state" class="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3"
            @submit="onSubmit">
            <div v-for="field in config.fields" :key="field.name" :class="field.wide ? 'sm:col-span-2' : ''">
               <Select v-if="field.type === 'select'" :label="field.label" :name="field.name" :required="field.required"
                  :placeholder="field.label" :options="field.options ?? []" v-model="state[field.name]" />
               <UFormGroup v-else-if="field.type === 'color'" :label="field.label" :name="field.name" :required="field.required">
                  <div class="flex items-center gap-2">
                     <input type="color" :value="pickerColor(state[field.name])" :aria-label="field.label"
                        class="h-9 w-12 shrink-0 cursor-pointer rounded-md border border-[#D0D5DD] bg-white p-1"
                        @input="state[field.name] = ($event.target as HTMLInputElement).value.toUpperCase()" />
                     <UInput v-model="state[field.name]" size="md" color="search" placeholder="#1D4F91" class="flex-1" />
                  </div>
               </UFormGroup>
               <div v-else-if="field.type === 'checkbox'" class="pt-1">
                  <Checkbox v-model="state[field.name]" :label="field.label" :subLabel="field.hint" />
               </div>
               <Input v-else :label="field.label" :name="field.name" :required="field.required" :type="field.type"
                  :placeholder="field.placeholder" v-model="state[field.name]" />
               <p v-if="field.hint && field.type !== 'checkbox'" class="text-xs text-grayy-75 mt-1">{{ field.hint }}</p>
            </div>

            <div class="sm:col-span-2 flex justify-end gap-2 mt-3">
               <UButton :label="$t('cancel')" class="!bg-white [&_span]:!text-grayy-400 border border-grayy-100 hover:!bg-grayy-50"
                  @click="$emit('update:open', false)" />
               <UButton type="submit" :label="$t('save')" :loading="saving" />
            </div>
         </UForm>
      </div>
   </UModal>
</template>

<script setup lang="ts">
import Checkbox from "~/components/form/checkbox.vue";
import Input from "~/components/form/u-input.vue";
import Select from "~/components/form/u-select.vue";
import useMasterDataService from "~/core/services/masterData";
import type { IMasterForm, IMasterRecord } from "~/core/interfaces/IMasterData";
import type { IMasterKind } from "~/composables/useMasterDataKinds";

const props = defineProps<{ open: boolean; config: IMasterKind; record: IMasterRecord | null }>();
const emit = defineEmits<{ "update:open": [open: boolean]; saved: [record: IMasterRecord] }>();

const { t } = useI18n();
const { showError } = useApiMessage();
const masterDataService = useMasterDataService();

const form = ref<{ setErrors: (errors: Array<{ path: string; message: string }>) => void } | null>(null);
const formKey = ref(0);
const saving = ref(false);
const state = ref<IMasterForm>({});

const title = computed(() => t(props.record ? "master_data.edit" : "master_data.add", { item: props.config.item }));

watch(
   () => props.open,
   (open) => {
      if (!open) return;
      state.value = props.record ? props.config.toForm(props.record) : props.config.empty();
      formKey.value += 1;
   }
);

const pickerColor = (value: unknown) => (typeof value === "string" && /^#[0-9A-Fa-f]{6}$/.test(value) ? value : "#000000");

// A clash the API can pin on one input is shown under that input instead of as a toast
const FIELD_MESSAGES: Record<string, string> = {
   capacity: "master_data.capacity_too_small",
   semester: "master_data.duplicate_term",
};

const onSubmit = async () => {
   saving.value = true;
   const res = props.record
      ? await masterDataService.updateRecord(props.config.kind, props.record.id as number, state.value)
      : await masterDataService.createRecord(props.config.kind, state.value);
   saving.value = false;

   if (res.statusCode === 200 || res.statusCode === 201) {
      emit("saved", res.data as IMasterRecord);
      emit("update:open", false);
      return;
   }
   const field = (res as { details?: { field?: string } | null }).details?.field;
   if (res.code === "conflict" && field && props.config.fields.some((item) => item.name === field)) {
      form.value?.setErrors([{ path: field, message: t(FIELD_MESSAGES[field] ?? "master_data.duplicate") }]);
      return;
   }
   showError(res);
};
</script>
