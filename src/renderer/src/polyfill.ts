import { Buffer } from 'buffer'

// gray-matter (used by Pane / App for frontmatter parsing) needs Node's
// Buffer global, which doesn't exist in the renderer. Make it available
// before any module that touches it gets evaluated.
;(globalThis as unknown as { Buffer: typeof Buffer }).Buffer = Buffer
;(globalThis as unknown as { global: typeof globalThis }).global = globalThis

export {}
