<script setup>
import { switchScreens } from '@/lib/switchScreens'

// The first screen plays its own entrance. After that, the old screen stays until the
// new one is ready, and then switches to it.
let shown
let running
const leaving = []

function leave(screen, remove) {
  skip()
  leaving.push(remove)
}

// Picking a color or grabbing the list in the middle of a switch skips to its end.
function skip() {
  running?.progress(1)
}

function show(screen) {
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
</template>
