import { describe, expect, it, vi } from 'vitest'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: unknown }) => children,
  useNavigate: () => vi.fn(),
}))

vi.mock('react-i18next', async () => {
  const actual = await vi.importActual<typeof import('react-i18next')>('react-i18next')
  return {
    ...actual,
    useTranslation: () => ({
      t: (key: string) => key,
    }),
  }
})

vi.mock('lucide-react', () => ({
  Check: () => null,
  Copy: () => null,
}))

vi.mock('@/features/skill/skill-card', () => ({
  SkillCard: () => null,
}))

vi.mock('@/shared/components/skeleton-loader', () => ({
  SkeletonList: () => null,
}))

vi.mock('@/shared/hooks/use-skill-queries', () => ({
  useSearchSkills: () => ({
    data: { items: [] },
    isLoading: false,
  }),
}))

import { renderToStaticMarkup } from 'react-dom/server'
import { LandingPage } from './landing'

describe('LandingPage', () => {
  it('exports a named component function', () => {
    expect(typeof LandingPage).toBe('function')
  })

  it('renders the hero, install pill, three-step onboarding, and popular sections', () => {
    const html = renderToStaticMarkup(<LandingPage />)

    expect(html).toContain('landing.hero.titleStart')
    expect(html).toContain('landing.hero.titleEnd')
    expect(html).toContain('landing.hero.subtitle')
    expect(html).toContain('landing.installBanner.copy')
    expect(html).toContain('landing.steps.title')
    expect(html).toContain('landing.steps.cli.title')
    expect(html).toContain('home.popularTitle')
  })
})
