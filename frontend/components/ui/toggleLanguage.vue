<template>
  <div class="flex items-center justify-center space-x-4 z-10 rounded-full bg-white border-[0.5px] border-solid border-[gainsboro]">
    <div class="relative flex items-center">
      <input type="checkbox" :id="toggleId" class="sr-only" v-model="isChecked" />
      <label :for="toggleId" class="flex items-center cursor-pointer ">
        <div class="flex items-center space-x-1 p-[3px]">
          <div :class="[
            'rounded-full transition-all duration-300 w-[36px] h-[36px] flex justify-center items-center',
            isChecked ? 'text-gray-600' : 'bg-primaryy-500 text-white'
          ]">
            TH
          </div>
          <div :class="[
            'rounded-full transition-all duration-300 w-[36px] h-[36px] flex justify-center items-center',
            isChecked ? 'bg-primaryy-500 text-white' : 'text-gray-600'
          ]">
            EN
          </div>
        </div>
        <div
          class="absolute w-1/2 h-full opacity-0 bg-primaryy-500 rounded-full transition-transform duration-300 ease-in-out"
          :style="{ transform: isChecked ? 'translateX(100%)' : 'translateX(0%)' }"></div>
      </label>
    </div>
  </div>
</template>

<script setup>
const { locale, setLocale } = useI18n();
const toggleId = useId();

// Follows the active locale, which i18n may have picked from the browser language on the first visit
const isChecked = computed({
  get: () => locale.value === 'en',
  set: (value) => {
    const lang = value ? 'en' : 'th';
    setLocale(lang);
    try {
      localStorage.setItem('lang', lang);
    } catch {
      // The choice still applies for this visit
    }
  },
});
</script>
