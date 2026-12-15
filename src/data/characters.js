const faces = import.meta.glob('@/assets/faces/*.webp', { eager: true, import: 'default' })

// In order: Itadori is 01, Megumi is 09.
export const characters = ['Itadori', 'Gojo', 'Inumaki', 'Nanami', 'Todo', 'Maki', 'Panda', 'Nobara', 'Megumi'].map(
  (name, i) => {
    const id = name.toLowerCase()
    return { id, name, number: `0${i + 1}`, face: faces[`/src/assets/faces/${id}.webp`] }
  },
)
