export interface SessionUser {
  id: string
  name: string
  email: string
  groups: string[]
  avatar?: string
  isSuperuser?: boolean
}

export interface Course {
  id: string
  name: string
  description: string
  updated: string
  logo_path?: string
  is_published?: boolean
}

export interface Lesson {
  id: string
  course_id?: string
  title: string
  description: string
  updated: string
  position?: number
  dialogs?: Dialogue[]
  exercises?: Exercise[]
}

export interface Dialogue {
  id: string
  lesson_id?: string
  text: string
  image_svg?: string
  position?: number
  updated: string
}

export interface AdminGroup {
  id: string
  name: string
}

export interface AdminUser {
  id: string
  uid: string
  username: string
  name: string
  email: string
  isActive: boolean
  isSuperuser: boolean
  avatar?: string
  lastLogin?: string
  groups: AdminGroup[]
}

export interface Enrollment {
  user_id: string
  course_id: string
  enrolled_at: string
  completed_at?: string
}

export interface ExerciseCompletion {
  user_id: string
  course_id: string
  lesson_id: string
  exercise_id: string
  completed_at: string
}

export interface Exercise {
  id: string
  lesson_id?: string
  data: string[]
  position?: number
  updated: string
}

export interface OverviewCourse {
  id: string
  name: string
  description: string
  updated: string
  isPublished: boolean
  lessons: number
  dialogues: number
  exercises: number
}

export interface OverviewResponse {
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
