import type { SkillsetAPI } from '../preload/index'

declare global {
  interface Window {
    skillset: SkillsetAPI
  }
}

export {}
