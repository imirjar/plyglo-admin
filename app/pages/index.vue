<script setup lang="ts">
import type { Course, Dialogue, Exercise, Lesson } from '~/types'

const { data: courses } = await useBackendFetch<Course[]>('study', '/courses')
const { data: lessons } = await useBackendFetch<Lesson[]>('study', '/lessons')
const { data: dialogues } = await useBackendFetch<Dialogue[]>('study', '/dialogues')
const { data: exercises } = await useBackendFetch<Exercise[]>('study', '/exercises')

const stats = computed(() => [
  { label: 'Курсы', value: courses.value?.length ?? 0, icon: 'i-lucide-book-open' },
  { label: 'Уроки', value: lessons.value?.length ?? 0, icon: 'i-lucide-list-video' },
  { label: 'Диалоги', value: dialogues.value?.length ?? 0, icon: 'i-lucide-message-square-text' },
  { label: 'Задания', value: exercises.value?.length ?? 0, icon: 'i-lucide-circle-help' }
])

const courseList = computed(() => courses.value ?? [])

const lessonsByCourse = computed(() => {
  const counts = new Map<string, number>()

  for (const lesson of lessons.value ?? []) {
    if (lesson.course_id) {
      counts.set(lesson.course_id, (counts.get(lesson.course_id) ?? 0) + 1)
    }
  }

  return counts
})
</script>

<template>
  <UDashboardPanel id="home">
    <template #header>
      <UDashboardNavbar title="Обзор">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div
          v-for="stat in stats"
          :key="stat.label"
          class="flex items-center gap-3 rounded-lg border border-default p-4"
        >
          <UIcon :name="stat.icon" class="size-8 shrink-0 text-primary" />
          <div>
            <p class="text-sm text-muted">
              {{ stat.label }}
            </p>
            <p class="text-2xl font-semibold">
              {{ stat.value }}
            </p>
          </div>
        </div>
      </div>

      <div class="mt-6 space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-semibold">
            Курсы
          </h2>
          <UButton
            to="/courses"
            label="Все курсы"
            color="neutral"
            variant="ghost"
            trailing-icon="i-lucide-arrow-right"
          />
        </div>

        <div v-if="courseList.length" class="grid gap-3 sm:grid-cols-2">
          <NuxtLink
            v-for="course in courseList"
            :key="course.id"
            :to="`/courses/${course.id}`"
            class="rounded-lg border border-default p-4 transition-colors hover:border-primary/50 hover:bg-elevated/50"
          >
            <div class="flex items-center gap-2">
              <p class="font-medium">
                {{ course.name }}
              </p>
              <UBadge
                v-if="course.is_published"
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
            <p class="mt-1 line-clamp-2 text-sm text-muted">
              {{ course.description || 'Без описания' }}
            </p>
            <p class="mt-2 text-xs text-dimmed">
              Уроков: {{ lessonsByCourse.get(course.id) ?? 0 }}
            </p>
          </NuxtLink>
        </div>

        <p v-else class="text-sm text-muted">
          Курсов пока нет.
        </p>
      </div>
    </template>
  </UDashboardPanel>
</template>
