<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import type { SessionUser } from '~/types'

const props = defineProps<{
  collapsed?: boolean
  user?: SessionUser | null
}>()

const colorMode = useColorMode()

const name = computed(() => props.user?.name || 'Пользователь')
const avatar = computed(() => ({
  src: props.user?.avatar,
  alt: name.value
}))

const items = computed<DropdownMenuItem[][]>(() => [
  [{
    type: 'label',
    label: name.value,
    avatar: avatar.value
  }],
  [{
    label: 'Светлая тема',
    icon: 'i-lucide-sun',
    type: 'checkbox',
    checked: colorMode.value === 'light',
    onSelect(e) {
      e.preventDefault()
      colorMode.preference = 'light'
    }
  }, {
    label: 'Тёмная тема',
    icon: 'i-lucide-moon',
    type: 'checkbox',
    checked: colorMode.value === 'dark',
    onSelect(e) {
      e.preventDefault()
      colorMode.preference = 'dark'
    }
  }],
  [{
    label: 'Выйти',
    icon: 'i-lucide-log-out',
    color: 'error',
    onSelect() {
      if (import.meta.client) {
        window.location.href = '/auth/logout'
      }
    }
  }]
])
</script>

<template>
  <UDropdownMenu
    :items="items"
    :content="{ align: 'center', collisionPadding: 12 }"
    :ui="{ content: collapsed ? 'w-48' : 'w-(--reka-dropdown-menu-trigger-width)' }"
  >
    <UButton
      v-bind="{
        ...avatar,
        label: collapsed ? undefined : name,
        trailingIcon: collapsed ? undefined : 'i-lucide-chevrons-up-down'
      }"
      color="neutral"
      variant="ghost"
      block
      :square="collapsed"
      class="data-[state=open]:bg-elevated"
      :ui="{
        trailingIcon: 'text-dimmed'
      }"
    />
  </UDropdownMenu>
</template>
