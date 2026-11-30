<template>
   <Badge :type="TYPES[status] ?? 'gray'" :label="$t(`status.${status}`)" />
</template>

<script setup>
import Badge from "~/components/badge/badge.vue";

defineProps({
   status: { type: String, required: true },
});

const TYPES = {
   not_started: "white-gray",
   draft: "orange",
   submitted: "blue",
   approved: "green",
   returned: "red",
};
</script>
