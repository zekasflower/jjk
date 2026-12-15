<script setup>
defineProps({
  character: { type: Object, required: true },
  selected: Boolean,
})
</script>

<template>
  <div
    :data-theme="`${character.id}-1`"
    class="relative text-foreground uppercase [--line:--spacing(4)]"
    :class="selected
      ? 'h-92 w-401.25 drop-shadow-ink-10 [--slant:--spacing(17.25)]'
      : 'h-80 w-335 [--slant:--spacing(15)]'"
  >
    <div class="slanted absolute inset-0 bg-ink">
      <div class="slanted-inside absolute inset-0 bg-background"></div>
    </div>

    <div class="slanted absolute inset-y-0 left-0 bg-ink" :class="selected ? 'w-123.25' : 'w-107'">
      <img :src="character.face" alt="" class="slanted-inside size-full bg-background" />
    </div>

    <span
      class="absolute top-1/2 -translate-y-1/2"
      :class="selected ? 'left-137 type-bar-name-selected' : 'left-122 type-bar-name'"
    >{{ character.name }}</span>
    <span
      class="absolute top-1/2 -translate-y-1/2 opacity-60"
      :class="selected ? 'right-30.25 type-bar-number-selected' : 'right-29 type-bar-number'"
    >{{ character.number }}</span>
  </div>
</template>
