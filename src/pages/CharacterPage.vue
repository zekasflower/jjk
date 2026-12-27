<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'
import CharacterBar from '@/components/CharacterBar.vue'
import { characters } from '@/data/characters'
import { gsap } from '@/lib/gsap'
import { kick } from '@/lib/kick'
import { pickedColors } from '@/lib/pickedColors'
import { playSound } from '@/lib/sounds'
import { splitName } from '@/lib/splitName'
import { sweepColors } from '@/lib/sweepColors'
import { useKeys } from '@/lib/useKeys'
import { useRoll } from '@/lib/useRoll'
import { useSwipes } from '@/lib/useSwipes'
import { useWheel } from '@/lib/useWheel'
import arrow from '@/assets/arrow.svg'

const props = defineProps({
  id: { type: String, required: true },
  entrance: Boolean,
})
const emit = defineEmits(['ready', 'skip'])

const index = characters.findIndex(({ id }) => id === props.id)
const character = characters[index]

// Everything behind the character is a layer of one color theme. A picked color sweeps
// in as a new layer on top, and the ones under it go once it covers them.
const layers = ref([{ id: 0, color: pickedColors.value[character.id] ?? 1 }])
const color = computed(() => layers.value.at(-1).color)
const theme = computed(() => `${character.id}-${color.value}`)

// The selected character sits in the middle, with the others around in order.
const roster = characters.map((_, i) => characters[(index + i + 5) % 9])
const above = roster[3]
const below = roster[5]

const stage = useTemplateRef('stage')
const cutOut = useTemplateRef('cutOut')
const shadow = useTemplateRef('shadow')
const slices = useTemplateRef('slices')
const ready = ref(false)
const playing = ref(false)
const hopping = ref(false)
const sweeps = new Set()
let entrance
let crash

onMounted(async () => {
  // Nothing shows until the fonts and the cut-out are in, so no part pops in late.
  await Promise.allSettled([
    document.fonts.load('1em Bangers', character.big + character.small),
    document.fonts.load('600 1em Poppins'),
    document.fonts.load('700 1em "Shippori Mincho"', character.kanji),
    cutOut.value.decode(),
  ])
  if (!stage.value) return

  ready.value = true
  if (props.entrance) play()
  await nextTick()
  takeOver()
  preload(above)
  preload(below)
})

const router = useRouter()
useKeys({
  ArrowUp: () => router.push(above.path),
  ArrowDown: () => router.push(below.path),
  ArrowLeft: () => stepColor(-1),
  ArrowRight: () => stepColor(1),
  // 1 is Itadori, 9 is Megumi.
  ...Object.fromEntries(characters.map(({ path }, i) => [i + 1, () => router.push(path)])),
})

// A finger rolls the list of names, and the screen only changes on letting go. The wheel
// goes one name at a time.
const list = useTemplateRef('list')
const { rolling, picked, ...roll } = useRoll(list, (i, way) => {
  stage.value.dataset.rolled = way
  router.push(roster[i].path)
})
useSwipes({
  ...roll,
  grab() {
    if (!ready.value) return false
    emit('skip')
    if (playing.value) settle()
    roll.grab()
    return true
  },
  side: stepColor,
})
useWheel({
  turn: by => router.push((by > 0 ? below : above).path),
  side: stepColor,
})
watch(picked, i => preload(roster[i]))

// Leaving in the middle of an animation skips to its end, so the switch starts
// from a whole screen.
onBeforeRouteLeave(settle)
onBeforeUnmount(() => {
  entrance?.kill()
  sweeps.forEach(sweep => sweep.kill())
})

// If one of the last screen's arrows or names had the keyboard focus, the same
// arrow or name gets it here.
function takeOver() {
  document.documentElement.dataset.theme = theme.value
  const focused = document.activeElement
  const same = focused.closest('.up') ? '.up' : focused.closest('.down') ? '.down' : focused.closest('.roster') && '[aria-current]'
  if (same) stage.value.querySelector(same).focus({ preventScroll: true })
  emit('ready', stage.value)
}

// Loads a cut-out before it is asked for, so the switch feels instant: the ones above
// and below right away, and the others when someone points at their name.
function preload({ sizes, figure }) {
  Object.assign(new Image(), { sizes, srcset: figure })
}

function settle() {
  if (playing.value) crash()
  entrance?.progress(1)
  sweeps.forEach(sweep => sweep.progress(1))
  layers.value = layers.value.slice(-1)
  return nextTick()
}

// Quick clicks each open their own layer, so several can be running at once. A swatch
// further right comes in from the right, and one further left from the left. The bars
// kick the swatches and the character as they pass, and the character hops in slices.
async function pick(next, swatch, way = Math.sign(next - color.value)) {
  if (next === color.value) return
  emit('skip')
  if (playing.value) await settle()

  const id = layers.value.at(-1).id + 1
  layers.value.push({ id, color: next })
  pickedColors.value[character.id] = next
  document.documentElement.dataset.theme = theme.value
  hopping.value = true

  await nextTick()
  const opening = [...stage.value.querySelectorAll('.layer')].at(-1)
  const swatches = [...stage.value.querySelectorAll('.picker li')]
  const figure = cutFigure()
  const sweep = sweepColors(opening, {
    swatch,
    way,
    kicked: [
      ...swatches.map(target => ({ target, height: target.offsetHeight * 0.25 })),
      ...figure.slices.map(({ slice, middle }) => ({ target: slice, at: middle, height: figure.height * 0.06 })),
    ],
  })
  sweeps.add(sweep)
  sweep.then(() => {
    sweeps.delete(sweep)
    layers.value = layers.value.filter(layer => layer.id >= id)
    if (sweeps.size) return
    hopping.value = false
    gsap.set(swatches, { clearProps: 'transform' })
  })
}

// Cuts the character into slanted slices. "foot" is where the middle of each one meets
// the ground.
function cutFigure() {
  const box = cutOut.value.getBoundingClientRect()
  const tilt = box.height * 0.1875
  const step = (box.width + tilt) / slices.value.length
  return {
    height: box.height,
    slices: slices.value.map((slice, i) => {
      const from = i * step - tilt - 1
      const to = from + step + 2
      slice.style.clipPath = `polygon(${from + tilt}px 0, ${to + tilt}px 0, ${to}px 100%, ${from}px 100%)`
      const foot = box.left + (from + to) / 2
      return { slice, foot, middle: { x: foot + tilt / 2, y: box.top + box.height / 2 } }
    }),
  }
}

// The next or the previous color, going around at the ends but still the same way.
function stepColor(by) {
  if (!ready.value) return
  const swatches = stage.value.querySelectorAll('.picker button')
  const next = (color.value - 1 + by + swatches.length) % swatches.length
  if (document.activeElement.closest('.picker')) swatches[next].focus()
  pick(next + 1, swatches[next], by)
}

// A fight between the two colors. The screen starts in ink, and its two halves rush in
// from the sides, each with its part of the name. They hit at the seam: for a moment the
// two colors change places, and the halves grind along the seam before they lock. Then
// the panel shoves the seam off the left of the screen, with the whole name reversed on
// it, and the seam pulls back to its place, kicking every letter it passes and leaving
// the name in color behind it.
function play() {
  playing.value = true

  const find = selector => [...stage.value.querySelectorAll(selector)]
  const [name, nameReversed] = find('.big-name')
  const width = innerWidth
  const lean = innerHeight * 0.1875
  const px = parseFloat(getComputedStyle(name).fontSize) / parseFloat(getComputedStyle(name).getPropertyValue('--big-size'))
  const seam = width / 2 + parseFloat(getComputedStyle(stage.value).getPropertyValue('--seam-x')) * px
  const split = [name, nameReversed, ...find('.small-name')].map(splitName)

  // When the seam reaches something on its way back: 0 at the start, and it stops at 1.
  // The letters are measured before anything moves.
  const away = -(seam + lean + 20 * px)
  const reached = box => {
    const top = innerHeight - (box.top + box.height / 2)
    return (box.left + box.width / 2 - seam - top * 0.1875 - away) / -away
  }
  const [big, bigReversed, small] = split.map(({ chars }) => chars)
  const letters = [...big.map((letter, i) => [letter, bigReversed[i]]), ...small.map(letter => [letter])]
    .map(copies => ({ copies, reached: reached(copies[0].getBoundingClientRect()) }))

  const left = find('.left-of-seam')
  const right = find('.right-of-seam')
  const [line] = find('.seam')
  const [colors] = find('.colors')
  const [background, accent] = ['--theme-background', '--theme-accent'].map(color => getComputedStyle(colors).getPropertyValue(color).trim())

  // The seam is the ink that is left between the two halves: the gaps are how far each
  // still has to go.
  const gap = { left: seam + lean, right: width - seam }
  const hit = 0.36
  const shove = hit + 0.13
  const back = shove + 0.4
  const pull = 0.6
  const rush = { duration: hit, ease: 'power3.in' }
  const jolt = innerHeight * 0.035
  const up = height => ({ x: height * 0.1875, y: -height })

  crash = playSound('load')
  const tl = entrance = gsap.timeline({ onComplete: finish })
    .fromTo(line, { '--gap-left': `${gap.left}px`, '--gap-right': `${gap.right}px` }, { '--gap-left': '0px', '--gap-right': '0px', ...rush }, 0)
    .fromTo(left, { x: -gap.left }, { x: 0, ...rush }, 0)
    .fromTo(right, { x: gap.right }, { x: 0, ...rush }, 0)

    // The hit: the left half rides up the seam and the right half down it, then half as
    // far the other way, and they lock.
    .set(colors, { '--theme-background': accent, '--theme-accent': background }, hit)
    .set(left, up(jolt), hit)
    .set(right, up(-jolt), hit)
    .set(left, up(-jolt / 2), hit + 0.045)
    .set(right, up(jolt / 2), hit + 0.045)
    .set([...left, ...right], up(0), hit + 0.09)
    .set(colors, { '--theme-background': background, '--theme-accent': accent }, shove)

    // --shift is how far the seam is from its place.
    .fromTo(stage.value, { '--shift': '0px' }, { '--shift': `${away}px`, duration: 0.28, ease: 'power2.in' }, shove)
    .to(stage.value, { '--shift': '0px', duration: pull, ease: 'none' }, back)

  // As the seam passes a letter on its way back, it kicks the letter up along the slant.
  letters.forEach(({ copies, reached }) => {
    if (reached < 1) kick(tl, copies, back + pull * reached - 0.04, '0.09em')
  })

  // Behind the seam, the character is built from slices, shot in from below and above
  // along the slant. Each one is fired as the seam passes it, and the last ones
  // keep the same pace after the seam has stopped.
  cutFigure().slices.forEach(({ slice, foot }, i) => {
    const shift = foot - seam
    const at = back + (shift < 0 ? pull * (shift - away) / -away : pull + 0.15 * Math.min(shift / gap.right, 1))
    const side = i % 2 ? -1 : 1
    tl.set(slice, { visibility: 'visible' }, at)
      .from(slice, { x: -side * lean, y: side * innerHeight, duration: 0.3, ease: 'power4.out' }, at)
  })

  // Last, the ink shadow snaps out from behind.
  if (shadow.value) {
    const depth = parseFloat(getComputedStyle(cutOut.value).getPropertyValue('--shadow')) * px
    tl.set(shadow.value, { visibility: 'visible' }, back + pull + 0.35)
      .to(shadow.value, { x: depth, y: depth, duration: 0.12, ease: 'power3.in' }, back + pull + 0.35)
  }

  // The list slams in from the right, with the selected bar last.
  tl.from(find('.roster li:not([aria-current])'), { x: width * 0.5, duration: 0.35, ease: 'power4.out', stagger: 0.035 }, back + 0.45)
    .from(find('.roster [aria-current]'), { x: width * 0.8, duration: 0.35, ease: 'power4.out' }, back + 0.8)
    // The arrows shoot out from behind the selected bar, the way they point.
    .fromTo(find('.arrow-up'), { yPercent: 112, clipPath: 'inset(-10% -50% 102% -50%)' }, { yPercent: 0, clipPath: 'inset(-10% -50% -10% -50%)', duration: 0.35, ease: 'power4.out' }, back + 0.95)
    .fromTo(find('.arrow-down'), { yPercent: -112, clipPath: 'inset(102% -50% -10% -50%)' }, { yPercent: 0, clipPath: 'inset(-10% -50% -10% -50%)', duration: 0.35, ease: 'power4.out' }, back + 0.95)
    .from(find('.picker li'), { x: -lean * 0.25, y: innerHeight * 0.25, duration: 0.35, ease: 'power4.out', stagger: 0.03 }, back + 0.5)

  function finish() {
    split.forEach(s => s.revert())
    gsap.set(stage.value, { clearProps: '--shift' })
    gsap.set([line, colors, ...left, ...right, ...find('.arrow-up, .arrow-down, li, img')], { clearProps: 'all' })
    playing.value = false
  }
}
</script>

<template>
  <main ref="stage" :data-character="character.id" :data-theme="theme" class="stage absolute inset-x-0 top-0 h-dvh overflow-hidden whitespace-nowrap" :class="{ invisible: !ready, playing, hopping }">
    <div
      v-for="(layer, i) in layers"
      :key="layer.id"
      :data-theme="`${character.id}-${layer.color}`"
      :aria-hidden="i < layers.length - 1 || undefined"
      class="layer absolute inset-0"
    >
      <div v-if="i" class="edges absolute inset-0 bg-ink"></div>

      <div class="colors absolute inset-0 bg-background">
        <div class="panel absolute inset-0 bg-accent"></div>
        <div class="seam absolute inset-0 bg-ink"></div>

        <!-- The name, then the same name reversed where the panel covers it. -->
        <h1 class="left-of-seam absolute inset-0 uppercase">
          <span class="layout">
            <span class="big-name text-accent">{{ character.big }}</span>
            <span class="small-name text-accent">{{ character.small }}</span>
          </span>
        </h1>
        <div aria-hidden="true" class="right-of-seam panel absolute inset-0">
          <p class="layout uppercase">
            <span class="big-name text-background">{{ character.big }}</span>
          </p>
        </div>

        <div class="left-of-seam absolute inset-0 text-foreground/85">
          <div class="layout">
            <p
              class="absolute
                top-62 left-20 type-phone-header
                tablet:top-58 tablet:left-40 tablet:type-tablet-header
                sideways:top-44.75 sideways:left-74 sideways:type-tablet-sideways-header
                desktop:top-58 desktop:left-96 desktop:type-desktop-header
                phone-sideways:top-17 phone-sideways:left-60 phone-sideways:type-phone-sideways-header"
            >JUJUTSU KAISEN&nbsp; ·&nbsp; SEASON 1 ED1</p>
            <p
              lang="ja"
              class="kanji absolute text-foreground
                type-phone-kanji tablet:type-tablet-kanji
                sideways:type-tablet-sideways-kanji desktop:type-desktop-kanji
                phone-sideways:type-phone-sideways-kanji"
            >{{ character.kanji }}</p>
            <p
              class="choose-label absolute
                left-20 type-phone-choose-label
                tablet:left-40 tablet:type-tablet-choose-label
                sideways:left-74 sideways:type-tablet-sideways-choose-label
                desktop:left-96 desktop:type-desktop-choose-label
                phone-sideways:left-60 phone-sideways:type-phone-sideways-choose-label"
            >CHOOSE YOUR CHARACTER&nbsp; ·&nbsp; {{ character.number }} / 09</p>
          </div>
        </div>
      </div>

      <!-- The block that follows the giant bars, with the two colors the other way around. -->
      <template v-if="i">
        <div class="reversed-edges absolute inset-0 bg-ink"></div>
        <div aria-hidden="true" class="reversed absolute inset-0 bg-accent uppercase">
          <p class="layout">
            <span class="big-name text-background">{{ character.big }}</span>
            <span class="small-name text-background">{{ character.small }}</span>
          </p>
          <div class="panel absolute inset-0 bg-background">
            <p class="layout">
              <span class="big-name text-accent">{{ character.big }}</span>
            </p>
          </div>
        </div>
      </template>
    </div>

    <!-- The character's ink shadow and slices only show while they move on their own:
         in the entrance, and when a new color kicks them. -->
    <div class="layout">
      <img v-if="!character.noShadow" ref="shadow" :srcset="character.figure" :sizes="character.sizes" alt="" class="cut-out shadow invisible opacity-90 brightness-0 invert-[8%]" />
      <img v-for="n in 7" :key="n" ref="slices" :srcset="character.figure" :sizes="character.sizes" alt="" class="cut-out slice invisible" />
      <img ref="cutOut" :srcset="character.figure" :sizes="character.sizes" :alt="character.fullName" decoding="sync" class="cut-out whole" :class="{ 'with-shadow': !character.noShadow }" />
    </div>

    <!-- Mouse clicks leave the focus alone, or its outline would show on the next key press. -->
    <div class="layout" @mousedown.prevent>
      <div
        class="picker absolute
          bottom-40 left-20 tablet:bottom-48 tablet:left-40
          sideways:bottom-32.75 sideways:left-74 desktop:bottom-42.5 desktop:left-96
          phone-sideways:bottom-22 phone-sideways:left-60"
      >
        <ul aria-label="Colors" class="flex items-end gap-[--spacing(7.2)]">
          <li
            v-for="n in character.themes"
            :key="n"
            class="snap transition-[filter]"
            :class="{ 'drop-shadow-[--spacing(4.8)_--spacing(4.8)_0_var(--color-ink)]': n === color }"
          >
            <button
              type="button"
              :aria-label="`Color ${n}`"
              :aria-pressed="n === color"
              class="block"
              :class="{ 'cursor-pointer': n !== color }"
              @click="pick(n, $event.currentTarget)"
            >
              <div
                :data-theme="`${character.id}-${n}`"
                class="slanted relative bg-ink snap transition-[width,height,--slant] [--line:--spacing(3.6)]"
                :class="n === color ? 'h-[--spacing(105.6)] w-[--spacing(57.6)] [--slant:--spacing(19.2)]' : 'h-[--spacing(76.8)] w-[--spacing(52.8)] [--slant:--spacing(14.4)]'"
              >
                <div class="slanted-inside absolute inset-0 bg-background">
                  <div class="absolute inset-x-0 bottom-0 h-[--spacing(21.6)] bg-accent"></div>
                </div>
              </div>
            </button>
          </li>
        </ul>
      </div>

      <div
        class="absolute top-1/2
          left-336 -mt-188 tablet:left-750 tablet:-mt-207
          sideways:left-857.25 sideways:-mt-327.5 desktop:left-1484 desktop:-mt-424
          phone-sideways:left-625.5 phone-sideways:-mt-212"
      >
        <div ref="list" class="roster relative" :class="{ rolling }">
          <ol class="flex flex-col gap-16">
            <li
              v-for="(other, i) in roster"
              :key="other.id"
              :aria-current="i === 4 || undefined"
              :tabindex="i === 4 ? -1 : undefined"
              class="relative"
              :class="{ '-my-6 -left-299.25 tablet:-left-304.25 sideways:-left-64 phone-sideways:-left-66': i === picked }"
            >
              <CharacterBar v-if="i === 4" :character="other" :selected="i === picked" />
              <RouterLink v-else :to="other.path" class="block" @pointerenter.once="preload(other)" @focus.once="preload(other)">
                <CharacterBar :character="other" :selected="i === picked" />
              </RouterLink>
            </li>
          </ol>

          <!-- The links stay still while the arrows shoot out, so they can be clicked right away. -->
          <div class="hidden sideways:block phone-sideways:hidden">
            <RouterLink
              :to="above.path"
              :aria-label="`Previous character: ${above.name}`"
              class="up absolute top-0 left-358"
            >
              <img :src="arrow" alt="" class="arrow-up h-357 w-56 max-w-none drop-shadow-ink-6" />
            </RouterLink>
            <RouterLink
              :to="below.path"
              :aria-label="`Next character: ${below.name}`"
              class="down absolute bottom-0 left-358"
            >
              <div class="arrow-down drop-shadow-ink-6">
                <img :src="arrow" alt="" class="h-357 w-56 max-w-none -scale-y-100" />
              </div>
            </RouterLink>
          </div>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
@reference "@/assets/css/main.css";

/* The Figma frame, centered in the window and as tall as it. */
.layout {
  @apply absolute inset-y-0 left-1/2 -translate-x-1/2;
  width: calc(var(--layout-width) * var(--px));
}

/* The numbers for these come from characters.css. */
.big-name {
  @apply absolute leading-[0.8] [--shadow:4] tablet:[--shadow:8] desktop:[--shadow:14] phone-sideways:[--shadow:6];
  top: calc(var(--big-top) * var(--px));
  left: calc(var(--big-left) * var(--px));
  font-size: calc(var(--big-size) * var(--px));
}

.small-name {
  @apply absolute
    left-16.5 type-phone-second-name [--shadow:3]
    tablet:left-32.5 tablet:type-tablet-second-name tablet:[--shadow:6]
    sideways:left-64 sideways:type-tablet-sideways-second-name sideways:[--shadow:8]
    desktop:left-83 desktop:type-desktop-second-name desktop:[--shadow:10]
    phone-sideways:left-56 phone-sideways:type-phone-sideways-second-name phone-sideways:[--shadow:4];
  top: calc(var(--small-top) * var(--px));
}

/* A letter that is kicked leaves this shadow on the ground (kick.css). */
.big-name,
.small-name {
  --depth: calc(var(--shadow) * var(--px));
  text-shadow: var(--depth) var(--depth) 0 var(--color-ink);
}

.kanji {
  top: calc(var(--kanji-top) * var(--px));
  left: calc(var(--kanji-left) * var(--px));
}

.choose-label {
  top: calc(var(--label-top) * var(--px));
}

.cut-out {
  @apply absolute max-w-none [--shadow:10] tablet:[--shadow:12] sideways:[--shadow:10] desktop:[--shadow:14] phone-sideways:[--shadow:10];
  bottom: calc(var(--figure-bottom) * var(--px));
  left: calc(var(--figure-left) * var(--px));
  width: calc(var(--figure-width) * var(--px));
  height: calc(var(--figure-height) * var(--px));
}

.with-shadow {
  @apply drop-shadow-figure-10 tablet:drop-shadow-figure-12 sideways:drop-shadow-figure-10
    desktop:drop-shadow-figure-14 phone-sideways:drop-shadow-figure-10;
}

/* While a new color kicks the character, they are in slices, and their ink shadow stays
   on the ground. */
.hopping .whole {
  visibility: hidden;
}

.hopping .slice {
  visibility: visible;
}

.hopping .shadow {
  visibility: visible;
  transform: translate(calc(var(--shadow) * var(--px)), calc(var(--shadow) * var(--px)));
}

/* The seam leans 12 across for every 64 down. --seam-x is where it meets the
   bottom of the screen, counted from the center, and --edge is half its width. */
.stage {
  --lean: 18.75dvh;
  --seam: calc(50% + var(--seam-x) * var(--px) + var(--shift, 0px));
  --seam-x: -30.25;
  --edge: --spacing(2.55);

  @variant tablet {
    --seam-x: 35;
    --edge: --spacing(4.6);
  }

  @variant sideways {
    --seam-x: -38.25;
    --edge: --spacing(5.4);
  }

  @variant desktop {
    --seam-x: 137.5;
    --edge: --spacing(7);
  }

  @variant phone-sideways {
    --seam-x: 42;
    --edge: --spacing(3.05);
  }
}

/* In the entrance the left half moves on its own, and the seam moves over it, so it is
   cut off at the seam. */
.playing .left-of-seam {
  clip-path: polygon(0 0, calc(var(--seam) + var(--lean)) 0, var(--seam) 100%, 0 100%);
}

.playing .whole {
  visibility: hidden;
}

.panel {
  clip-path: polygon(calc(var(--seam) + var(--lean)) 0, 100% 0, 100% 100%, var(--seam) 100%);
}

/* In the entrance the seam is the ink left between the two halves of the screen:
   --gap-left and --gap-right are how far each half still has to go. */
.seam {
  clip-path: polygon(
    calc(var(--seam) + var(--lean) - var(--edge) - var(--gap-left, 0px)) 0,
    calc(var(--seam) + var(--lean) + var(--edge) + var(--gap-right, 0px)) 0,
    calc(var(--seam) + var(--edge) + var(--gap-right, 0px)) 100%,
    calc(var(--seam) - var(--edge) - var(--gap-left, 0px)) 100%
  );
}

/* New colors on their way in (sweepColors.js), which reads the width of the ink line
   from the padding. */
.edges {
  padding-top: calc(var(--edge) * 2);
}

/* While the list rolls with the finger, the name in the middle snaps out, and the last
   one back in. */
.rolling li {
  @apply transition-[left,margin];
}

.rolling li :deep(*) {
  @apply transition-all;
}

/* The same snap for the picked swatch and the last one. */
.snap,
.rolling li,
.rolling li :deep(*) {
  @apply duration-120 ease-[cubic-bezier(0.2,1,0.3,1)];
}

/* The swatches and the character list are drawn smaller on smaller layouts. */
.picker {
  --scale: 0.72;

  @variant tablet { --scale: 0.8; }
  @variant sideways { --scale: 0.7722; }
  @variant desktop { --scale: 1; }
  @variant phone-sideways { --scale: 0.72; }
}

.roster {
  --scale: 0.48;

  @variant tablet { --scale: 0.7; }
  @variant sideways { --scale: 0.7722; }
  @variant desktop { --scale: 1; }
  @variant phone-sideways { --scale: 0.5; }
}

.picker > *,
.roster > * {
  --spacing: calc(var(--px) * var(--scale));
}
</style>
