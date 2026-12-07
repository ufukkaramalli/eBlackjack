<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { LOUNGE_ORDER, LOUNGES } from '@shared/engine/lounges'
import {
  MAX_MP_SEATS,
  MAX_NICKNAME_LENGTH,
  MIN_MP_SEATS,
  STARTING_BANKROLL_OPTIONS,
  isValidWsUrl,
  normalizeRoomCode,
  sanitizeNickname
} from '@shared/multiplayer/protocol'
import type { LoungeId } from '@shared/types'
import { useI18n } from '@renderer/composables/useI18n'
import { useGameStore } from '@renderer/stores/gameStore'
import { useMultiplayerStore } from '@renderer/stores/multiplayerStore'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const store = useGameStore()
const mp = useMultiplayerStore()
const { t } = useI18n()

const SEAT_OPTIONS = Array.from(
  { length: MAX_MP_SEATS - MIN_MP_SEATS + 1 },
  (_, idx) => MIN_MP_SEATS + idx
)

const activeTab = ref<'create' | 'join'>('create')
const nickname = ref('')
const selectedLoungeId = ref<LoungeId>('lounge')
const startingBankroll = ref<number>(1000)
const maxSeats = ref<number>(4)
const fillWithAi = ref<boolean>(true)
const roomCode = ref('')
const serverUrlOpen = ref(false)
const serverUrlInput = ref('')
const localError = ref<string | null>(null)

const displayError = computed(() => localError.value ?? mp.errorMessage)

function syncFormFromStore(): void {
  nickname.value = store.settings.multiplayerNickname || ''
  serverUrlInput.value = mp.serverUrl
  selectedLoungeId.value = store.settings.loungeId
  startingBankroll.value = (STARTING_BANKROLL_OPTIONS as readonly number[]).includes(
    store.settings.startingBankroll
  )
    ? store.settings.startingBankroll
    : 1000
  localError.value = null
  mp.clearError()
}

function handleClose(): void {
  if (mp.connecting && !mp.inRoom) {
    mp.cancelConnecting()
  }
  localError.value = null
  mp.clearError()
  emit('close')
}

function switchTab(tab: 'create' | 'join'): void {
  if (mp.connecting) return
  activeTab.value = tab
  localError.value = null
  mp.clearError()
}

function clearInlineError(): void {
  if (localError.value) localError.value = null
  if (mp.errorMessage) mp.clearError()
}

function validateCommonFields(): { cleanNickname: string; cleanUrl: string } | null {
  const cleanNickname = sanitizeNickname(nickname.value)
  if (!cleanNickname) {
    localError.value = t('mp.err.INVALID_PAYLOAD')
    return null
  }

  const cleanUrl = serverUrlInput.value.trim()
  if (!isValidWsUrl(cleanUrl)) {
    serverUrlOpen.value = true
    localError.value = t('settings.multiplayerServerUrlHint')
    return null
  }

  return { cleanNickname, cleanUrl }
}

async function handleSubmit(): Promise<void> {
  if (activeTab.value === 'create') {
    await handleCreateSubmit()
  } else {
    await handleJoinSubmit()
  }
}

async function handleCreateSubmit(): Promise<void> {
  if (mp.connecting) return
  localError.value = null
  mp.clearError()

  const common = validateCommonFields()
  if (!common) return

  await mp.createRoom({
    nickname: common.cleanNickname,
    loungeId: selectedLoungeId.value,
    startingBankroll: startingBankroll.value,
    maxSeats: maxSeats.value,
    fillWithAi: fillWithAi.value,
    serverUrl: common.cleanUrl
  })
}

async function handleJoinSubmit(): Promise<void> {
  if (mp.connecting) return
  localError.value = null
  mp.clearError()

  const common = validateCommonFields()
  if (!common) return

  const normalized = normalizeRoomCode(roomCode.value)
  if (!/^[A-Z0-9]{1,16}$/.test(normalized)) {
    localError.value = t('mp.err.INVALID_PAYLOAD')
    return
  }

  await mp.joinRoom({
    roomCode: normalized,
    nickname: common.cleanNickname,
    serverUrl: common.cleanUrl
  })
}

function handleKeyDown(e: KeyboardEvent): void {
  if (!props.open) return
  if (e.key === 'Escape') {
    e.stopPropagation()
    handleClose()
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      syncFormFromStore()
    }
  },
  { immediate: true }
)

watch(
  () => mp.inRoom,
  (inRoom) => {
    if (inRoom && props.open) {
      localError.value = null
      emit('close')
    }
  }
)

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeyDown)
})
</script>

<template>
  <Transition name="fade">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      @click.self="handleClose"
    >
      <div
        role="dialog"
        aria-modal="true"
        :aria-label="t('mp.modalTitle')"
        class="modal-panel max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl p-6 text-white"
      >
        <!-- Header -->
        <div class="mb-5 flex items-center justify-between border-b border-white/10 pb-3.5">
          <div class="flex items-center gap-2.5">
            <h2 class="font-casino text-xl font-bold text-[#f7f2e7]">
              {{ t('mp.modalTitle') }}
            </h2>
            <span class="rounded-full border border-[#d9b466]/50 bg-[#d9b466]/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#f3d796]">
              {{ t('mp.lobbyBadge') }}
            </span>
          </div>
          <button
            id="btn-close-mp-modal"
            type="button"
            class="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-white/70 transition hover:bg-white/10 hover:text-white cursor-pointer"
            :aria-label="t('settings.close')"
            @click="handleClose"
          >
            ✕
          </button>
        </div>

        <!-- Inline Error Banner -->
        <div
          v-if="displayError"
          id="mp-entry-error"
          role="alert"
          class="mb-4 flex items-start gap-2 rounded-xl border border-red-400/35 bg-red-500/15 px-3.5 py-2.5 text-xs text-red-200"
        >
          <span class="shrink-0 font-bold text-red-300">!</span>
          <span class="leading-relaxed">{{ displayError }}</span>
        </div>

        <!-- Create / Join Room Form -->
        <form class="space-y-4" @submit.prevent="handleSubmit">
          <!-- Nickname -->
          <div>
            <label
              for="input-mp-nickname"
              class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/65"
            >
              {{ t('mp.nicknameLabel') }}
            </label>
            <input
              id="input-mp-nickname"
              v-model="nickname"
              type="text"
              :maxlength="MAX_NICKNAME_LENGTH"
              :disabled="mp.connecting"
              :placeholder="t('mp.nicknamePlaceholder')"
              class="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white placeholder-white/35 outline-none transition focus:border-[#d9b466]/70 focus:bg-black/50 disabled:opacity-60"
              @input="clearInlineError"
            />
          </div>

          <!-- Mode Tabs -->
          <div class="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-black/30 p-1">
            <button
              id="mp-tab-create"
              type="button"
              :disabled="mp.connecting"
              class="rounded-lg py-2 text-xs font-semibold transition cursor-pointer disabled:cursor-not-allowed"
              :class="
                activeTab === 'create'
                  ? 'bg-[#d9b466] text-[#171207] shadow'
                  : 'text-white/70 hover:bg-white/[0.06] hover:text-white'
              "
              @click="switchTab('create')"
            >
              {{ t('mp.tabCreate') }}
            </button>
            <button
              id="mp-tab-join"
              type="button"
              :disabled="mp.connecting"
              class="rounded-lg py-2 text-xs font-semibold transition cursor-pointer disabled:cursor-not-allowed"
              :class="
                activeTab === 'join'
                  ? 'bg-[#d9b466] text-[#171207] shadow'
                  : 'text-white/70 hover:bg-white/[0.06] hover:text-white'
              "
              @click="switchTab('join')"
            >
              {{ t('mp.tabJoin') }}
            </button>
          </div>

          <template v-if="activeTab === 'create'">
              <!-- Lounge Rules -->
              <div>
                <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/65">
                  {{ t('mp.loungeLabel') }}
                </label>
                <div class="grid grid-cols-2 gap-2">
                  <button
                    v-for="id in LOUNGE_ORDER"
                    :key="id"
                    :id="`mp-lounge-${id}`"
                    type="button"
                    :disabled="mp.connecting"
                    class="rounded-xl border px-3 py-2 text-left transition cursor-pointer disabled:opacity-60"
                    :class="
                      selectedLoungeId === id
                        ? 'border-[#d9b466] bg-[#d9b466]/15 text-[#f7e7ba]'
                        : 'border-white/10 bg-white/[0.03] text-white/75 hover:bg-white/[0.07]'
                    "
                    @click="selectedLoungeId = id"
                  >
                    <div class="truncate text-xs font-semibold">{{ t(LOUNGES[id].nameKey) }}</div>
                    <div class="tabular-nums text-[10px] opacity-70">
                      ${{ LOUNGES[id].minBet }}–${{ LOUNGES[id].maxBet.toLocaleString('en-US') }} ·
                      {{ LOUNGES[id].defaultDeckCount }}D
                    </div>
                  </button>
                </div>
              </div>

              <!-- Starting Bankroll -->
              <div>
                <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/65">
                  {{ t('mp.startingBankrollLabel') }}
                </label>
                <div class="grid grid-cols-4 gap-2">
                  <button
                    v-for="amount in STARTING_BANKROLL_OPTIONS"
                    :key="amount"
                    :id="`mp-bankroll-${amount}`"
                    type="button"
                    :disabled="mp.connecting"
                    class="tabular-nums rounded-xl border py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                    :class="
                      startingBankroll === amount
                        ? 'border-[#d9b466] bg-[#d9b466]/15 text-[#f7e7ba]'
                        : 'border-white/10 bg-white/[0.03] text-white/75 hover:bg-white/[0.07]'
                    "
                    @click="startingBankroll = amount"
                  >
                    ${{ amount.toLocaleString('en-US') }}
                  </button>
                </div>
              </div>

              <!-- Max Seats -->
              <div>
                <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/65">
                  {{ t('mp.maxSeatsLabel') }}
                </label>
                <div class="grid grid-cols-4 gap-2">
                  <button
                    v-for="seats in SEAT_OPTIONS"
                    :key="seats"
                    :id="`mp-seats-${seats}`"
                    type="button"
                    :disabled="mp.connecting"
                    class="tabular-nums rounded-xl border py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                    :class="
                      maxSeats === seats
                        ? 'border-[#d9b466] bg-[#d9b466]/15 text-[#f7e7ba]'
                        : 'border-white/10 bg-white/[0.03] text-white/75 hover:bg-white/[0.07]'
                    "
                    @click="maxSeats = seats"
                  >
                    {{ seats }}
                  </button>
                </div>
              </div>

              <!-- Fill Empty Seats with AI -->
              <label
                for="input-mp-fill-ai"
                class="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs font-medium text-white/85 cursor-pointer hover:bg-white/[0.06]"
              >
                <span>{{ t('mp.fillWithAiLabel') }}</span>
                <input
                  id="input-mp-fill-ai"
                  v-model="fillWithAi"
                  type="checkbox"
                  :disabled="mp.connecting"
                  class="h-4 w-4 accent-[#d9b466] cursor-pointer"
                />
              </label>
            </template>

            <!-- Join Room Code -->
            <div v-else>
              <label
                for="input-mp-room-code"
                class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/65"
              >
                {{ t('mp.roomCodeLabel') }}
              </label>
              <input
                id="input-mp-room-code"
                v-model="roomCode"
                type="text"
                maxlength="24"
                :disabled="mp.connecting"
                :placeholder="t('mp.roomCodePlaceholder')"
                class="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 font-mono text-sm uppercase tracking-wider text-white placeholder-white/35 outline-none transition focus:border-[#d9b466]/70 focus:bg-black/50 disabled:opacity-60"
                @input="clearInlineError"
              />
            </div>

            <!-- Collapsible Server URL -->
            <div class="rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5">
              <button
                id="btn-mp-toggle-server-url"
                type="button"
                class="flex w-full items-center justify-between text-xs font-medium text-white/70 hover:text-white cursor-pointer"
                @click="serverUrlOpen = !serverUrlOpen"
              >
                <span>{{ t('mp.serverUrlLabel') }}</span>
                <span class="max-w-[200px] truncate font-mono text-[11px] text-white/50">
                  {{ serverUrlInput }}
                </span>
              </button>
              <div v-if="serverUrlOpen" class="mt-2.5">
                <input
                  id="input-mp-entry-server-url"
                  v-model="serverUrlInput"
                  type="text"
                  :disabled="mp.connecting"
                  placeholder="ws://localhost:3121"
                  class="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 font-mono text-xs text-white placeholder-white/35 outline-none transition focus:border-[#d9b466]/70 disabled:opacity-60"
                  @input="clearInlineError"
                />
                <p class="mt-1 text-[11px] text-white/45">
                  {{ t('settings.multiplayerServerUrlHint') }}
                </p>
              </div>
            </div>

            <!-- Submit Button -->
            <button
              :id="activeTab === 'create' ? 'btn-mp-create' : 'btn-mp-join'"
              type="submit"
              :disabled="mp.connecting"
              class="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#e7c578] to-[#b88c38] py-2.5 text-sm font-bold tracking-wide text-[#1a1306] shadow-lg transition hover:brightness-110 active:scale-[0.99] disabled:opacity-65 cursor-pointer disabled:cursor-not-allowed"
            >
              <svg
                v-if="mp.connecting"
                class="h-4 w-4 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  class="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  stroke-width="3"
                />
                <path
                  class="opacity-85"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
                />
              </svg>
              <span>
                {{
                  mp.connecting
                    ? t('mp.connecting')
                    : activeTab === 'create'
                      ? t('mp.createBtn')
                      : t('mp.joinBtn')
                }}
              </span>
            </button>
        </form>
      </div>
    </div>
  </Transition>
</template>
