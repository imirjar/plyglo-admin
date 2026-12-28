<script setup lang="ts">
withDefaults(defineProps<{
  title: string
  description?: string
  confirmLabel?: string
  loading?: boolean
}>(), {
  description: '',
  confirmLabel: 'Удалить',
  loading: false
})

const emit = defineEmits<{
  confirm: []
}>()

const open = defineModel<boolean>('open', { default: false })
</script>

<template>
  <UModal v-model:open="open" :title="title" :description="description">
    <slot />

    <template #body>
      <div class="flex justify-end gap-2">
        <UButton
          label="Отмена"
          color="neutral"
          variant="subtle"
          @click="open = false"
        />
        <UButton
          :label="confirmLabel"
          color="error"
          variant="solid"
          :loading="loading"
          @click="emit('confirm')"
        />
      </div>
    </template>
  </UModal>
</template>
