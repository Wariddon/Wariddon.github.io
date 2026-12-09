<script setup lang="ts">
defineProps<{ status: "open" | "in_progress" | "resolved" | "closed" }>();
</script>

<template>
  <span class="badge" :data-status="status">{{ STATUS_LABEL[status] }}</span>
</template>
