<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{
  error: NuxtError
}>()

const title = computed(() => {
  if (props.error.statusCode === 403) {
    return 'Доступ запрещён'
  }
  if (props.error.statusCode === 401) {
    return 'Требуется авторизация'
  }
  return 'Страница не найдена'
})

useSeoMeta({
  title
})

useHead({
  htmlAttrs: {
    lang: 'ru'
  }
})
</script>

<template>
  <UApp>
    <UError :error="error" />
  </UApp>
</template>
