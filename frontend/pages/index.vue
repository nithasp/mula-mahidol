<template></template>
<script setup>
import { LANDING_PAGE } from "~/core/constants";

onMounted(() => {
   navigateTo(LANDING_PAGE, { replace: true });
});
</script>
