import type { BlackjackAPI } from '@shared/types'

declare global {
  interface Window {
    blackjackAPI?: BlackjackAPI
  }
}

export {}
