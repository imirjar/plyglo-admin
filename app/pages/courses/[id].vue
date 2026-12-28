<script setup lang="ts">
import type { Course, Lesson } from '~/types'

const route = useRoute()
const courseId = computed(() => String(route.params.id))
const toast = useToast()

const { data: course, refresh: refreshCourse } = await useBackendFetch<Course>(
  'study',
  () => `/courses/${encodeURIComponent(courseId.value)}`
)
const { data: lessons, status, refresh: refreshLessons } = await useBackendFetch<Lesson[]>(
  'study',
  () => `/lessons?course_id=${encodeURIComponent(courseId.value)}`
)

if (!course.value) {
  throw createError({ statusCode: 404, statusMessage: 'Курс не найден' })
}

const lessonList = computed(() => lessons.value ?? [])

const courseModalOpen = ref(false)
const lessonModalOpen = ref(false)
const editingLesson = ref<Lesson | null>(null)

const deleteOpen = ref(false)
const deletingLesson = ref<Lesson | null>(null)
const isDeleting = ref(false)

function openCreateLesson() {
  editingLesson.value = null
  lessonModalOpen.value = true
}

function openEditLesson(lesson: Lesson) {
  editingLesson.value = lesson
  lessonModalOpen.value = true
}

function openDeleteLesson(lesson: Lesson) {
  deletingLesson.value = lesson
  deleteOpen.value = true
}

async function confirmDeleteLesson() {
  if (!deletingLesson.value) {
    return
  }

  isDeleting.value = true
  try {
    await backendRequest('study', `/lessons/${deletingLesson.value.id}`, { method: 'DELETE' })
    toast.add({ title: 'Урок удалён', color: 'success' })
    deleteOpen.value = false
    deletingLesson.value = null
    await refreshLessons()
  } catch (error) {
    toast.add({
      title: 'Не удалось удалить урок',
      description: getApiError(error),
      color: 'error'
    })
  } finally {
    isDeleting.value = false
  }
}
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

      <div class="mt-6 space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-semibold">
            Уроки
          </h2>
          <UButton label="Добавить урок" icon="i-lucide-plus" @click="openCreateLesson" />
        </div>

        <div v-if="status === 'pending'" class="text-sm text-muted">
          Загрузка…
        </div>

        <div v-else-if="lessonList.length" class="divide-y divide-default rounded-lg border border-default">
          <div
            v-for="lesson in lessonList"
            :key="lesson.id"
            class="flex flex-wrap items-center gap-4 p-4"
          >
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <NuxtLink :to="`/lessons/${lesson.id}`" class="font-medium hover:text-primary">
                  {{ lesson.title }}
                </NuxtLink>
                <UBadge :label="`#${lesson.position ?? 0}`" color="neutral" variant="subtle" />
              </div>
              <p class="mt-1 text-sm text-muted">
                {{ lesson.description || 'Без описания' }}
              </p>
              <p class="mt-1 text-xs text-dimmed">
                Обновлён: {{ formatDate(lesson.updated) }}
              </p>
            </div>

            <div class="flex items-center gap-1">
              <UButton
                :to="`/lessons/${lesson.id}`"
                icon="i-lucide-arrow-right"
                color="neutral"
                variant="ghost"
                aria-label="Открыть урок"
              />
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
                @click="openDeleteLesson(lesson)"
              />
            </div>
          </div>
        </div>

        <p v-else class="text-sm text-muted">
          В курсе пока нет уроков.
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

      <ConfirmModal
        v-model:open="deleteOpen"
        :title="`Удалить урок «${deletingLesson?.title ?? ''}»?`"
        description="Вместе с уроком будут удалены его диалоги и задания. Действие нельзя отменить."
        :loading="isDeleting"
        @confirm="confirmDeleteLesson"
      />
    </template>
  </UDashboardPanel>
</template>
