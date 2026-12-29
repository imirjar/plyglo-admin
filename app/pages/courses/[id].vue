<script setup lang="ts">
import type { Course, Dialogue, Exercise, Lesson } from '~/types'

type TabKey = 'lessons' | 'dialogues' | 'exercises'

const route = useRoute()
const router = useRouter()
const courseId = computed(() => String(route.params.id))
const toast = useToast()

const { data: course, refresh: refreshCourse } = await useBackendFetch<Course>(
  'study',
  () => `/courses/${encodeURIComponent(courseId.value)}`
)
const { data: lessons, status: lessonsStatus, refresh: refreshLessons } = await useBackendFetch<Lesson[]>(
  'study',
  () => `/lessons?course_id=${encodeURIComponent(courseId.value)}`
)
const { data: allDialogues, refresh: refreshDialogues } = await useBackendFetch<Dialogue[]>('study', '/dialogues')
const { data: allExercises, refresh: refreshExercises } = await useBackendFetch<Exercise[]>('study', '/exercises')

if (!course.value) {
  throw createError({ statusCode: 404, statusMessage: 'Курс не найден' })
}

const initialTab = route.query.tab
const activeTab = ref<TabKey>(
  initialTab === 'dialogues' || initialTab === 'exercises' ? initialTab : 'lessons'
)

watch(activeTab, (tab) => {
  router.replace({ query: { ...route.query, tab } })
})

const lessonList = computed(() => [...(lessons.value ?? [])].sort((a, b) => {
  return (a.position ?? 0) - (b.position ?? 0) || a.id.localeCompare(b.id)
}))

const lessonMap = computed(() => new Map(lessonList.value.map(lesson => [lesson.id, lesson])))
const lessonIds = computed(() => new Set(lessonList.value.map(lesson => lesson.id)))

const courseDialogues = computed(() => {
  return (allDialogues.value ?? [])
    .filter(dialogue => dialogue.lesson_id && lessonIds.value.has(dialogue.lesson_id))
    .sort((a, b) => {
      const lessonDiff = (lessonMap.value.get(a.lesson_id ?? '')?.position ?? 0)
        - (lessonMap.value.get(b.lesson_id ?? '')?.position ?? 0)
      return lessonDiff || (a.position ?? 0) - (b.position ?? 0) || a.id.localeCompare(b.id)
    })
})

const courseExercises = computed(() => {
  return (allExercises.value ?? [])
    .filter(exercise => exercise.lesson_id && lessonIds.value.has(exercise.lesson_id))
    .sort((a, b) => {
      const lessonDiff = (lessonMap.value.get(a.lesson_id ?? '')?.position ?? 0)
        - (lessonMap.value.get(b.lesson_id ?? '')?.position ?? 0)
      return lessonDiff || (a.position ?? 0) - (b.position ?? 0) || a.id.localeCompare(b.id)
    })
})

const lessonOptions = computed(() => lessonList.value.map(lesson => ({
  label: lesson.title,
  value: lesson.id
})))

const search = ref('')
const dialogueLessonFilter = ref('all')
const dialogueSearch = ref('')
const exerciseLessonFilter = ref('all')
const exerciseSearch = ref('')

const filteredLessons = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) {
    return lessonList.value
  }

  return lessonList.value.filter(lesson =>
    lesson.title.toLowerCase().includes(query)
    || lesson.description.toLowerCase().includes(query)
  )
})

const filteredDialogues = computed(() => {
  const query = dialogueSearch.value.trim().toLowerCase()

  return courseDialogues.value.filter((dialogue) => {
    const matchesLesson = dialogueLessonFilter.value === 'all' || dialogue.lesson_id === dialogueLessonFilter.value
    const matchesSearch = !query || dialogue.text.toLowerCase().includes(query)

    return matchesLesson && matchesSearch
  })
})

const filteredExercises = computed(() => {
  const query = exerciseSearch.value.trim().toLowerCase()

  return courseExercises.value.filter((exercise) => {
    const matchesLesson = exerciseLessonFilter.value === 'all' || exercise.lesson_id === exerciseLessonFilter.value
    const matchesSearch = !query || exercise.data.some(item => item.toLowerCase().includes(query))

    return matchesLesson && matchesSearch
  })
})

const tabs = computed(() => [
  { key: 'lessons' as const, label: 'Уроки', count: lessonList.value.length },
  { key: 'dialogues' as const, label: 'Диалоги', count: courseDialogues.value.length },
  { key: 'exercises' as const, label: 'Задания', count: courseExercises.value.length }
])

const courseModalOpen = ref(false)
const lessonModalOpen = ref(false)
const dialogueModalOpen = ref(false)
const exerciseModalOpen = ref(false)

const editingLesson = ref<Lesson | null>(null)
const editingDialogue = ref<Dialogue | null>(null)
const editingExercise = ref<Exercise | null>(null)

const deleteOpen = ref(false)
const deleteTarget = ref<{ kind: 'course' | 'lesson' | 'dialogue' | 'exercise', id: string, title: string } | null>(null)
const isDeleting = ref(false)

function lessonTitle(id?: string) {
  return (id && lessonMap.value.get(id)?.title) || '—'
}

function dialoguesCount(lessonId: string) {
  return courseDialogues.value.filter(dialogue => dialogue.lesson_id === lessonId).length
}

function exercisesCount(lessonId: string) {
  return courseExercises.value.filter(exercise => exercise.lesson_id === lessonId).length
}

function openCreateLesson() {
  editingLesson.value = null
  lessonModalOpen.value = true
}

function openEditLesson(lesson: Lesson) {
  editingLesson.value = lesson
  lessonModalOpen.value = true
}

function openCreateDialogue() {
  editingDialogue.value = null
  dialogueModalOpen.value = true
}

function openEditDialogue(dialogue: Dialogue) {
  editingDialogue.value = dialogue
  dialogueModalOpen.value = true
}

function openCreateExercise() {
  editingExercise.value = null
  exerciseModalOpen.value = true
}

function openEditExercise(exercise: Exercise) {
  editingExercise.value = exercise
  exerciseModalOpen.value = true
}

function showLessonDialogues(lesson: Lesson) {
  dialogueLessonFilter.value = lesson.id
  dialogueSearch.value = ''
  activeTab.value = 'dialogues'
}

function showLessonExercises(lesson: Lesson) {
  exerciseLessonFilter.value = lesson.id
  exerciseSearch.value = ''
  activeTab.value = 'exercises'
}

function openDelete(kind: 'course' | 'lesson' | 'dialogue' | 'exercise', id: string, title: string) {
  deleteTarget.value = { kind, id, title }
  deleteOpen.value = true
}

async function confirmDelete() {
  if (!deleteTarget.value) {
    return
  }

  const target = deleteTarget.value
  const paths: Record<typeof target.kind, string> = {
    course: `/courses/${target.id}`,
    lesson: `/lessons/${target.id}`,
    dialogue: `/dialogues/${target.id}`,
    exercise: `/exercises/${target.id}`
  }

  isDeleting.value = true
  try {
    await backendRequest('study', paths[target.kind], { method: 'DELETE' })
    toast.add({ title: 'Удалено', color: 'success' })
    deleteOpen.value = false
    deleteTarget.value = null

    if (target.kind === 'course') {
      await navigateTo('/courses')
      return
    }
    if (target.kind === 'lesson') {
      await Promise.all([refreshLessons(), refreshDialogues(), refreshExercises()])
      return
    }
    if (target.kind === 'dialogue') {
      await refreshDialogues()
      return
    }
    await refreshExercises()
  } catch (error) {
    toast.add({
      title: 'Не удалось удалить',
      description: getApiError(error),
      color: 'error'
    })
  } finally {
    isDeleting.value = false
  }
}

const deleteTitle = computed(() => {
  const labels: Record<string, string> = {
    course: 'курс',
    lesson: 'урок',
    dialogue: 'диалог',
    exercise: 'задание'
  }
  return `Удалить ${labels[deleteTarget.value?.kind || ''] || 'элемент'}?`
})
</script>

<template>
  <UDashboardPanel id="course">
    <template #header>
      <UDashboardNavbar :title="course?.name || 'Курс'">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>

        <template #right>
          <UButton
            label="Редактировать"
            icon="i-lucide-pencil"
            color="neutral"
            variant="outline"
            @click="courseModalOpen = true"
          />
          <UButton
            icon="i-lucide-trash"
            color="error"
            variant="ghost"
            aria-label="Удалить курс"
            @click="openDelete('course', courseId, course?.name || courseId)"
          />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="flex flex-wrap items-center gap-3">
        <UButton
          to="/courses"
          icon="i-lucide-arrow-left"
          label="К курсам"
          color="neutral"
          variant="ghost"
        />
        <UBadge
          v-if="course?.is_published"
          label="Опубликован"
          color="success"
          variant="subtle"
        />
        <UBadge
          v-else
          label="Черновик"
          color="neutral"
          variant="subtle"
        />
      </div>

      <p class="text-sm text-muted">
        {{ course?.description || 'Без описания' }}
      </p>

      <div class="flex flex-wrap items-center gap-2 border-b border-default pb-3">
        <UButton
          v-for="tab in tabs"
          :key="tab.key"
          :label="`${tab.label} (${tab.count})`"
          :color="activeTab === tab.key ? 'primary' : 'neutral'"
          :variant="activeTab === tab.key ? 'soft' : 'ghost'"
          @click="activeTab = tab.key"
        />
      </div>

      <!-- Уроки -->
      <div v-if="activeTab === 'lessons'" class="space-y-3">
        <div class="flex flex-wrap items-center gap-3">
          <UInput
            v-model="search"
            icon="i-lucide-search"
            placeholder="Поиск уроков..."
            class="max-w-sm flex-1"
          />
          <UButton label="Добавить урок" icon="i-lucide-plus" @click="openCreateLesson" />
        </div>

        <div v-if="lessonsStatus === 'pending'" class="text-sm text-muted">
          Загрузка…
        </div>

        <div v-else-if="filteredLessons.length" class="divide-y divide-default rounded-lg border border-default">
          <div
            v-for="lesson in filteredLessons"
            :key="lesson.id"
            class="flex flex-wrap items-start gap-4 p-4"
          >
            <UBadge :label="`#${lesson.position ?? 0}`" color="neutral" variant="subtle" />
            <div class="min-w-0 flex-1">
              <p class="font-medium">
                {{ lesson.title }}
              </p>
              <p class="mt-1 text-sm text-muted">
                {{ lesson.description || 'Без описания' }}
              </p>
              <div class="mt-2 flex flex-wrap items-center gap-2">
                <UButton
                  size="xs"
                  :label="`Диалоги (${dialoguesCount(lesson.id)})`"
                  icon="i-lucide-message-square-text"
                  color="neutral"
                  variant="soft"
                  @click="showLessonDialogues(lesson)"
                />
                <UButton
                  size="xs"
                  :label="`Задания (${exercisesCount(lesson.id)})`"
                  icon="i-lucide-circle-help"
                  color="neutral"
                  variant="soft"
                  @click="showLessonExercises(lesson)"
                />
              </div>
            </div>
            <div class="flex items-center gap-1">
              <UButton
                icon="i-lucide-pencil"
                color="neutral"
                variant="ghost"
                aria-label="Редактировать урок"
                @click="openEditLesson(lesson)"
              />
              <UButton
                icon="i-lucide-trash"
                color="error"
                variant="ghost"
                aria-label="Удалить урок"
                @click="openDelete('lesson', lesson.id, lesson.title)"
              />
            </div>
          </div>
        </div>

        <p v-else class="text-sm text-muted">
          {{ lessonList.length ? 'Уроки по фильтру не найдены.' : 'В курсе пока нет уроков.' }}
        </p>
      </div>

      <!-- Диалоги -->
      <div v-if="activeTab === 'dialogues'" class="space-y-3">
        <div class="flex flex-wrap items-center gap-3">
          <USelect
            v-model="dialogueLessonFilter"
            :items="[{ label: 'Все уроки', value: 'all' }, ...lessonOptions]"
            class="min-w-48"
          />
          <UInput
            v-model="dialogueSearch"
            icon="i-lucide-search"
            placeholder="Поиск по тексту..."
            class="max-w-sm flex-1"
          />
          <UButton
            label="Добавить диалог"
            icon="i-lucide-plus"
            :disabled="!lessonList.length"
            @click="openCreateDialogue"
          />
        </div>

        <div v-if="filteredDialogues.length" class="divide-y divide-default rounded-lg border border-default">
          <div
            v-for="dialogue in filteredDialogues"
            :key="dialogue.id"
            class="flex flex-wrap items-start gap-4 p-4"
          >
            <UBadge :label="`#${dialogue.position ?? 0}`" color="neutral" variant="subtle" />
            <div class="min-w-0 flex-1">
              <p class="text-xs text-dimmed">
                {{ lessonTitle(dialogue.lesson_id) }}
              </p>
              <p class="mt-1 whitespace-pre-line text-sm">
                {{ dialogue.text }}
              </p>
              <p class="mt-1 text-xs text-dimmed">
                {{ dialogue.image_svg ? 'С изображением' : 'Без изображения' }}
              </p>
            </div>
            <div class="flex items-center gap-1">
              <UButton
                icon="i-lucide-pencil"
                color="neutral"
                variant="ghost"
                aria-label="Редактировать диалог"
                @click="openEditDialogue(dialogue)"
              />
              <UButton
                icon="i-lucide-trash"
                color="error"
                variant="ghost"
                aria-label="Удалить диалог"
                @click="openDelete('dialogue', dialogue.id, dialogue.text.slice(0, 60))"
              />
            </div>
          </div>
        </div>

        <p v-else class="text-sm text-muted">
          {{ courseDialogues.length ? 'Диалоги по фильтру не найдены.' : 'Диалогов пока нет.' }}
        </p>
      </div>

      <!-- Задания -->
      <div v-if="activeTab === 'exercises'" class="space-y-3">
        <div class="flex flex-wrap items-center gap-3">
          <USelect
            v-model="exerciseLessonFilter"
            :items="[{ label: 'Все уроки', value: 'all' }, ...lessonOptions]"
            class="min-w-48"
          />
          <UInput
            v-model="exerciseSearch"
            icon="i-lucide-search"
            placeholder="Поиск по заданиям..."
            class="max-w-sm flex-1"
          />
          <UButton
            label="Добавить задание"
            icon="i-lucide-plus"
            :disabled="!lessonList.length"
            @click="openCreateExercise"
          />
        </div>

        <div v-if="filteredExercises.length" class="divide-y divide-default rounded-lg border border-default">
          <div
            v-for="exercise in filteredExercises"
            :key="exercise.id"
            class="flex flex-wrap items-start gap-4 p-4"
          >
            <UBadge :label="`#${exercise.position ?? 0}`" color="neutral" variant="subtle" />
            <div class="min-w-0 flex-1">
              <p class="text-xs text-dimmed">
                {{ lessonTitle(exercise.lesson_id) }}
              </p>
              <p class="mt-1 text-sm font-medium">
                {{ exercise.data[0] || 'Без вопроса' }}
              </p>
              <div class="mt-2 flex flex-wrap gap-1.5">
                <UBadge
                  v-for="option in exercise.data.slice(1)"
                  :key="option"
                  :label="option"
                  color="neutral"
                  variant="outline"
                />
              </div>
            </div>
            <div class="flex items-center gap-1">
              <UButton
                icon="i-lucide-pencil"
                color="neutral"
                variant="ghost"
                aria-label="Редактировать задание"
                @click="openEditExercise(exercise)"
              />
              <UButton
                icon="i-lucide-trash"
                color="error"
                variant="ghost"
                aria-label="Удалить задание"
                @click="openDelete('exercise', exercise.id, exercise.data[0] || 'Задание')"
              />
            </div>
          </div>
        </div>

        <p v-else class="text-sm text-muted">
          {{ courseExercises.length ? 'Задания по фильтру не найдены.' : 'Заданий пока нет.' }}
        </p>
      </div>

      <CourseModal
        v-model:open="courseModalOpen"
        :course="course"
        @saved="refreshCourse"
      />

      <LessonModal
        v-model:open="lessonModalOpen"
        :course-id="courseId"
        :lesson="editingLesson"
        @saved="refreshLessons"
      />

      <DialogueModal
        v-model:open="dialogueModalOpen"
        :lessons="lessonList"
        :lesson-id="dialogueLessonFilter !== 'all' ? dialogueLessonFilter : undefined"
        :dialogue="editingDialogue"
        @saved="refreshDialogues"
      />

      <ExerciseModal
        v-model:open="exerciseModalOpen"
        :lessons="lessonList"
        :lesson-id="exerciseLessonFilter !== 'all' ? exerciseLessonFilter : undefined"
        :exercise="editingExercise"
        @saved="refreshExercises"
      />

      <ConfirmModal
        v-model:open="deleteOpen"
        :title="deleteTitle"
        :description="deleteTarget?.title"
        :loading="isDeleting"
        @confirm="confirmDelete"
      />
    </template>
  </UDashboardPanel>
</template>
