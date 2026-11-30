<template>
   <UFormGroup :label="label" :name="name" :required="required">
      <USelectMenu v-if="!isView" size="md" variant="outline" color="search" v-model="internalValue"
         :options="options" :placeholder="placeholder"
         :value-attribute="valueAttribute" :option-attribute="optionAttribute" :searchable="searchable"
         :searchable-placeholder="searchablePlaceholder" :search-attributes="[optionAttribute]" :multiple="multiple"
         :ui="{ wrapper: `rounded-md ${disabled ? 'bg-[#D0D5DD] text-grayy-75' : 'bg-white'}` }" @change="onChange"
         :disabled="disabled"
         >
         <template v-if="multiple" #label>
            <span v-if="selectedNames" class="truncate">{{ selectedNames }}</span>
            <span v-else class="truncate text-gray-400">{{ placeholder }}</span>
         </template>
         <template v-if="customIcon" #leading>
            <NuxtIcon :name="customIcon" size="xl" />
         </template>
         <template #trailing>
            <span v-if="suffix" class="text-grayy-400">{{ suffix }}</span>
            <UIcon name="i-heroicons-chevron-down-20-solid" class="w-5 h-5" />
         </template>
      </USelectMenu>
      <p class="text-grayy-75" v-else>{{ valueDisplay || "-" }}</p>
   </UFormGroup>
</template>
<script setup>
import { computed, ref, watch } from "vue";
import NuxtIcon from "../ui/nuxtIcon.vue";
const props = defineProps({
   placeholder: {
      type: String,
      default: "Select...",
   },
   options: {
      type: Array,
      required: false,
      default: () => [],
   },
   modelValue: {
      type: [String, Number, Object, Array],
      default: null,
   },
   customIcon: {
      type: [Object, Array, String, Number, Boolean, Function, Symbol],
   },
   name: String,
   label: String,
   value: String,
   suffix: String,
   searchable: {
      type: Boolean,
      default: false,
   },
   searchablePlaceholder: {
      type: String,
      default: "Search...",
   },
   isView: {
      type: Boolean,
      default: false,
   },
   optionAttribute: {
      type: String,
      default: "name",
   },
   valueAttribute: {
      type: String,
      default: "id",
   },
   multiple: {
      type: Boolean,
      default: false,
   },
   textHistory: Number,
   onChange: Function,
   disabled: Boolean,
   required: Boolean,
});
const internalValue = ref(props.modelValue);

const emit = defineEmits(["update:modelValue"]);
watch(internalValue, (newValue) => {
   emit("update:modelValue", newValue);
});

watch(
   () => props.modelValue,
   (newValue) => {
      internalValue.value = newValue;
   }
);

const nameOfValue = (value) => props.options.find((option) => option[props.valueAttribute] === value)?.[props.optionAttribute];

const selectedNames = computed(() =>
   Array.isArray(internalValue.value) ? internalValue.value.map(nameOfValue).filter(Boolean).join(", ") : ""
);

const valueDisplay = computed(() =>
   props.multiple ? selectedNames.value : nameOfValue(internalValue.value) ?? props.value ?? ""
);
</script>
