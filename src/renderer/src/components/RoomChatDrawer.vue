<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { MAX_CHAT_HISTORY, MAX_CHAT_LENGTH } from '@shared/multiplayer/protocol'
import { useI18n } from '@renderer/composables/useI18n'
import { useMultiplayerStore } from '@renderer/stores/multiplayerStore'

const mp = useMultiplayerStore()
const { t } = useI18n()

const draft = ref('')
const listRef = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLInputElement | null>(null)

const messages = computed(() =>
  (mp.snapshot?.chat ?? []).slice(-MAX_CHAT_HISTORY)
)

const canSend = computed(
  () => mp.inRoom && !mp.reconnecting && draft.value.trim().length > 0
)

function formatTimestamp(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return ''
  }
}

function scrollToBottom(): void {
  nextTick(() => {
    if (listRef.value) {
      listRef.value.scrollTop = listRef.value.scrollHeight
    }
  })
}

function submitChat(): void {
  if (!canSend.value) return
  mp.sendChat(draft.value)
  draft.value = ''
  scrollToBottom()
}

function closeDrawer(): void {
  mp.setChatOpen(false)
}

function handleInputKeyDown(e: KeyboardEvent): void {
  e.stopPropagation()
  if (e.key === 'Escape') {
    inputRef.value?.blur()
    closeDrawer()
  }
}

watch(
  () => mp.chatOpen,
  (isOpen) => {
    if (isOpen) {
      scrollToBottom()
      nextTick(() => {
        inputRef.value?.focus()
      })
    }
  }
)

watch(
  () => messages.value[messages.value.length - 1]?.id ?? null,
  () => {
    if (mp.chatOpen) {
      scrollToBottom()
    }
  }
)
</script>

<template>
  <Transition name="rail-swap">
    <aside
      v-if="mp.chatOpen"
      id="mp-chat-drawer"
      role="dialog"
      :aria-label="t('mp.chatTitle')"
      class="modal-panel fixed left-4 bottom-[98px] z-30 flex w-80 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl text-white"
    >
      <!-- Header -->
      <div class="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
        <div class="flex items-center gap-2">
          <h3 class="text-xs font-bold uppercase tracking-wider text-[#f0d28c]">
            {{ t('mp.chatTitle') }}
          </h3>
          <span class="tabular-nums rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-white/70">
            {{ messages.length }}
          </span>
        </div>
        <button
          id="btn-close-mp-chat"
          type="button"
          class="flex h-6 w-6 items-center justify-center rounded-md border border-white/10 text-xs text-white/65 transition hover:bg-white/10 hover:text-white cursor-pointer"
          :aria-label="t('settings.close')"
          @click="closeDrawer"
        >
          ✕
        </button>
      </div>

      <!-- Message List -->
      <div
        ref="listRef"
        class="flex max-h-56 min-h-[140px] flex-col gap-2 overflow-y-auto px-3.5 py-3 text-xs"
      >
        <p
          v-if="messages.length === 0"
          class="my-auto text-center text-[11px] text-white/45"
        >
          {{ t('mp.noChat') }}
        </p>

        <div
          v-for="msg in messages"
          :key="msg.id"
          class="rounded-xl border px-2.5 py-1.5"
          :class="
            msg.seatId === mp.localSeatId
              ? 'border-[#d9b466]/35 bg-[#d9b466]/10'
              : 'border-white/8 bg-white/[0.04]'
          "
        >
          <div class="mb-0.5 flex items-center justify-between gap-2 text-[10px]">
            <span
              class="truncate font-semibold"
              :class="msg.seatId === mp.localSeatId ? 'text-[#f4da9c]' : 'text-white/85'"
            >
              {{ msg.nickname }}
            </span>
            <span class="tabular-nums shrink-0 text-white/40">
              {{ formatTimestamp(msg.timestamp) }}
            </span>
          </div>
          <p class="break-words text-xs leading-relaxed text-white/90">
            {{ msg.text }}
          </p>
        </div>
      </div>

      <!-- Plain-text Input Form -->
      <form
        class="flex items-center gap-2 border-t border-white/10 bg-black/30 p-2.5"
        @submit.prevent="submitChat"
      >
        <input
          id="input-mp-chat"
          ref="inputRef"
          v-model="draft"
          type="text"
          :maxlength="MAX_CHAT_LENGTH"
          :disabled="!mp.inRoom || mp.reconnecting"
          :placeholder="t('mp.chatPlaceholder')"
          class="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white placeholder-white/35 outline-none transition focus:border-[#d9b466]/70 disabled:opacity-50"
          @keydown="handleInputKeyDown"
        />
        <button
          id="btn-send-mp-chat"
          type="submit"
          :disabled="!canSend"
          class="shrink-0 rounded-lg bg-[#d9b466] px-3 py-1.5 text-xs font-bold text-[#171207] transition hover:bg-[#f0d28c] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          {{ t('mp.sendChat') }}
        </button>
      </form>
    </aside>
  </Transition>
</template>
