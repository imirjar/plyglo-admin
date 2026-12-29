<script setup lang="ts">
import type { Exercise, Lesson } from '~/types'

const props = defineProps<{
  lessonId?: string
  lessons?: Lesson[]
  exercise?: Exercise | null
}>()

const emit = defineEmits<{
  saved: []
}>()

const open = defineModel<boolean>('open', { default: false })
const toast = useToast()
const isSaving = ref(false)

const state = reactive({
  lesson_id: '',
  prompt: '',
  options: '',
  answers: '',
  position: '0'
})

const lessonOptions = computed(() => (props.lessons ?? []).map(lesson => ({
  label: lesson.title,
  value: lesson.id
})))

function splitLines(value: string) {
  return value
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
}

watch(open, (value) => {
  if (!value) {
    return
  }

  const data = props.exercise?.data ?? []
  state.lesson_id = props.exercise?.lesson_id || props.lessonId || props.lessons?.[0]?.id || ''
  state.prompt = data[0] ?? ''
  state.options = data.slice(1).join('\n')
  state.answers = ''
  state.position = String(props.exercise?.position ?? 0)
})

async function onSubmit() {
  if (!state.lesson_id) {
    toast.add({ title: 'Выберите урок', color: 'error' })
    return
  }
  if (!state.prompt.trim()) {
    toast.add({ title: 'Укажите вопрос задания', color: 'error' })
    return
  }

  const answers = splitLines(state.answers)

  if (!props.exercise && answers.length === 0) {
    toast.add({ title: 'Укажите хотя бы один правильный ответ', color: 'error' })
    return
  }

  isSaving.value = true
  try {
    const data = [state.prompt.trim(), ...splitLines(state.options)]
    const body: Record<string, unknown> = {
      lesson_id: state.lesson_id,
      data,
      position: Number.parseInt(state.position, 10) || 0
    }

    // При редактировании пустое поле ответов означает «оставить текущие».
    if (!props.exercise || answers.length > 0) {
      body.answers = answers
    }

    if (props.exercise) {
      await backendRequest('study', `/exercises/${props.exercise.id}`, { method: 'PUT', body })
    } else {
      await backendRequest('study', '/exercises', { method: 'POST', body })
    }

    toast.add({ title: props.exercise ? 'Задание обновлено' : 'Задание создано', color: 'success' })
    open.value = false
    emit('saved')
  } catch (error) {
    toast.add({
      title: 'Не удалось сохранить задание',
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
    :title="exercise ? 'Редактировать задание' : 'Новое задание'"
    description="Первая строка — вопрос, остальные — варианты ответа"
  >
    <slot />

    <template #body>
      <form class="space-y-4" @submit.prevent="onSubmit">
        <UFormField v-if="lessonOptions.length" label="Урок">
          <USelect
            v-model="state.lesson_id"
            :items="lessonOptions"
            class="w-full"
          />
        </UFormField>

        <UFormField label="Вопрос">
          <UTextarea v-model="state.prompt" class="w-full" :rows="2" />
        </UFormField>

        <UFormField label="Варианты ответа" hint="По одному в строке">
          <UTextarea v-model="state.options" class="w-full" :rows="4" />
        </UFormField>

        <UFormField
          label="Правильные ответы"
          :hint="exercise ? 'Оставьте пустым, чтобы не менять' : 'По одному в строке'"
        >
          <UTextarea v-model="state.answers" class="w-full" :rows="3" />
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
