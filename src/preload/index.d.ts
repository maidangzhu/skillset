import type { SkillsetAPI } from './index'

declare global {
  interface Window {
    skillset: SkillsetAPI
  }
}
