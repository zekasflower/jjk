<script setup>
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import CharacterBar from '@/components/CharacterBar.vue'
import { characters } from '@/data/characters'
import { gsap, SplitText } from '@/lib/gsap'
import arrow from '@/assets/arrow.svg'
import figure from '@/assets/characters/itadori.png?w=800;1400;2076&format=webp&as=srcset'

// Itadori sits in the middle, with the others around him in order.
const roster = characters.map((_, i) => characters[(i + 5) % 9])

// How wide the cut-out is drawn in each layout, so the browser picks the right file.
const figureSizes =
  '(min-aspect-ratio: 3/2) 43vw, (min-aspect-ratio: 1/1) 48vw, (min-aspect-ratio: 3/5) 87vw, 153vw'

const stage = useTemplateRef('stage')
const name = useTemplateRef('name')
const nameReversed = useTemplateRef('nameReversed')
const cutOut = useTemplateRef('cutOut')
const shadow = useTemplateRef('shadow')
const slices = useTemplateRef('slices')
const ready = ref(false)
const playing = ref(false)
const done = ref(false)
const media = gsap.matchMedia()

onMounted(async () => {
  // Nothing shows until the fonts and the cut-out are in, so no part pops in late.
  await Promise.allSettled([
    document.fonts.load('1em Bangers'),
    document.fonts.load('600 1em Poppins'),
    document.fonts.load('700 1em "Shippori Mincho"', '虎杖悠仁'),
    cutOut.value.decode(),
  ])
  if (!stage.value) return

  ready.value = true
  media.add('(prefers-reduced-motion: no-preference)', play)
})

onBeforeUnmount(() => media.revert())

// The panel cuts in from the right with the name reversed on it, covers the
// screen, then pulls back to its place and leaves the name in color behind it.
function play() {
  playing.value = true

  const width = innerWidth
  const lean = innerHeight * 0.1875
  const size = parseFloat(getComputedStyle(name.value).fontSize)
  const px = size / parseFloat(getComputedStyle(name.value).getPropertyValue('--size'))
  const split = [name.value, nameReversed.value].map(splitName)
  const find = selector => stage.value.querySelectorAll(selector)

  // --shift is how far the seam is from its place. It starts off the right of
  // the screen and goes past the left.
  const seam = width / 2 + parseFloat(getComputedStyle(stage.value).getPropertyValue('--seam-x')) * px
  const right = width - seam + 20 * px
  const left = -(seam + lean + 20 * px)
  const back = 0.6

  gsap.set(find('.left-of-seam'), { visibility: 'hidden' })

  const tl = gsap.timeline({ onComplete: finish })
    .fromTo(stage.value, { '--shift': `${right}px` }, { '--shift': `${left}px`, duration: 0.5, ease: 'power3.inOut' }, 0)
    .fromTo(nameReversed.value, { x: width * 0.12 }, { x: 0, duration: 0.65, ease: 'power3.out' }, 0.05)
    .addLabel('back', 0.7)
    .set(find('.left-of-seam'), { visibility: 'visible' }, 'back')
    .to(stage.value, { '--shift': '0px', duration: back, ease: 'none' }, 'back')

  // As the seam passes a letter, it kicks the letter up along the slant.
  split[0].chars.forEach((letter, i) => {
    const box = letter.getBoundingClientRect()
    const top = innerHeight - (box.top + box.height / 2)
    const shift = box.left + box.width / 2 - seam - top * 0.1875
    if (shift > 0) return // the seam stops before this letter

    const hit = back * (shift - left) / -left
    tl.to([letter, split[1].chars[i]], { x: size * 0.017, y: size * -0.09, duration: 0.12, ease: 'power3.out' }, `back+=${hit - 0.04}`)
      .to([letter, split[1].chars[i]], { x: 0, y: 0, duration: 0.18, ease: 'power3.in' }, `back+=${hit + 0.08}`)
  })

  // Behind the seam, Itadori is built from slices, shot in from below and above
  // along the slant. Each one is fired as the seam passes it, and the last ones
  // keep the same pace after the seam has stopped.
  const box = cutOut.value.getBoundingClientRect()
  const tilt = box.height * 0.1875
  const step = (box.width + tilt) / slices.value.length
  slices.value.forEach((slice, i) => {
    const from = i * step - tilt - 1
    const to = from + step + 2
    slice.style.clipPath = `polygon(${from + tilt}px 0, ${to + tilt}px 0, ${to}px 100%, ${from}px 100%)`

    const shift = box.left + (from + to) / 2 - seam
    const hit = shift < 0 ? back * (shift - left) / -left : back + 0.15 * Math.min(shift / right, 1)
    const side = i % 2 ? -1 : 1
    tl.set(slice, { visibility: 'visible' }, `back+=${hit}`)
      .from(slice, { x: -side * innerHeight * 0.1875, y: side * innerHeight, duration: 0.3, ease: 'power4.out' }, `back+=${hit}`)
  })

  // Last, his ink shadow snaps out from behind him.
  const depth = parseFloat(getComputedStyle(cutOut.value).getPropertyValue('--shadow')) * px
  tl.set(shadow.value, { visibility: 'visible' }, `back+=${back + 0.35}`)
    .to(shadow.value, { x: depth, y: depth, duration: 0.12, ease: 'power3.in' }, `back+=${back + 0.35}`)

  // The list slams in from the right, with the selected bar last.
  tl.from(find('.roster li:not([aria-current])'), { x: width * 0.5, duration: 0.35, ease: 'power4.out', stagger: 0.035 }, 'back+=0.45')
    .from(find('.roster [aria-current]'), { x: width * 0.8, duration: 0.35, ease: 'power4.out' }, 'back+=0.8')
    // The arrows shoot out from behind the selected bar, the way they point.
    .fromTo(find('.arrow-up'), { yPercent: 112, clipPath: 'inset(-10% -50% 102% -50%)' }, { yPercent: 0, clipPath: 'inset(-10% -50% -10% -50%)', duration: 0.35, ease: 'power4.out' }, 'back+=0.95')
    .fromTo(find('.arrow-down'), { yPercent: -112, clipPath: 'inset(102% -50% -10% -50%)' }, { yPercent: 0, clipPath: 'inset(-10% -50% -10% -50%)', duration: 0.35, ease: 'power4.out' }, 'back+=0.95')
    .from(find('.picker li'), { x: -lean * 0.25, y: innerHeight * 0.25, duration: 0.35, ease: 'power4.out', stagger: 0.03 }, 'back+=0.5')

  function finish() {
    split.forEach(s => s.revert())
    gsap.set(stage.value, { clearProps: '--shift' })
    gsap.set(find('.arrow-up, .arrow-down, li, img'), { clearProps: 'all' })
    playing.value = false
    done.value = true
  }

  return () => { playing.value = false }
}

// Splitting drops the font's kerning, so each letter is put back where it was.
function splitName(element) {
  const text = element.firstChild
  const range = document.createRange()
  const lefts = [...text.data].map((_, i) => {
    range.setStart(text, i)
    range.setEnd(text, i + 1)
    return range.getBoundingClientRect().left
  })
  const split = SplitText.create(element, { type: 'chars', aria: 'none' })
  split.chars.forEach((letter, i) => {
    letter.style.marginLeft = `${lefts[i] - letter.getBoundingClientRect().left}px`
  })
  return split
}
</script>

<template>
  <main ref="stage" class="stage relative h-dvh overflow-hidden whitespace-nowrap" :class="{ invisible: !ready, playing }">
    <div class="panel absolute inset-0 bg-accent"></div>
    <div class="seam absolute inset-0 bg-ink"></div>

    <!-- The name, then the same name reversed where the panel covers it. -->
    <h1 class="left-of-seam absolute inset-0 uppercase">
      <span class="layout">
        <span ref="name" class="first-name text-accent">Itadori</span>
        <span class="second-name text-accent">Yuji</span>
      </span>
    </h1>
    <div aria-hidden="true" class="panel absolute inset-0">
      <p class="layout uppercase">
        <span ref="nameReversed" class="first-name text-background">Itadori</span>
      </p>
    </div>

    <!-- The shadow and the slices only exist during the entrance. -->
    <div class="layout">
      <template v-if="!done">
        <img ref="shadow" :srcset="figure" :sizes="figureSizes" alt="" class="cut-out invisible opacity-90 brightness-0 invert-[8%]" />
        <img v-for="n in 7" :key="n" ref="slices" :srcset="figure" :sizes="figureSizes" alt="" class="cut-out invisible" />
      </template>
      <img ref="cutOut" :srcset="figure" :sizes="figureSizes" alt="Itadori Yuji" class="cut-out with-shadow" />
    </div>

    <div class="left-of-seam absolute inset-0 text-foreground/85">
      <div class="layout">
        <p
          class="absolute
            top-62 left-20 type-phone-header
            tablet:top-58 tablet:left-40 tablet:type-tablet-header
            sideways:top-44.75 sideways:left-74 sideways:type-tablet-sideways-header
            desktop:top-58 desktop:left-96 desktop:type-desktop-header"
        >JUJUTSU KAISEN&nbsp; ·&nbsp; SEASON 1 ED1</p>
        <p
          lang="ja"
          class="absolute text-foreground
            top-227.75 left-83.5 type-phone-kanji
            tablet:top-401 tablet:left-178 tablet:type-tablet-kanji
            sideways:top-414 sideways:left-254.25 sideways:type-tablet-sideways-kanji
            desktop:top-641 desktop:left-330 desktop:type-desktop-kanji"
        >虎杖悠仁</p>
        <p
          class="absolute
            top-263 left-20 type-phone-choose-label
            tablet:top-472 tablet:left-40 tablet:type-tablet-choose-label
            sideways:top-501 sideways:left-74 sideways:type-tablet-sideways-choose-label
            desktop:top-762 desktop:left-96 desktop:type-desktop-choose-label"
        >CHOOSE YOUR CHARACTER&nbsp; ·&nbsp; 01 / 09</p>
      </div>
    </div>

    <div class="layout">
      <div
        aria-hidden="true"
        class="picker absolute
          bottom-40 left-20 tablet:bottom-48 tablet:left-40
          sideways:bottom-32.75 sideways:left-74 desktop:bottom-42.5 desktop:left-96"
      >
        <ul class="flex items-end gap-[--spacing(7.2)]">
          <li v-for="n in 8" :key="n" :class="{ 'drop-shadow-[--spacing(4.8)_--spacing(4.8)_0_var(--color-ink)]': n === 1 }">
            <div
              :data-theme="`itadori-${n}`"
              class="slanted relative bg-ink [--line:--spacing(3.6)]"
              :class="n === 1 ? 'h-[--spacing(105.6)] w-[--spacing(57.6)] [--slant:--spacing(19.2)]' : 'h-[--spacing(76.8)] w-[--spacing(52.8)] [--slant:--spacing(14.4)]'"
            >
              <div class="slanted-inside absolute inset-0 bg-background">
                <div class="absolute inset-x-0 bottom-0 h-[--spacing(21.6)] bg-accent"></div>
              </div>
            </div>
          </li>
        </ul>
      </div>

      <div
        class="absolute top-1/2
          left-336 -mt-188 tablet:left-750 tablet:-mt-207
          sideways:left-857.25 sideways:-mt-327.5 desktop:left-1484 desktop:-mt-424"
      >
        <div class="roster relative">
          <ol class="flex flex-col gap-16">
            <li
              v-for="(character, i) in roster"
              :key="character.id"
              :aria-current="i === 4 || undefined"
              class="relative"
              :class="{ '-my-6 -left-299.25 tablet:-left-304.25 sideways:-left-64': i === 4 }"
            >
              <CharacterBar :character="character" :selected="i === 4" />
            </li>
          </ol>

          <div aria-hidden="true" class="hidden sideways:block">
            <img :src="arrow" alt="" class="arrow-up absolute top-0 left-358 h-357 w-56 max-w-none drop-shadow-ink-6" />
            <div class="arrow-down absolute bottom-0 left-358 drop-shadow-ink-6">
              <img :src="arrow" alt="" class="h-357 w-56 max-w-none -scale-y-100" />
            </div>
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

.first-name {
  @apply absolute leading-[0.8]
    top-89.5 -left-13.25 [--size:154.6] text-shadow-ink-4
    tablet:top-102.75 tablet:-left-28.25 tablet:[--size:327.9] tablet:text-shadow-ink-8
    sideways:top-101.5 sideways:-left-29.25 sideways:[--size:323.3]
    desktop:top-131 desktop:-left-37 desktop:[--size:560] desktop:text-shadow-ink-14;
  font-size: calc(var(--size) * var(--px));
}

.second-name {
  @apply absolute
    top-209.75 left-16.5 type-phone-second-name text-shadow-ink-3
    tablet:top-356.5 tablet:left-32.5 tablet:type-tablet-second-name tablet:text-shadow-ink-6
    sideways:top-349.75 sideways:left-64 sideways:type-tablet-sideways-second-name sideways:text-shadow-ink-8
    desktop:top-565 desktop:left-83 desktop:type-desktop-second-name desktop:text-shadow-ink-10;
}

.cut-out {
  @apply absolute max-w-none
    -bottom-18 -left-83 h-584 w-603
    tablet:bottom-0 tablet:left-199 tablet:h-704 tablet:w-727
    sideways:left-390 sideways:h-560 sideways:w-578.25
    desktop:left-607 desktop:h-800 desktop:w-826;
}

.with-shadow {
  @apply [--shadow:10] drop-shadow-figure-10
    tablet:[--shadow:12] tablet:drop-shadow-figure-12
    sideways:[--shadow:10] sideways:drop-shadow-figure-10
    desktop:[--shadow:14] desktop:drop-shadow-figure-14;
}

/* The seam leans 12 across for every 64 down. --seam-x is where it meets the
   bottom of the screen, counted from the center; --edge is half its width. */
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
}

/* While the panel moves, what is written on the left only shows behind it. */
.playing .left-of-seam {
  clip-path: polygon(0 0, calc(var(--seam) + var(--lean)) 0, var(--seam) 100%, 0 100%);
}

.playing .with-shadow {
  visibility: hidden;
}

.panel {
  clip-path: polygon(calc(var(--seam) + var(--lean)) 0, 100% 0, 100% 100%, var(--seam) 100%);
}

.seam {
  clip-path: polygon(
    calc(var(--seam) + var(--lean) - var(--edge)) 0,
    calc(var(--seam) + var(--lean) + var(--edge)) 0,
    calc(var(--seam) + var(--edge)) 100%,
    calc(var(--seam) - var(--edge)) 100%
  );
}

/* The swatches and the character list are drawn smaller on smaller layouts. */
.picker {
  --scale: 0.72;

  @variant tablet { --scale: 0.8; }
  @variant sideways { --scale: 0.7722; }
  @variant desktop { --scale: 1; }
}

.roster {
  --scale: 0.48;

  @variant tablet { --scale: 0.7; }
  @variant sideways { --scale: 0.7722; }
  @variant desktop { --scale: 1; }
}

.picker > *,
.roster > * {
  --spacing: calc(var(--px) * var(--scale));
}
</style>
