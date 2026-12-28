<script setup lang="ts">
import type { Lesson } from '~/types'

const props = defineProps<{
  courseId: string
  lesson?: Lesson | null
}>()

const emit = defineEmits<{
  saved: []
}>()

const open = defineModel<boolean>('open', { default: false })
const toast = useToast()
const isSaving = ref(false)

const state = reactive({
  title: '',
  description: '',
  position: '0'
})

watch(open, (value) => {
  if (!value) {
    return
  }

  state.title = props.lesson?.title ?? ''
  state.description = props.lesson?.description ?? ''
  state.position = String(props.lesson?.position ?? 0)
})

async function onSubmit() {
  if (!state.title.trim()) {
    toast.add({ title: 'Укажите название урока', color: 'error' })
    return
  }

  isSaving.value = true
  try {
    const body = {
      course_id: props.lesson?.course_id || props.courseId,
      title: state.title.trim(),
      description: state.description.trim(),
      position: Number.parseInt(state.position, 10) || 0
    }

    if (props.lesson) {
      await backendRequest('study', `/lessons/${props.lesson.id}`, { method: 'PUT', body })
    } else {
      await backendRequest('study', '/lessons', { method: 'POST', body })
    }

    toast.add({ title: props.lesson ? 'Урок обновлён' : 'Урок создан', color: 'success' })
    open.value = false
    emit('saved')
  } catch (error) {
    toast.add({
      title: 'Не удалось сохранить урок',
      description: getApiError(error),
      color: 'error'
    })
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="lesson ? 'Редактировать урок' : 'Новый урок'"
    description="Урок группирует диалоги и задания"
  >
    <slot />

    <template #body>
      <form class="space-y-4" @submit.prevent="onSubmit">
        <UFormField label="Название">
          <UInput v-model="state.title" class="w-full" />
        </UFormField>

        <UFormField label="Описание">
          <UTextarea v-model="state.description" class="w-full" :rows="3" />
        </UFormField>

        <UFormField label="Позиция">
          <UInput v-model="state.position" type="number" class="w-full" />
        </UFormField>

        <div class="flex justify-end gap-2">
          <UButton
            label="Отмена"
            color="neutral"
            variant="subtle"
            @click="open = false"
          />
          <UButton
            label="Сохранить"
            color="primary"
            variant="solid"
            type="submit"
            :loading="isSaving"
          />
        </div>
      </form>
    </template>
  </UModal>
</template>
