// Export a set of skills to a single .zip archive. Each skill becomes
// a top-level folder in the zip, named `<toolId>--<scope>--<dirName>`
// so that two skills with the same name from different tools/scopes
// don't collide.
import { createWriteStream } from 'node:fs'

import type { Scope, ToolId } from '../shared/tools'

export interface ExportItem {
  toolId: ToolId
  scope: Scope
  dirName: string
  path: string
}

export async function exportSkillsToZip(items: ExportItem[], outFile: string): Promise<void> {
  const archiver = (await import('archiver')).default
  return new Promise((resolve, reject) => {
    const output = createWriteStream(outFile)
    const archive = archiver('zip', { zlib: { level: 9 } })
    output.on('close', () => resolve())
    output.on('error', reject)
    archive.on('error', reject)
    archive.pipe(output)
    for (const item of items) {
      const prefix = `${item.toolId}--${item.scope}--${item.dirName}`
      archive.directory(item.path, prefix)
    }
    archive.finalize()
  })
}
