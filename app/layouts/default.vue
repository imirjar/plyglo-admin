<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'
import type { SessionUser } from '~/types'

const open = ref(false)
const headers = useRequestHeaders(['cookie'])
const { data: user } = await useFetch<SessionUser>('/api/me', {
  key: 'session-user',
  headers
})

const links: NavigationMenuItem[] = [{
  label: 'Обзор',
  icon: 'i-lucide-layout-dashboard',
  to: '/',
  onSelect: () => {
    open.value = false
  }
}, {
  label: 'Курсы',
  icon: 'i-lucide-book-open',
  to: '/courses',
  onSelect: () => {
    open.value = false
  }
}, {
  label: 'Пользователи',
  icon: 'i-lucide-users',
  to: '/users',
  onSelect: () => {
    open.value = false
  }
}]
</script>

<template>
  <UDashboardGroup unit="rem">
    <UDashboardSidebar
      id="default"
      v-model:open="open"
      collapsible
      resizable
      class="bg-elevated/25"
      :ui="{ footer: 'lg:border-t lg:border-default' }"
    >
      <template #header="{ collapsed }">
        <NuxtLink to="/" class="flex items-center gap-2 px-2 py-1.5 font-semibold">
          <UIcon name="i-lucide-graduation-cap" class="size-6 shrink-0 text-primary" />
          <span v-if="!collapsed">Plyglo</span>
        </NuxtLink>
      </template>

      <template #default="{ collapsed }">
        <UNavigationMenu
          :collapsed="collapsed"
          :items="links"
          orientation="vertical"
          tooltip
          popover
        />
      </template>

      <template #footer="{ collapsed }">
        <UserMenu :collapsed="collapsed" :user="user" />
      </template>
    </UDashboardSidebar>

    <slot />
  </UDashboardGroup>
</template>
