<script lang="ts">
import type { EmoteId } from '@shared/multiplayer/protocol'

export const EMOTE_GLYPHS: Record<EmoteId, string> = {
  clap: '👏',
  fire: '🔥',
  shock: '😱',
  drink: '🥃',
  skull: '💀',
  card: '🃏'
}
</script>

<script setup lang="ts">
import { EMOTE_IDS } from '@shared/multiplayer/protocol'
import { useI18n } from '@renderer/composables/useI18n'
import { useMultiplayerStore } from '@renderer/stores/multiplayerStore'

const mp = useMultiplayerStore()
const { t } = useI18n()

function triggerEmote(emote: EmoteId): void {
  if (!mp.inRoom || mp.reconnecting) return
  mp.sendEmote(emote)
}
</script>

<template>
  <div
    class="flex items-center gap-1 rounded-xl border border-white/10 bg-black/35 px-1.5 py-1"
    role="group"
    :aria-label="t('mp.emotesLabel')"
  >
    <button
      v-for="emote in EMOTE_IDS"
      :key="emote"
      :id="`btn-emote-${emote}`"
      type="button"
      :disabled="!mp.inRoom || mp.reconnecting"
      :title="`${t('mp.emotesLabel')}: ${EMOTE_GLYPHS[emote]}`"
      :aria-label="`${t('mp.emotesLabel')} ${emote}`"
      class="flex h-8 w-8 items-center justify-center rounded-lg text-base leading-none transition hover:bg-white/12 hover:scale-110 active:scale-90 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
      @click="triggerEmote(emote)"
    >
      {{ EMOTE_GLYPHS[emote] }}
    </button>
  </div>
</template>
