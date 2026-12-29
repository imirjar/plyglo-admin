import type { H3Event } from 'h3'

interface StudyCourse {
  id: string
  name: string
  description: string
  updated: string
  is_published?: boolean
}

interface StudyLesson {
  id: string
  course_id?: string
}

interface StudyDialogue {
  id: string
  lesson_id?: string
}

interface StudyExercise {
  id: string
  lesson_id?: string
}

interface OverviewCourse {
  id: string
  name: string
  description: string
  updated: string
  isPublished: boolean
  lessons: number
  dialogues: number
  exercises: number
}

interface OverviewResponse {
  content: {
    courses: number
    lessons: number
    dialogues: number
    exercises: number
  } | null
  users: {
    total: number
    active: number
    admins: number
  } | null
  courses: OverviewCourse[]
  errors: {
    study?: string
    authentik?: string
  }
}

function errorMessage(error: unknown) {
  if (error && typeof error === 'object') {
    const record = error as {
      statusMessage?: string
      message?: string
      data?: { statusMessage?: string, message?: string }
    }
    return record.statusMessage
      || record.data?.statusMessage
      || record.message
      || 'Не удалось загрузить данные'
  }

  return 'Не удалось загрузить данные'
}

async function fetchStudyList<T>(event: H3Event, path: string): Promise<T[]> {
  const config = useRuntimeConfig(event)
  const base = String(config.studyUrl).replace(/\/$/, '')

  const response = await fetch(`${base}${path}`, {
    headers: { Accept: 'application/json' }
  })

  if (!response.ok) {
    throw createError({
      statusCode: response.status,
      statusMessage: `study ${path}: ${response.statusText || response.status}`
    })
  }

  return await response.json() as T[]
}

export default defineEventHandler(async (event): Promise<OverviewResponse> => {
  const [studyResult, usersResult] = await Promise.allSettled([
    Promise.all([
      fetchStudyList<StudyCourse>(event, '/courses'),
      fetchStudyList<StudyLesson>(event, '/lessons'),
      fetchStudyList<StudyDialogue>(event, '/dialogues'),
      fetchStudyList<StudyExercise>(event, '/exercises')
    ]),
    Promise.all([
      fetchAuthentikGroups(event),
      fetchAuthentikUsersRaw(event)
    ])
  ])

  const errors: OverviewResponse['errors'] = {}

  let content: OverviewResponse['content'] = null
  let courses: OverviewCourse[] = []

  if (studyResult.status === 'fulfilled') {
    const [courseList, lessonList, dialogueList, exerciseList] = studyResult.value

    const lessonCourse = new Map<string, string>()
    for (const lesson of lessonList) {
      if (lesson.course_id) {
        lessonCourse.set(lesson.id, lesson.course_id)
      }
    }

    const courseStats = new Map<string, { lessons: number, dialogues: number, exercises: number }>()
    for (const course of courseList) {
      courseStats.set(course.id, { lessons: 0, dialogues: 0, exercises: 0 })
    }

    for (const lesson of lessonList) {
      if (lesson.course_id) {
        const stats = courseStats.get(lesson.course_id)
        if (stats) {
          stats.lessons += 1
        }
      }
    }

    for (const dialogue of dialogueList) {
      const courseId = dialogue.lesson_id ? lessonCourse.get(dialogue.lesson_id) : undefined
      const stats = courseId ? courseStats.get(courseId) : undefined
      if (stats) {
        stats.dialogues += 1
      }
    }

    for (const exercise of exerciseList) {
      const courseId = exercise.lesson_id ? lessonCourse.get(exercise.lesson_id) : undefined
      const stats = courseId ? courseStats.get(courseId) : undefined
      if (stats) {
        stats.exercises += 1
      }
    }

    content = {
      courses: courseList.length,
      lessons: lessonList.length,
      dialogues: dialogueList.length,
      exercises: exerciseList.length
    }

    courses = courseList.map(course => ({
      id: course.id,
      name: course.name,
      description: course.description,
      updated: course.updated,
      isPublished: course.is_published === true,
      lessons: courseStats.get(course.id)?.lessons ?? 0,
      dialogues: courseStats.get(course.id)?.dialogues ?? 0,
      exercises: courseStats.get(course.id)?.exercises ?? 0
    }))
  } else {
    errors.study = errorMessage(studyResult.reason)
  }

  let users: OverviewResponse['users'] = null

  if (usersResult.status === 'fulfilled') {
    const [groups, rawUsers] = usersResult.value
    const normalized = rawUsers.map(user => normalizeAuthentikUser(user, groups))
    const admins = normalized.filter(user => user.isSuperuser || user.groups.some(group => group.name === 'admins'))

    users = {
      total: normalized.length,
      active: normalized.filter(user => user.isActive).length,
      admins: admins.length
    }
  } else {
    errors.authentik = errorMessage(usersResult.reason)
  }

  return { content, users, courses, errors }
})
