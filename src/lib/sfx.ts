// lib/sfx.ts — Serendy short UI sound effects (DI 7.6 touchpoints only).
//
// Single dedicated player per effect, created lazily through `createAudioPlayer`
// (expo-audio) and reused for the lifetime of the app. The web build is skipped
// entirely and every call is fire-and-forget: this module must never throw and
// must never block the press that triggered it.
//
// Swap the files in `assets/sfx/` for real masters — the names below are the
// contract, so no code change is needed.

import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { Platform } from 'react-native';

export type SfxName = 'saveOn' | 'saveOff' | 'error' | 'send';

const SOURCE: Record<SfxName, number> = {
  saveOn: require('@/assets/sfx/save-on.wav'),
  saveOff: require('@/assets/sfx/save-off.wav'),
  error: require('@/assets/sfx/error.wav'),
  send: require('@/assets/sfx/send.wav'),
};

const players: Partial<Record<SfxName, AudioPlayer>> = {};

function getPlayer(name: SfxName): AudioPlayer | null {
  const cached = players[name];
  if (cached) {
    return cached;
  }
  try {
    const player = createAudioPlayer(SOURCE[name]);
    players[name] = player;
    return player;
  } catch {
    return null;
  }
}

/** Play a UI sound effect. No-op on web, and never throws. */
export function playSfx(name: SfxName): void {
  if (Platform.OS === 'web') {
    return;
  }
  try {
    const player = getPlayer(name);
    if (!player) {
      return;
    }
    // Rewind first so a repeated effect (rapid save/unsave) replays from the start.
    void player.seekTo(0).catch(() => {});
    player.play();
  } catch {
    // Audio is a garnish — never let it break the interaction.
  }
}
