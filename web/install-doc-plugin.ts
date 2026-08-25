import type { Plugin } from 'vite'
import { buildInstallDoc, type InstallDocOptions } from './src/docs/install-doc'

// Structural shapes for the connect middleware arguments; the web package has no
// @types/node dependency, so node's IncomingMessage/ServerResponse types cannot
// be referenced directly here.
interface DocMiddlewareRequest {
  url?: string
  method?: string
}

interface DocMiddlewareResponse {
  setHeader(name: string, value: string): void
  end(chunk: string): void
}

type DocMiddlewareNext = (error?: unknown) => void

/**
 * Serves the generated SkillHub CLI install document at `/install/skillhub.md`.
 *
 * The document is produced from a string template (see `src/docs/install-doc.ts`)
 * rather than stored as a static file, so deployment addresses can be injected.
 * - Dev: a middleware responds to GET requests directly, so AI agents can fetch
 *   the markdown without hitting the SPA fallback.
 * - Build: the document is emitted into `dist` so the production Nginx
 *   `location = /install/skillhub.md` can serve it.
 *
 * The legacy `/registry/skill.md` (upstream clawhub doc) is intentionally left
 * untouched by this plugin.
 */
export const INSTALL_DOC_PATH = 'install/skillhub.md'

export function installDocPlugin(options: InstallDocOptions): Plugin {
  const render = () => buildInstallDoc(options)

  return {
    name: 'skillhub-install-doc',
    configureServer(server) {
      const middleware = (req: DocMiddlewareRequest, res: DocMiddlewareResponse, next: DocMiddlewareNext) => {
        const url = (req.url ?? '').split('?')[0]
        const base = server.config.base === '/' ? '' : server.config.base.replace(/\/+$/, '')
        if (req.method === 'GET' && (url === `/${INSTALL_DOC_PATH}` || url === `${base}/${INSTALL_DOC_PATH}`)) {
          res.setHeader('Content-Type', 'text/markdown; charset=utf-8')
          res.setHeader('Content-Disposition', 'inline')
          res.setHeader('X-Content-Type-Options', 'nosniff')
          res.setHeader('Cache-Control', 'no-store')
          res.end(render())
          return
        }
        next()
      }
      server.middlewares.use(middleware as never)
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: INSTALL_DOC_PATH,
        source: render(),
      })
    },
  }
}
