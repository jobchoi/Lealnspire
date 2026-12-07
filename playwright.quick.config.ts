import { defineConfig } from '@playwright/test'
import fullConfig from './playwright.config'

export default defineConfig(fullConfig, {
  projects: fullConfig.projects?.map(project => (
    project.name === 'desktop' ? project : { ...project, grep: /@smoke/ }
  )),
})
