import { useStorage } from '@vueuse/core'

// The last color picked for each character, like { itadori: 3 }. Kept in the browser's
// localStorage, and also read in index.html to set the colors before the first paint.
// Not useLocalStorage: that one breaks the page where the browser blocks storage.
export const pickedColors = useStorage('jjk-colors', {})
