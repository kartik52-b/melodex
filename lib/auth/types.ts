export type AuthState =
  | { status: 'idle' }
  | { status: 'error'; message: string }
  | { status: 'success'; next: string }
  | { status: 'check-email'; email: string }

export type ProfileState =
  | { status: 'idle' }
  | { status: 'error'; message: string }
  | { status: 'saved'; displayName: string }

export const IDLE_AUTH_STATE: AuthState = { status: 'idle' }
export const IDLE_PROFILE_STATE: ProfileState = { status: 'idle' }
