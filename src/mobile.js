// Pick rendering quality once so it stays stable through rotation.
export const mobile=globalThis.matchMedia?.('(pointer: coarse), (max-width: 660px)').matches??false
