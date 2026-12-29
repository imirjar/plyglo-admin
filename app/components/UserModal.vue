<script setup lang="ts">
import type { AdminGroup } from '~/types'

const props = defineProps<{
  groups: AdminGroup[]
}>()

const emit = defineEmits<{
  saved: []
}>()

const open = defineModel<boolean>('open', { default: false })
const toast = useToast()
const isSaving = ref(false)

const state = reactive({
  username: '',
  name: '',
  email: '',
  password: '',
  isActive: true,
  groupIds: [] as string[]
})

watch(open, (value) => {
  if (!value) {
    return
  }

  state.username = ''
  state.name = ''
  state.email = ''
  state.password = ''
  state.isActive = true
  const students = props.groups.find(group => group.name === 'students')
  state.groupIds = students ? [students.id] : []
})

function hasGroup(id: string) {
  return state.groupIds.includes(id)
}

function toggleGroup(id: string, checked: boolean | 'indeterminate') {
  if (checked === true) {
    if (!state.groupIds.includes(id)) {
      state.groupIds.push(id)
    }
    return
  }
  state.groupIds = state.groupIds.filter(groupId => groupId !== id)
}

async function onSubmit() {
  if (!state.username.trim()) {
    toast.add({ title: 'Укажите логин', color: 'error' })
    return
  }
  if (!state.password) {
    toast.add({ title: 'Укажите пароль', color: 'error' })
    return
  }

  isSaving.value = true
  try {
    await $fetch('/api/users', {
      method: 'POST',
      body: {
        username: state.username.trim(),
        name: state.name.trim(),
        email: state.email.trim(),
        password: state.password,
        isActive: state.isActive,
        groupIds: state.groupIds
      }
    })

    toast.add({ title: 'Пользователь создан', color: 'success' })
    open.value = false
    emit('saved')
  } catch (error) {
    toast.add({
      title: 'Не удалось создать пользователя',
      description: getApiError(error),
      color: 'error'
    })
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <UModal v-model:open="open" title="Новый пользователь" description="Учётная запись Authentik">
    <slot />

    <template #body>
      <form class="space-y-4" @submit.prevent="onSubmit">
        <UFormField label="Логин">
          <UInput v-model="state.username" class="w-full" autocomplete="off" />
        </UFormField>

        <UFormField label="Имя">
          <UInput v-model="state.name" class="w-full" />
        </UFormField>

        <UFormField label="Email">
          <UInput v-model="state.email" type="email" class="w-full" />
        </UFormField>

        <UFormField label="Пароль">
          <UInput
            v-model="state.password"
            type="password"
            class="w-full"
            autocomplete="new-password"
          />
        </UFormField>

        <UCheckbox v-model="state.isActive" label="Активен" />

        <UFormField label="Группы (роли)">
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

        <div class="flex justify-end gap-2">
          <UButton
            label="Отмена"
            color="neutral"
            variant="subtle"
            @click="open = false"
          />
          <UButton
            label="Создать"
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
