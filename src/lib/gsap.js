import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'

// Plugins are registered once, here. Import GSAP from this file, not from 'gsap'.
gsap.registerPlugin(SplitText)

export { gsap, SplitText }
