<script setup lang="ts">
import type {
  AdminGroup,
  AdminUser,
  Course,
  Enrollment,
  Exercise,
  ExerciseCompletion,
  Lesson,
  SessionUser
} from '~/types'

const route = useRoute()
const toast = useToast()
const userId = computed(() => String(route.params.id))
const headers = useRequestHeaders(['cookie'])

const { data: payload, refresh: refreshUser } = await useFetch<{ user: AdminUser, groups: AdminGroup[] }>(
  () => `/api/users/${encodeURIComponent(userId.value)}`,
  { headers }
)

if (!payload.value?.user) {
  throw createError({ statusCode: 404, statusMessage: 'Пользователь не найден' })
}

const user = computed(() => payload.value?.user ?? null)
const groups = computed(() => payload.value?.groups ?? [])
// progress хранит sub из Authentik, а при sub_mode: user_id это первичный ключ (pk).
const progressUserId = computed(() => user.value?.id || userId.value)

const { data: currentUser } = await useFetch<SessionUser>('/api/me', {
  key: 'session-user',
  headers
})
const isSelf = computed(() => Boolean(
  currentUser.value?.email && user.value?.email && currentUser.value.email === user.value.email
))

const profile = reactive({
  username: '',
  name: '',
  email: '',
  isActive: true,
  groupIds: [] as string[]
})

watch(user, (value) => {
  if (!value) {
    return
  }
  profile.username = value.username
  profile.name = value.name
  profile.email = value.email
  profile.isActive = value.isActive
  profile.groupIds = value.groups.map(group => group.id)
}, { immediate: true })

function hasGroup(id: string) {
  return profile.groupIds.includes(id)
}

function toggleGroup(id: string, checked: boolean | 'indeterminate') {
  if (checked === true) {
    if (!profile.groupIds.includes(id)) {
      profile.groupIds.push(id)
    }
    return
  }
  profile.groupIds = profile.groupIds.filter(groupId => groupId !== id)
}

const isSaving = ref(false)

async function saveProfile() {
  if (!profile.username.trim()) {
    toast.add({ title: 'Укажите логин', color: 'error' })
    return
  }

  isSaving.value = true
  try {
    await $fetch(`/api/users/${encodeURIComponent(userId.value)}`, {
      method: 'PATCH',
      body: {
        username: profile.username.trim(),
        name: profile.name.trim(),
        email: profile.email.trim(),
        isActive: profile.isActive,
        groupIds: profile.groupIds
      }
    })
    toast.add({ title: 'Пользователь сохранён', color: 'success' })
    await refreshUser()
  } catch (error) {
    toast.add({
      title: 'Не удалось сохранить пользователя',
      description: getApiError(error),
      color: 'error'
    })
  } finally {
    isSaving.value = false
  }
}

const newPassword = ref('')
const isChangingPassword = ref(false)

async function changePassword() {
  if (!newPassword.value) {
    toast.add({ title: 'Укажите новый пароль', color: 'error' })
    return
  }

  isChangingPassword.value = true
  try {
    await $fetch(`/api/users/${encodeURIComponent(userId.value)}/password`, {
      method: 'POST',
      body: { password: newPassword.value }
    })
    newPassword.value = ''
    toast.add({ title: 'Пароль изменён', color: 'success' })
  } catch (error) {
    toast.add({
      title: 'Не удалось изменить пароль',
      description: getApiError(error),
      color: 'error'
    })
  } finally {
    isChangingPassword.value = false
  }
}

const { data: coursesData } = await useBackendFetch<Course[]>('study', '/courses')
const { data: lessonsData } = await useBackendFetch<Lesson[]>('study', '/lessons')
const { data: exercisesData } = await useBackendFetch<Exercise[]>('study', '/exercises')

const courses = computed(() => coursesData.value ?? [])
const lessons = computed(() => lessonsData.value ?? [])
const exercises = computed(() => exercisesData.value ?? [])

const lessonById = computed(() => new Map(lessons.value.map(lesson => [lesson.id, lesson])))
const exerciseById = computed(() => new Map(exercises.value.map(exercise => [exercise.id, exercise])))

const requestFetch = useRequestFetch()

const { data: enrollmentsData, refresh: refreshEnrollments } = await useAsyncData(
  `user-enrollments-${userId.value}`,
  () => requestFetch<Enrollment[]>('/api/backend/progress/enrollments', {
    query: { user_id: progressUserId.value }
  }),
  { default: () => [] }
)
const enrollments = computed(() => enrollmentsData.value ?? [])

const { data: completionsData, refresh: refreshCompletions } = await useAsyncData(
  `user-completions-${userId.value}`,
  async () => {
    const entries = await Promise.all(courses.value.map(async (course) => {
      const completions = await requestFetch<ExerciseCompletion[]>(
        `/api/backend/progress/courses/${encodeURIComponent(course.id)}/completions`,
        { query: { user_id: progressUserId.value } }
      )
      return [course.id, completions] as const
    }))

    return Object.fromEntries(entries) as Record<string, ExerciseCompletion[]>
  },
  { default: (): Record<string, ExerciseCompletion[]> => ({}) }
)

const completionsByCourse = computed(() => completionsData.value ?? {})

function courseCompletions(courseId: string) {
  return completionsByCourse.value[courseId] ?? []
}

function courseEnrollment(courseId: string) {
  return enrollments.value.find(enrollment => enrollment.course_id === courseId)
}

function courseExerciseCount(courseId: string) {
  const lessonIds = new Set(
    lessons.value.filter(lesson => lesson.course_id === courseId).map(lesson => lesson.id)
  )
  return exercises.value.filter(exercise => exercise.lesson_id && lessonIds.has(exercise.lesson_id)).length
}

function lessonTitle(id?: string) {
  return (id && lessonById.value.get(id)?.title) || '—'
}

function exerciseTitle(id?: string) {
  return (id && exerciseById.value.get(id)?.data?.[0]) || id || '—'
}

const confirmOpen = ref(false)
const confirmTitle = ref('')
const confirmDescription = ref('')
const confirmLabel = ref('Удалить')
const isConfirming = ref(false)
let confirmHandler: (() => Promise<void>) | null = null

function askConfirm(title: string, description: string, handler: () => Promise<void>, label = 'Удалить') {
  confirmTitle.value = title
  confirmDescription.value = description
  confirmLabel.value = label
  confirmHandler = handler
  confirmOpen.value = true
}

async function runConfirm() {
  if (!confirmHandler) {
    return
  }

  isConfirming.value = true
  try {
    await confirmHandler()
    confirmOpen.value = false
  } catch (error) {
    toast.add({
      title: 'Не удалось выполнить действие',
      description: getApiError(error),
      color: 'error'
    })
  } finally {
    isConfirming.value = false
  }
}

function askDeleteUser() {
  askConfirm(
    'Удалить пользователя?',
    `Учётная запись ${user.value?.username || ''} будет удалена из Authentik. Действие нельзя отменить.`,
    async () => {
      await $fetch(`/api/users/${encodeURIComponent(userId.value)}`, { method: 'DELETE' })
      toast.add({ title: 'Пользователь удалён', color: 'success' })
      await navigateTo('/users')
    }
  )
}

async function enrollCourse(courseId: string) {
  try {
    await backendRequest('progress', `/courses/${encodeURIComponent(courseId)}/enroll`, {
      method: 'POST',
      query: { user_id: progressUserId.value }
    })
    toast.add({ title: 'Пользователь записан на курс', color: 'success' })
    await Promise.all([refreshEnrollments(), refreshCompletions()])
  } catch (error) {
    toast.add({
      title: 'Не удалось записать на курс',
      description: getApiError(error),
      color: 'error'
    })
  }
}

function askResetCourse(courseId: string, courseName: string) {
  askConfirm(
    'Сбросить задания курса?',
    `Будут удалены все выполненные задания пользователя в курсе «${courseName}».`,
    async () => {
      await backendRequest('progress', `/courses/${encodeURIComponent(courseId)}/completions`, {
        method: 'DELETE',
        query: { user_id: progressUserId.value }
      })
      toast.add({ title: 'Прогресс курса сброшен', color: 'success' })
      await refreshCompletions()
    },
    'Сбросить'
  )
}

function askUnenroll(courseId: string, courseName: string) {
  askConfirm(
    'Отписать от курса?',
    `Пользователь будет отписан от курса «${courseName}», а его завершённые задания по курсу удалены.`,
    async () => {
      await backendRequest('progress', `/courses/${encodeURIComponent(courseId)}/enroll`, {
        method: 'DELETE',
        query: { user_id: progressUserId.value }
      })
      toast.add({ title: 'Пользователь отписан от курса', color: 'success' })
      await Promise.all([refreshEnrollments(), refreshCompletions()])
    },
    'Отписать'
  )
}

function askDeleteCompletion(completion: ExerciseCompletion) {
  askConfirm(
    'Удалить завершённое задание?',
    exerciseTitle(completion.exercise_id),
    async () => {
      await backendRequest('progress', `/lessons/${encodeURIComponent(completion.lesson_id)}/completions`, {
        method: 'DELETE',
        query: {
          user_id: progressUserId.value,
          exercise_id: completion.exercise_id
        }
      })
      toast.add({ title: 'Задание удалено из прогресса', color: 'success' })
      await refreshCompletions()
    }
  )
}

const completionModalOpen = ref(false)
const completionCourseId = ref<string | undefined>(undefined)

function openAddCompletion(courseId: string) {
  completionCourseId.value = courseId
  completionModalOpen.value = true
}

async function onCompletionSaved() {
  await Promise.all([refreshEnrollments(), refreshCompletions()])
}
</script>

<template>
  <UDashboardPanel id="user">
    <template #header>
      <UDashboardNavbar :title="user ? (user.name || user.username) : 'Пользователь'">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="flex flex-wrap items-center gap-2">
        <UButton
          to="/users"
          icon="i-lucide-arrow-left"
          label="К пользователям"
          color="neutral"
          variant="ghost"
        />
        <UBadge
          v-if="user?.isSuperuser"
          label="Superuser"
          color="warning"
          variant="subtle"
        />
        <UBadge
          v-if="user?.isActive"
          label="Активен"
          color="success"
          variant="subtle"
        />
        <UBadge
          v-else
          label="Неактивен"
          color="neutral"
          variant="subtle"
        />
        <UBadge
          v-if="isSelf"
          label="Это вы"
          color="primary"
          variant="subtle"
        />
      </div>

      <!-- Профиль -->
      <section class="space-y-4 rounded-lg border border-default p-4">
        <h2 class="text-lg font-semibold">
          Профиль
        </h2>

        <form class="grid gap-4 sm:grid-cols-2" @submit.prevent="saveProfile">
          <UFormField label="Логин">
            <UInput v-model="profile.username" class="w-full" autocomplete="off" />
          </UFormField>

          <UFormField label="Имя">
            <UInput v-model="profile.name" class="w-full" />
          </UFormField>

          <UFormField label="Email">
            <UInput v-model="profile.email" type="email" class="w-full" />
          </UFormField>

          <div class="flex items-center">
            <UCheckbox v-model="profile.isActive" label="Активен" />
          </div>

          <UFormField label="Роли / группы" class="sm:col-span-2">
            <div class="flex flex-wrap gap-3">
              <UCheckbox
                v-for="group in groups"
                :key="group.id"
                :model-value="hasGroup(group.id)"
                :label="group.name"
                @update:model-value="toggleGroup(group.id, $event)"
              />
            </div>
          </UFormField>

          <div class="sm:col-span-2">
            <UButton
              label="Сохранить"
              color="primary"
              type="submit"
              :loading="isSaving"
            />
          </div>
        </form>
      </section>

      <!-- Пароль -->
      <section class="space-y-4 rounded-lg border border-default p-4">
        <h2 class="text-lg font-semibold">
          Смена пароля
        </h2>

        <form class="flex flex-wrap items-end gap-3" @submit.prevent="changePassword">
          <UFormField label="Новый пароль" class="min-w-64 flex-1">
            <UInput
              v-model="newPassword"
              type="password"
              class="w-full"
              autocomplete="new-password"
            />
          </UFormField>
          <UButton
            label="Изменить пароль"
            color="primary"
            variant="outline"
            type="submit"
            :loading="isChangingPassword"
          />
        </form>
      </section>

      <!-- Прогресс -->
      <section class="space-y-3">
        <div>
          <h2 class="text-lg font-semibold">
            Прогресс
          </h2>
          <p class="text-sm text-muted">
            Записи на курсы и завершённые задания. Можно добавить или удалить задание вручную.
          </p>
        </div>

        <div v-if="courses.length" class="space-y-3">
          <div
            v-for="course in courses"
            :key="course.id"
            class="rounded-lg border border-default p-4"
          >
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <p class="font-medium">
                    {{ course.name }}
                  </p>
                  <UBadge
                    v-if="courseEnrollment(course.id)"
                    label="Записан"
                    color="success"
                    variant="subtle"
                  />
                  <UBadge
                    v-else
                    label="Не записан"
                    color="neutral"
                    variant="subtle"
                  />
                  <UBadge
                    :label="`Заданий: ${courseCompletions(course.id).length} / ${courseExerciseCount(course.id)}`"
                    color="neutral"
                    variant="outline"
                  />
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-1">
                <UButton
                  v-if="!courseEnrollment(course.id)"
                  label="Записать на курс"
                  size="xs"
                  color="primary"
                  variant="soft"
                  @click="enrollCourse(course.id)"
                />
                <UButton
                  label="Добавить задание"
                  size="xs"
                  icon="i-lucide-plus"
                  color="neutral"
                  variant="soft"
                  @click="openAddCompletion(course.id)"
                />
                <UButton
                  v-if="courseCompletions(course.id).length"
                  label="Сбросить задания"
                  size="xs"
                  color="neutral"
                  variant="soft"
                  @click="askResetCourse(course.id, course.name)"
                />
                <UButton
                  v-if="courseEnrollment(course.id)"
                  label="Отписать"
                  size="xs"
                  color="error"
                  variant="soft"
                  @click="askUnenroll(course.id, course.name)"
                />
              </div>
            </div>

            <div v-if="courseCompletions(course.id).length" class="mt-3 divide-y divide-default rounded-md border border-default">
              <div
                v-for="completion in courseCompletions(course.id)"
                :key="completion.exercise_id"
                class="flex flex-wrap items-center gap-3 p-3"
              >
                <div class="min-w-0 flex-1">
                  <p class="text-sm font-medium">
                    {{ exerciseTitle(completion.exercise_id) }}
                  </p>
                  <p class="text-xs text-dimmed">
                    {{ lessonTitle(completion.lesson_id) }} · {{ formatDate(completion.completed_at) }}
                  </p>
                </div>
                <UButton
                  icon="i-lucide-trash"
                  color="error"
                  variant="ghost"
                  aria-label="Удалить задание из прогресса"
                  @click="askDeleteCompletion(completion)"
                />
              </div>
            </div>
            <p v-else class="mt-2 text-sm text-muted">
              Завершённых заданий пока нет.
            </p>
          </div>
        </div>

        <p v-else class="text-sm text-muted">
          Курсов пока нет.
        </p>
      </section>

      <!-- Удаление -->
      <section class="space-y-3 rounded-lg border border-error/40 p-4">
        <h2 class="text-lg font-semibold text-error">
          Удаление пользователя
        </h2>
        <p class="text-sm text-muted">
          {{ isSelf ? 'Нельзя удалить самого себя.' : 'Учётная запись будет удалена из Authentik без возможности восстановления.' }}
        </p>
        <UButton
          label="Удалить пользователя"
          color="error"
          variant="solid"
          :disabled="isSelf"
          @click="askDeleteUser"
        />
      </section>

      <CompletionModal
        v-model:open="completionModalOpen"
        :user-id="progressUserId"
        :courses="courses"
        :lessons="lessons"
        :exercises="exercises"
        :course-id="completionCourseId"
        @saved="onCompletionSaved"
      />

      <ConfirmModal
        v-model:open="confirmOpen"
        :title="confirmTitle"
        :description="confirmDescription"
        :confirm-label="confirmLabel"
        :loading="isConfirming"
        @confirm="runConfirm"
      />
    </template>
  </UDashboardPanel>
</template>
