<script setup lang="ts">
import type { AdminGroup, AdminUser } from '~/types'

const headers = useRequestHeaders(['cookie'])
const { data, status, error, refresh } = await useFetch<{ users: AdminUser[], groups: AdminGroup[] }>('/api/users', {
  headers
})

const userList = computed(() => data.value?.users ?? [])
const groupList = computed(() => data.value?.groups ?? [])

const search = ref('')
const groupFilter = ref('all')
const statusFilter = ref<'all' | 'active' | 'inactive'>('all')

const filteredUsers = computed(() => {
  const query = search.value.trim().toLowerCase()

  return userList.value.filter((user) => {
    const matchesSearch = !query
      || user.username.toLowerCase().includes(query)
      || user.name.toLowerCase().includes(query)
      || user.email.toLowerCase().includes(query)
    const matchesGroup = groupFilter.value === 'all'
      || user.groups.some(group => group.id === groupFilter.value)
    const matchesStatus = statusFilter.value === 'all'
      || (statusFilter.value === 'active' && user.isActive)
      || (statusFilter.value === 'inactive' && !user.isActive)

    return matchesSearch && matchesGroup && matchesStatus
  })
})

const groupFilterItems = computed(() => [
  { label: 'Все группы', value: 'all' },
  ...groupList.value.map(group => ({ label: group.name, value: group.id }))
])

const createModalOpen = ref(false)
</script>

<template>
  <UDashboardPanel id="users">
    <template #header>
      <UDashboardNavbar title="Пользователи">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>

        <template #right>
          <UButton label="Новый пользователь" icon="i-lucide-user-plus" @click="createModalOpen = true" />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="flex flex-wrap items-center gap-3">
        <UInput
          v-model="search"
          icon="i-lucide-search"
          placeholder="Поиск по логину, имени или email..."
          class="max-w-sm flex-1"
        />
        <USelect
          v-model="groupFilter"
          :items="groupFilterItems"
          class="min-w-44"
        />
        <USelect
          v-model="statusFilter"
          :items="[
            { label: 'Все статусы', value: 'all' },
            { label: 'Активные', value: 'active' },
            { label: 'Неактивные', value: 'inactive' }
          ]"
          class="min-w-44"
        />
      </div>

      <div v-if="status === 'pending'" class="text-sm text-muted">
        Загрузка…
      </div>

      <div v-else-if="error" class="text-sm text-error">
        Не удалось загрузить пользователей: {{ getApiError(error) }}
      </div>

      <div v-else-if="filteredUsers.length" class="divide-y divide-default rounded-lg border border-default">
        <div
          v-for="user in filteredUsers"
          :key="user.id"
          class="flex flex-wrap items-center gap-4 p-4"
        >
          <UAvatar
            :src="user.avatar"
            :alt="user.name || user.username"
            size="md"
          />

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <NuxtLink :to="`/users/${user.id}`" class="font-medium hover:text-primary">
                {{ user.name || user.username }}
              </NuxtLink>
              <UBadge
                v-if="user.isSuperuser"
                label="Superuser"
                color="warning"
                variant="subtle"
              />
              <UBadge
                v-if="user.isActive"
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
            </div>
            <p class="mt-1 text-sm text-muted">
              {{ user.username }}<template v-if="user.email">
                · {{ user.email }}
              </template>
            </p>
            <div class="mt-1 flex flex-wrap items-center gap-1.5">
              <UBadge
                v-for="group in user.groups"
                :key="group.id"
                :label="group.name"
                color="neutral"
                variant="outline"
              />
            </div>
          </div>

          <UButton
            :to="`/users/${user.id}`"
            icon="i-lucide-arrow-right"
            color="neutral"
            variant="ghost"
            aria-label="Открыть пользователя"
          />
        </div>
      </div>

      <p v-else class="text-sm text-muted">
        {{ userList.length ? 'Пользователи по фильтру не найдены.' : 'Пользователей пока нет.' }}
      </p>

      <UserModal
        v-model:open="createModalOpen"
        :groups="groupList"
        @saved="refresh"
      />
    </template>
  </UDashboardPanel>
</template>
