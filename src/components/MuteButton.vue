<script setup>
import { muted } from '@/lib/sounds'
</script>

<template>
  <!-- Like the swatches, a mouse click leaves the focus alone. The button takes taps a
       little outside its edges, as it is small on a phone. -->
  <button
    type="button"
    aria-label="Mute sounds"
    :aria-pressed="muted"
    class="pointer-events-auto cursor-pointer before:absolute before:-inset-8"
    @mousedown.prevent
    @click="muted = !muted"
  >
    <span class="block drop-shadow-ink-6 [--spacing:calc(var(--px)*var(--scale))]">
      <span class="slanted relative block h-56 w-76 bg-ink [--line:--spacing(4)] [--slant:--spacing(10.5)]">
        <span class="slanted-inside absolute inset-0 bg-white"></span>
        <svg viewBox="0 0 48 36" aria-hidden="true" class="absolute inset-0 m-auto h-30 w-40 -skew-x-[10.6deg] fill-none stroke-ink stroke-[4.5]">
          <path d="M2 12h8L22 3v30l-12-9H2Z" class="fill-ink stroke-none" />
          <path :d="muted ? 'm30 11 14 14m0-14L30 25' : 'm29 11 5 7-5 7m8-20 8 13-8 13'" />
        </svg>
      </span>
    </span>
  </button>
</template>
