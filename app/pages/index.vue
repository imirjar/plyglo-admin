<script setup lang="ts">
import type { OverviewResponse } from '~/types'

const headers = useRequestHeaders(['cookie'])
const { data, status, error, refresh } = await useFetch<OverviewResponse>('/api/overview', {
  headers
})

function formatCount(value: number | null | undefined) {
  return value === null || value === undefined ? '—' : String(value)
}

const contentStats = computed(() => {
  const content = data.value?.content

  return [
    { label: 'Курсы', value: formatCount(content?.courses), icon: 'i-lucide-book-open' },
    { label: 'Уроки', value: formatCount(content?.lessons), icon: 'i-lucide-list-video' },
    { label: 'Диалоги', value: formatCount(content?.dialogues), icon: 'i-lucide-message-square-text' },
    { label: 'Задания', value: formatCount(content?.exercises), icon: 'i-lucide-circle-help' }
  ]
})

const userStats = computed(() => {
  const users = data.value?.users

  return [
    { label: 'Всего пользователей', value: formatCount(users?.total), icon: 'i-lucide-users' },
    { label: 'Активных', value: formatCount(users?.active), icon: 'i-lucide-user-check' },
    { label: 'Администраторов', value: formatCount(users?.admins), icon: 'i-lucide-shield-check' }
  ]
})

const courseList = computed(() => data.value?.courses ?? [])
</script>

<template>
  <UDashboardPanel id="overview">
    <template #header>
      <UDashboardNavbar title="Обзор">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>

        <template #right>
          <UButton
            icon="i-lucide-refresh-cw"
            label="Обновить"
            color="neutral"
            variant="ghost"
            :loading="status === 'pending'"
            @click="refresh()"
          />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div v-if="error" class="text-sm text-error">
        Не удалось загрузить обзор: {{ getApiError(error) }}
      </div>

      <template v-else>
        <div v-if="data?.errors.study" class="mb-4 text-sm text-error">
          Не удалось загрузить контент: {{ data.errors.study }}
        </div>

        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div
            v-for="stat in contentStats"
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
              Пользователи
            </h2>
            <UButton
              to="/users"
              label="Все пользователи"
              color="neutral"
              variant="ghost"
              trailing-icon="i-lucide-arrow-right"
            />
          </div>

          <div v-if="data?.errors.authentik" class="text-sm text-error">
            Не удалось загрузить пользователей: {{ data.errors.authentik }}
          </div>

          <div class="grid gap-4 sm:grid-cols-3">
            <div
              v-for="stat in userStats"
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
                  v-if="course.isPublished"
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
                Уроков: {{ course.lessons }} · Диалогов: {{ course.dialogues }} · Заданий: {{ course.exercises }}
              </p>
            </NuxtLink>
          </div>

          <p v-else class="text-sm text-muted">
            Курсов пока нет.
          </p>
        </div>
      </template>
    </template>
  </UDashboardPanel>
</template>
