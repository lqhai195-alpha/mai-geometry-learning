import { runtimeEnvValue } from './runtimeEnv'

function enabled(name: string): boolean {
  return runtimeEnvValue(name)?.toLowerCase() === 'true'
}

export function managementV2Flags() {
  return {
    write: enabled('MANAGEMENT_V2_WRITE'),
    read: enabled('MANAGEMENT_V2_READ'),
    ui: enabled('MANAGEMENT_V2_UI'),
  }
}

export function isManagementV2WriteEnabled(): boolean {
  return managementV2Flags().write
}

export function isManagementV2ReadEnabled(): boolean {
  return managementV2Flags().read
}

export function isManagementV2UiEnabled(): boolean {
  return managementV2Flags().ui
}
