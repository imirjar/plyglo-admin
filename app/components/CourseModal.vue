<script setup lang="ts">
import type { Course } from '~/types'

const props = defineProps<{
  course?: Course | null
}>()

const emit = defineEmits<{
  saved: []
}>()

const open = defineModel<boolean>('open', { default: false })
const toast = useToast()
const isSaving = ref(false)

const state = reactive({
  name: '',
  description: '',
  logo_path: '',
  is_published: false
})

watch(open, (value) => {
  if (!value) {
    return
  }

  state.name = props.course?.name ?? ''
  state.description = props.course?.description ?? ''
  state.logo_path = props.course?.logo_path ?? ''
  state.is_published = props.course?.is_published ?? false
})

async function onSubmit() {
  if (!state.name.trim()) {
    toast.add({ title: 'Укажите название курса', color: 'error' })
    return
  }

  isSaving.value = true
  try {
    const body = {
      name: state.name.trim(),
      description: state.description.trim(),
      logo_path: state.logo_path.trim() || undefined,
      is_published: state.is_published
    }

    if (props.course) {
      await backendRequest('study', `/courses/${props.course.id}`, { method: 'PUT', body })
    } else {
      await backendRequest('study', '/courses', { method: 'POST', body })
    }

    toast.add({ title: props.course ? 'Курс обновлён' : 'Курс создан', color: 'success' })
    open.value = false
    emit('saved')
  } catch (error) {
    toast.add({
      title: 'Не удалось сохранить курс',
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
    :title="course ? 'Редактировать курс' : 'Новый курс'"
    description="Основные данные курса"
  >
    <slot />

    <template #body>
      <form class="space-y-4" @submit.prevent="onSubmit">
        <UFormField label="Название">
          <UInput v-model="state.name" class="w-full" placeholder="Например, English Beginner" />
        </UFormField>

        <UFormField label="Описание">
          <UTextarea v-model="state.description" class="w-full" :rows="3" />
        </UFormField>

        <UFormField label="Путь к логотипу">
          <UInput v-model="state.logo_path" class="w-full" placeholder="/images/course.svg" />
        </UFormField>

        <UCheckbox v-model="state.is_published" label="Опубликован" />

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
