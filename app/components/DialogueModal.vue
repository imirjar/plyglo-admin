<script setup lang="ts">
import type { Dialogue, Lesson } from '~/types'

const props = defineProps<{
  lessonId?: string
  lessons?: Lesson[]
  dialogue?: Dialogue | null
}>()

const emit = defineEmits<{
  saved: []
}>()

const open = defineModel<boolean>('open', { default: false })
const toast = useToast()
const isSaving = ref(false)

const state = reactive({
  lesson_id: '',
  text: '',
  image_svg: '',
  position: '0'
})

const lessonOptions = computed(() => (props.lessons ?? []).map(lesson => ({
  label: lesson.title,
  value: lesson.id
})))

watch(open, (value) => {
  if (!value) {
    return
  }

  state.lesson_id = props.dialogue?.lesson_id || props.lessonId || props.lessons?.[0]?.id || ''
  state.text = props.dialogue?.text ?? ''
  state.image_svg = props.dialogue?.image_svg ?? ''
  state.position = String(props.dialogue?.position ?? 0)
})

async function onSubmit() {
  if (!state.lesson_id) {
    toast.add({ title: 'Выберите урок', color: 'error' })
    return
  }
  if (!state.text.trim()) {
    toast.add({ title: 'Укажите текст диалога', color: 'error' })
    return
  }

  isSaving.value = true
  try {
    const body = {
      lesson_id: state.lesson_id,
      text: state.text.trim(),
      image_svg: state.image_svg.trim(),
      position: Number.parseInt(state.position, 10) || 0
    }

    if (props.dialogue) {
      await backendRequest('study', `/dialogues/${props.dialogue.id}`, { method: 'PUT', body })
    } else {
      await backendRequest('study', '/dialogues', { method: 'POST', body })
    }

    toast.add({ title: props.dialogue ? 'Диалог обновлён' : 'Диалог создан', color: 'success' })
    open.value = false
    emit('saved')
  } catch (error) {
    toast.add({
      title: 'Не удалось сохранить диалог',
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
    :title="dialogue ? 'Редактировать диалог' : 'Новый диалог'"
    description="Шаг визуальной новеллы внутри урока"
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

        <UFormField label="Текст">
          <UTextarea v-model="state.text" class="w-full" :rows="4" />
        </UFormField>

        <UFormField label="SVG-изображение">
          <UTextarea
            v-model="state.image_svg"
            class="w-full"
            :rows="4"
            placeholder="<svg>...</svg>"
          />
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
