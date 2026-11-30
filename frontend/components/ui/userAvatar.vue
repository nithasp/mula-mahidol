<template>
   <div :class="['relative shrink-0 rounded-full overflow-hidden flex items-center justify-center font-kanit-medium select-none', sizeClass]"
      :style="imageSrc ? {} : { background: color, color: '#fff' }">
      <img v-if="imageSrc" :src="imageSrc" :alt="name" class="w-full h-full object-cover" />
      <span v-else>{{ initialsOf(name) }}</span>
   </div>
</template>

<script setup>
import useProfileService from "~/core/services/profile";

const props = defineProps({
   url: { type: String, default: null },
   name: { type: String, default: "" },
   size: { type: String, default: "md" },
});

const SIZES = {
   sm: "w-8 h-8 text-xs",
   md: "w-10 h-10 text-sm",
   lg: "w-16 h-16 text-xl",
   xl: "w-24 h-24 text-3xl",
};
const PALETTE = ["#1D4F91", "#AD841F", "#0E9860", "#704A9E", "#E76E31", "#017DEB"];

const profileService = useProfileService();
const imageSrc = ref(null);

const sizeClass = computed(() => SIZES[props.size] ?? SIZES.md);
const color = computed(() => PALETTE[[...(props.name || "?")].reduce((sum, char) => sum + char.charCodeAt(0), 0) % PALETTE.length]);

watch(
   () => props.url,
   async (url) => {
      imageSrc.value = url ? await profileService.imageUrl(url) : null;
   },
   { immediate: true }
);
</script>
