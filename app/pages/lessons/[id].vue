<script setup lang="ts">
import type { Dialogue, Exercise, Lesson } from '~/types'

const route = useRoute()
const lessonId = computed(() => String(route.params.id))
const toast = useToast()

const { data: lesson, refresh } = await useBackendFetch<Lesson>(
  'study',
  () => `/lessons/${encodeURIComponent(lessonId.value)}`
)

if (!lesson.value) {
  throw createError({ statusCode: 404, statusMessage: 'Урок не найден' })
}

const dialogList = computed(() => lesson.value?.dialogs ?? [])
const exerciseList = computed(() => lesson.value?.exercises ?? [])

const dialogueModalOpen = ref(false)
const editingDialogue = ref<Dialogue | null>(null)

const exerciseModalOpen = ref(false)
const editingExercise = ref<Exercise | null>(null)

const deleteOpen = ref(false)
const deleteTarget = ref<{ kind: 'dialogue' | 'exercise', id: string, title: string } | null>(null)
const isDeleting = ref(false)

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

function openDeleteDialogue(dialogue: Dialogue) {
  deleteTarget.value = {
    kind: 'dialogue',
    id: dialogue.id,
    title: dialogue.text.slice(0, 60)
  }
  deleteOpen.value = true
}

function openDeleteExercise(exercise: Exercise) {
  deleteTarget.value = {
    kind: 'exercise',
    id: exercise.id,
    title: exercise.data[0] ?? 'Задание'
  }
  deleteOpen.value = true
}

async function confirmDelete() {
  if (!deleteTarget.value) {
    return
  }

  const target = deleteTarget.value
  const path = target.kind === 'dialogue' ? `/dialogues/${target.id}` : `/exercises/${target.id}`

  isDeleting.value = true
  try {
    await backendRequest('study', path, { method: 'DELETE' })
    toast.add({
      title: target.kind === 'dialogue' ? 'Диалог удалён' : 'Задание удалено',
      color: 'success'
    })
    deleteOpen.value = false
    deleteTarget.value = null
    await refresh()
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
</script>

<template>
  <UDashboardPanel id="lesson">
    <template #header>
      <UDashboardNavbar :title="lesson?.title || 'Урок'">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="flex flex-wrap items-center gap-3">
        <UButton
          :to="lesson?.course_id ? `/courses/${lesson.course_id}` : '/courses'"
          icon="i-lucide-arrow-left"
          label="К курсу"
          color="neutral"
          variant="ghost"
        />
      </div>

      <p class="text-sm text-muted">
        {{ lesson?.description || 'Без описания' }}
      </p>

      <div class="mt-6 space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-semibold">
            Диалоги
          </h2>
          <UButton label="Добавить диалог" icon="i-lucide-plus" @click="openCreateDialogue" />
        </div>

        <div v-if="dialogList.length" class="divide-y divide-default rounded-lg border border-default">
          <div
            v-for="dialogue in dialogList"
            :key="dialogue.id"
            class="flex flex-wrap items-start gap-4 p-4"
          >
            <UBadge :label="`#${dialogue.position ?? 0}`" color="neutral" variant="subtle" />
            <div class="min-w-0 flex-1">
              <p class="whitespace-pre-line text-sm">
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
                @click="openDeleteDialogue(dialogue)"
              />
            </div>
          </div>
        </div>

        <p v-else class="text-sm text-muted">
          Диалогов пока нет.
        </p>
      </div>

      <div class="mt-6 space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-semibold">
            Задания
          </h2>
          <UButton label="Добавить задание" icon="i-lucide-plus" @click="openCreateExercise" />
        </div>

        <div v-if="exerciseList.length" class="divide-y divide-default rounded-lg border border-default">
          <div
            v-for="exercise in exerciseList"
            :key="exercise.id"
            class="flex flex-wrap items-start gap-4 p-4"
          >
            <UBadge :label="`#${exercise.position ?? 0}`" color="neutral" variant="subtle" />
            <div class="min-w-0 flex-1">
              <p class="text-sm font-medium">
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
                @click="openDeleteExercise(exercise)"
              />
            </div>
          </div>
        </div>

        <p v-else class="text-sm text-muted">
          Заданий пока нет.
        </p>
      </div>

      <DialogueModal
        v-model:open="dialogueModalOpen"
        :lesson-id="lessonId"
        :dialogue="editingDialogue"
        @saved="refresh"
      />

      <ExerciseModal
        v-model:open="exerciseModalOpen"
        :lesson-id="lessonId"
        :exercise="editingExercise"
        @saved="refresh"
      />

      <ConfirmModal
        v-model:open="deleteOpen"
        :title="`Удалить ${deleteTarget?.kind === 'dialogue' ? 'диалог' : 'задание'}?`"
        :description="deleteTarget?.title"
        :loading="isDeleting"
        @confirm="confirmDelete"
      />
    </template>
  </UDashboardPanel>
</template>
