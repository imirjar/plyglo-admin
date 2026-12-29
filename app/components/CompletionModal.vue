<script setup lang="ts">
import type { Course, Exercise, Lesson } from '~/types'

const props = defineProps<{
  userId: string
  courses: Course[]
  lessons: Lesson[]
  exercises: Exercise[]
  courseId?: string
}>()

const emit = defineEmits<{
  saved: []
}>()

const open = defineModel<boolean>('open', { default: false })
const toast = useToast()
const isSaving = ref(false)

const state = reactive({
  course_id: '',
  lesson_id: '',
  exercise_id: ''
})

const courseOptions = computed(() => props.courses.map(course => ({
  label: course.name,
  value: course.id
})))

const courseLessons = computed(() => props.lessons.filter(lesson => lesson.course_id === state.course_id))
const lessonOptions = computed(() => courseLessons.value.map(lesson => ({
  label: lesson.title,
  value: lesson.id
})))

const lessonExercises = computed(() => props.exercises.filter(exercise => exercise.lesson_id === state.lesson_id))
const exerciseOptions = computed(() => lessonExercises.value.map(exercise => ({
  label: exercise.data[0] || exercise.id,
  value: exercise.id
})))

watch(open, (value) => {
  if (!value) {
    return
  }

  state.course_id = props.courseId || props.courses[0]?.id || ''
  const firstLesson = props.lessons.find(lesson => lesson.course_id === state.course_id)
  state.lesson_id = firstLesson?.id || ''
  const firstExercise = props.exercises.find(exercise => exercise.lesson_id === state.lesson_id)
  state.exercise_id = firstExercise?.id || ''
})

watch(() => state.course_id, () => {
  if (!open.value) {
    return
  }
  const firstLesson = props.lessons.find(lesson => lesson.course_id === state.course_id)
  state.lesson_id = firstLesson?.id || ''
  state.exercise_id = props.exercises.find(exercise => exercise.lesson_id === state.lesson_id)?.id || ''
})

watch(() => state.lesson_id, () => {
  if (!open.value) {
    return
  }
  state.exercise_id = props.exercises.find(exercise => exercise.lesson_id === state.lesson_id)?.id || ''
})

async function onSubmit() {
  if (!state.course_id || !state.lesson_id || !state.exercise_id) {
    toast.add({ title: 'Выберите курс, урок и задание', color: 'error' })
    return
  }

  isSaving.value = true
  try {
    await backendRequest('progress', `/courses/${encodeURIComponent(state.course_id)}/completions`, {
      method: 'POST',
      query: { user_id: props.userId },
      body: {
        lesson_id: state.lesson_id,
        exercise_id: state.exercise_id
      }
    })

    toast.add({ title: 'Задание добавлено в прогресс', color: 'success' })
    open.value = false
    emit('saved')
  } catch (error) {
    toast.add({
      title: 'Не удалось добавить задание',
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
    title="Добавить задание в прогресс"
    description="Отметит задание выполненным для пользователя"
  >
    <slot />

    <template #body>
      <form class="space-y-4" @submit.prevent="onSubmit">
        <UFormField label="Курс">
          <USelect v-model="state.course_id" :items="courseOptions" class="w-full" />
        </UFormField>

        <UFormField label="Урок">
          <USelect
            v-model="state.lesson_id"
            :items="lessonOptions"
            :disabled="!lessonOptions.length"
            class="w-full"
          />
        </UFormField>

        <UFormField label="Задание">
          <USelect
            v-model="state.exercise_id"
            :items="exerciseOptions"
            :disabled="!exerciseOptions.length"
            class="w-full"
          />
        </UFormField>

        <div class="flex justify-end gap-2">
          <UButton
            label="Отмена"
            color="neutral"
            variant="subtle"
            @click="open = false"
          />
          <UButton
            label="Добавить"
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
