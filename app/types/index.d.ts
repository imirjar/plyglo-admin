export interface SessionUser {
  id: string
  name: string
  email: string
  groups: string[]
  avatar?: string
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

export interface Exercise {
  id: string
  lesson_id?: string
  data: string[]
  position?: number
  updated: string
}
