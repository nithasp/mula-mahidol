<template>
   <button type="button" :class="[
      'text-left bg-white rounded-xl p-4 border-2 transition-colors w-full',
      active ? 'border-primaryy-500' : 'border-transparent hover:border-[#EAECF0]',
   ]" @click="$emit('select')">
      <div class="flex items-center justify-between gap-2">
         <span class="text-sm text-grayy-75">{{ label }}</span>
         <span class="w-2.5 h-2.5 rounded-full" :style="{ background: color }"></span>
      </div>
      <p class="font-kanit-semibold text-[28px] leading-tight mt-1 text-[#152536]">{{ value }}</p>
      <p v-if="hint" class="text-xs text-grayy-75 mt-0.5">{{ hint }}</p>
   </button>
</template>

<script setup>
defineProps({
   label: String,
   value: [String, Number],
   hint: String,
   color: { type: String, default: "#AD841F" },
   active: Boolean,
});
defineEmits(["select"]);
</script>
