<script setup lang="ts">
import type { Course } from '~/types'

const { data: courses, status, error, refresh } = await useBackendFetch<Course[]>('study', '/courses')
const toast = useToast()

const courseList = computed(() => courses.value ?? [])
const search = ref('')
const statusFilter = ref<'all' | 'published' | 'draft'>('all')

const filteredCourses = computed(() => {
  const query = search.value.trim().toLowerCase()

  return courseList.value.filter((course) => {
    const matchesSearch = !query
      || course.name.toLowerCase().includes(query)
      || course.description.toLowerCase().includes(query)
    const matchesStatus = statusFilter.value === 'all'
      || (statusFilter.value === 'published' && course.is_published)
      || (statusFilter.value === 'draft' && !course.is_published)

    return matchesSearch && matchesStatus
  })
})

const modalOpen = ref(false)
const editing = ref<Course | null>(null)

const deleteOpen = ref(false)
const deleting = ref<Course | null>(null)
const isDeleting = ref(false)

function openCreate() {
  editing.value = null
  modalOpen.value = true
}

function openEdit(course: Course) {
  editing.value = course
  modalOpen.value = true
}

function openDelete(course: Course) {
  deleting.value = course
  deleteOpen.value = true
}

async function confirmDelete() {
  if (!deleting.value) {
    return
  }

  isDeleting.value = true
  try {
    await backendRequest('study', `/courses/${deleting.value.id}`, { method: 'DELETE' })
    toast.add({ title: 'Курс удалён', color: 'success' })
    deleteOpen.value = false
    deleting.value = null
    await refresh()
  } catch (error) {
    toast.add({
      title: 'Не удалось удалить курс',
      description: getApiError(error),
      color: 'error'
    })
  } finally {
    isDeleting.value = false
  }
}
</script>

<template>
  <UDashboardPanel id="courses">
    <template #header>
      <UDashboardNavbar title="Курсы">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>

        <template #right>
          <UButton label="Новый курс" icon="i-lucide-plus" @click="openCreate" />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="flex flex-wrap items-center gap-3">
        <UInput
          v-model="search"
          icon="i-lucide-search"
          placeholder="Поиск курсов..."
          class="max-w-sm flex-1"
        />
        <USelect
          v-model="statusFilter"
          :items="[
            { label: 'Все курсы', value: 'all' },
            { label: 'Опубликованные', value: 'published' },
            { label: 'Черновики', value: 'draft' }
          ]"
          class="min-w-44"
        />
      </div>

      <div v-if="status === 'pending'" class="text-sm text-muted">
        Загрузка…
      </div>

      <div v-else-if="error" class="text-sm text-error">
        Не удалось загрузить курсы: {{ getApiError(error) }}
      </div>

      <div v-else-if="filteredCourses.length" class="divide-y divide-default rounded-lg border border-default">
        <div
          v-for="course in filteredCourses"
          :key="course.id"
          class="flex flex-wrap items-center gap-4 p-4"
        >
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <NuxtLink :to="`/courses/${course.id}`" class="font-medium hover:text-primary">
                {{ course.name }}
              </NuxtLink>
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
            <p class="mt-1 text-sm text-muted">
              {{ course.description || 'Без описания' }}
            </p>
            <p class="mt-1 text-xs text-dimmed">
              Обновлён: {{ formatDate(course.updated) }}
            </p>
          </div>

          <div class="flex items-center gap-1">
            <UButton
              :to="`/courses/${course.id}`"
              icon="i-lucide-arrow-right"
              color="neutral"
              variant="ghost"
              aria-label="Открыть курс"
            />
            <UButton
              icon="i-lucide-pencil"
              color="neutral"
              variant="ghost"
              aria-label="Редактировать курс"
              @click="openEdit(course)"
            />
            <UButton
              icon="i-lucide-trash"
              color="error"
              variant="ghost"
              aria-label="Удалить курс"
              @click="openDelete(course)"
            />
          </div>
        </div>
      </div>

      <p v-else class="text-sm text-muted">
        {{ courseList.length ? 'Курсы по фильтру не найдены.' : 'Курсов пока нет. Создайте первый курс.' }}
      </p>

      <CourseModal
        v-model:open="modalOpen"
        :course="editing"
        @saved="refresh"
      />

      <ConfirmModal
        v-model:open="deleteOpen"
        :title="`Удалить курс «${deleting?.name ?? ''}»?`"
        description="Будут удалены также его уроки, диалоги и задания. Действие нельзя отменить."
        :loading="isDeleting"
        @confirm="confirmDelete"
      />
    </template>
  </UDashboardPanel>
</template>
