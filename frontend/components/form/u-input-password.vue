<template>
   <UFormGroup :label="label" :name="name" :error="error">
      <template #default="{ error }">
         <UInput size="md" variant="outline" :placeholder="placeholder" color="search" v-model="internalValue"
            :type="isPasswordDisplay ? 'text' : 'password'" :disabled="disabled" :autocomplete="autocomplete" @blur="onBlur">
            <template v-if="customIcon" #leading>
               <NuxtIcon :name="customIcon" size="xl" />
            </template>
            <template #trailing>
               <NuxtIcon :name="isPasswordDisplay ? 'eye-crossed' : 'eye'" color="text-grayy-75"
                  class="cursor-pointer pointer-events-auto" @click="isPasswordDisplay = !isPasswordDisplay" />
            </template>
         </UInput>
      </template>
   </UFormGroup>
</template>
<script setup>
import { ref, watch } from "vue";
import NuxtIcon from "../ui/nuxtIcon.vue";
const isPasswordDisplay = ref(false);
const props = defineProps({
   placeholder: String,
   modelValue: [String, Number],
   customIcon: {
      type: [Object, Array, String, Number, Boolean, Function, Symbol],
   },
   name: String,
   label: String,
   disabled: Boolean,
   autocomplete: { type: String, default: "current-password" },
   error: {
      type: [String, Boolean],
      default: "",
   },
   onBlur: Function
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
</script>
<style scoped></style>
