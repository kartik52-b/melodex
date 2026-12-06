export const NETWORK_ERROR_MESSAGE = 'Network problem. Check your connection and try again.'

type AuthErrorLike = { code?: string; status?: number }

const MESSAGES_BY_CODE: Record<string, string> = {
  invalid_credentials: 'Wrong email or password.',
  email_not_confirmed: 'Confirm your email first. Open the link we sent you, then log in.',
  user_already_exists: 'An account with this email already exists. Log in instead.',
  email_exists: 'An account with this email already exists. Log in instead.',
  weak_password: 'That password is too weak. Use at least 8 characters.',
  over_request_rate_limit: 'Too many attempts. Wait a minute and try again.',
  over_email_send_rate_limit: 'Too many emails sent. Wait a minute and try again.',
}

const RATE_LIMITED_MESSAGE = MESSAGES_BY_CODE.over_request_rate_limit
const UNEXPECTED_MESSAGE = 'Something went wrong on our side. Try again in a moment.'

export function mapAuthError(error: AuthErrorLike): string {
  if (error.code && MESSAGES_BY_CODE[error.code]) return MESSAGES_BY_CODE[error.code]
  if (error.status === 429) return RATE_LIMITED_MESSAGE
  return UNEXPECTED_MESSAGE
}
