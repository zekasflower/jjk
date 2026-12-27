<script setup>
import { ref, useTemplateRef } from 'vue'
import MuteButton from '@/components/MuteButton.vue'
import { gsap } from '@/lib/gsap'
import { switchScreens } from '@/lib/switchScreens'

// The first screen plays its own entrance. After that, the old screen stays until the
// new one is ready, and then switches to it.
let shown
let running
const leaving = []

// The mute button slams in with the list, at the end of the first screen's entrance.
const mute = useTemplateRef('mute')
const loaded = ref(false)
let arrival

function leave(screen, remove) {
  skip()
  leaving.push(remove)
}

// Picking a color or grabbing the list in the middle of a switch skips to its end.
function skip() {
  running?.progress(1)
  arrival?.progress(1)
}

function show(screen) {
  if (!shown) {
    loaded.value = true
    arrival = gsap.from(mute.value.$el, { x: innerWidth * 0.5, duration: 0.35, ease: 'power4.out', delay: 1.34, clearProps: 'transform' })
  }
  running = shown && switchScreens(shown, screen)
  shown = screen
  leaving.splice(0).forEach(remove => remove())
}
</script>

<template>
  <RouterView v-slot="{ Component, route }">
    <Transition :css="false" @leave="leave">
      <component :is="Component" :key="route.path" :entrance="!shown" @ready="show" @skip="skip" />
    </Transition>
  </RouterView>

  <div class="pointer-events-none absolute inset-x-0 top-0 h-dvh overflow-hidden" :class="{ invisible: !loaded }">
    <div class="absolute inset-y-0 left-1/2 w-[calc(var(--layout-width)*var(--px))] -translate-x-1/2">
      <MuteButton
        ref="mute"
        class="absolute
          top-50 left-327 [--scale:0.6]
          tablet:top-42 tablet:left-734 tablet:[--scale:0.8]
          sideways:top-31 sideways:left-1127 sideways:[--scale:0.7722]
          desktop:top-42 desktop:left-1832 desktop:[--scale:1]
          phone-sideways:top-6 phone-sideways:left-564 phone-sideways:[--scale:0.5]"
      />
    </div>
  </div>
</template>
