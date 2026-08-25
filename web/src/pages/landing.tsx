import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Check, Copy } from 'lucide-react'
import { SkillCard } from '@/features/skill/skill-card'
import { SkeletonList } from '@/shared/components/skeleton-loader'
import { useSearchSkills } from '@/shared/hooks/use-skill-queries'
import { useCopyToClipboard } from '@/shared/lib/clipboard'
import { resolvePublicRegistryUrl } from '@/shared/lib/registry-url'

/**
 * Enterprise-style landing page with a restrained black & white visual language.
 *
 * Sections: centered hero with agent install pill, three-step onboarding, popular skills.
 * Popular skills stay aligned with the current registry state.
 */

function getAppBaseUrl(): string {
  if (typeof window === 'undefined') {
    return 'https://skill.xfyun.cn'
  }
  const runtimeConfig = window.__SKILLHUB_RUNTIME_CONFIG__
  return resolvePublicRegistryUrl(
    runtimeConfig?.appBaseUrl,
    `${window.location.protocol}//${window.location.host}`,
  )
}

/** Brand mark: two outlined "eyes" after the SkillHub wordmark; they follow the cursor. */
function SkillhubEyes() {
  const eyesRef = useRef<HTMLSpanElement>(null)
  const [look, setLook] = useState({ x: 0, y: 0 })

  useEffect(() => {
    let frame = 0
    const handleMouseMove = (event: MouseEvent) => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const element = eyesRef.current
        if (!element) return
        const bounds = element.getBoundingClientRect()
        const dx = (event.clientX - (bounds.left + bounds.width / 2)) / 260
        const dy = (event.clientY - (bounds.top + bounds.height / 2)) / 260
        const length = Math.hypot(dx, dy)
        const scale = length > 1 ? 1 / length : 1
        setLook({ x: dx * scale, y: dy * scale })
      })
    }
    window.addEventListener('mousemove', handleMouseMove)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  const headShift = {
    transform: `translate(${look.x * 1.6}px, ${look.y * 2.2}px)`,
    transition: 'transform 90ms linear',
  }
  const pupilShift = {
    transform: `translate(${look.x * 3.4}px, ${look.y * 3}px)`,
    transition: 'transform 90ms linear',
  }

  return (
    <span
      ref={eyesRef}
      aria-hidden
      className="landing-eyes relative -left-2 -top-3 mx-0.5 -mr-[28px] inline-block h-[22px] w-[34px] shrink-0 sm:-top-4 sm:-mr-[36px] sm:h-[28px] sm:w-[44px] md:-mr-[42px] md:h-[32px] md:w-[50px]"
    >
      <svg viewBox="0 0 50 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-full w-full overflow-visible">
        <g style={headShift}>
          <g className="landing-eye-bob">
            <rect x="4" y="1" width="18.67" height="23.44" rx="10.72" fill="#fff" stroke="#000" strokeWidth="1.5" />
            <circle cx="13.3" cy="12.7" r="5.4" fill="#000" style={pupilShift} />
          </g>
          <g className="landing-eye-bob landing-eye-bob-alt">
            <rect x="27.33" y="1" width="18.67" height="23.44" rx="10.72" fill="#fff" stroke="#000" strokeWidth="1.5" />
            <circle cx="36.7" cy="12.7" r="5.4" fill="#000" style={pupilShift} />
          </g>
        </g>
      </svg>
    </span>
  )
}

/** Staggered comet dashes orbiting the install pill border. */
const PILL_DASH_SEGMENTS = [
  { opacity: 0.1, dash: 8.75, offset: 0 },
  { opacity: 0.18, dash: 7.17, offset: -0.79 },
  { opacity: 0.3, dash: 5.6, offset: -1.57 },
  { opacity: 0.48, dash: 4.02, offset: -2.36 },
  { opacity: 0.72, dash: 2.45, offset: -3.15 },
  { opacity: 1, dash: 1.05, offset: -3.85 },
]

function CommandSnippet({ command }: { command: string }) {
  const { t } = useTranslation()
  const [copied, copy] = useCopyToClipboard()

  const label = copied
    ? (t('copyButton.copied') || 'Copied')
    : (t('copyButton.copy') || 'Copy')

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border bg-secondary/50 px-4 py-3" style={{ borderColor: 'hsl(var(--border))' }}>
      <code className="overflow-x-auto whitespace-nowrap font-mono text-sm text-foreground">{command}</code>
      <button
        type="button"
        onClick={() => copy(command).catch((err) => console.error('Failed to copy:', err))}
        aria-label={label}
        title={label}
        className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer"
      >
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      </button>
    </div>
  )
}

export function LandingPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const registryUrl = useMemo(() => getAppBaseUrl(), [])

  const { data: popularSkills, isLoading: isLoadingPopular } = useSearchSkills({
    sort: 'downloads',
    size: 6,
  })

  const [bannerCopied, copyBanner] = useCopyToClipboard()

  const installDocUrl = `${registryUrl}/install/skillhub.md`
  const installPrompt = t('landing.installBanner.prompt', { url: installDocUrl })
  const heroTitle = `${t('landing.hero.titleStart')} SkillHub ${t('landing.hero.titleEnd')}`

  const handleSkillClick = (namespace: string, slug: string) => {
    navigate({ to: `/space/${namespace}/${encodeURIComponent(slug)}` })
  }

  return (
    <div className="w-full pb-24">
      {/* Hero */}
      <section className="pt-16 md:pt-24">
        <div className="mx-auto max-w-[1100px] text-center">
          <h1
            aria-label={heroTitle}
            className="m-0 flex items-center justify-center font-sans text-[30px] font-medium leading-[1.15] tracking-0 text-foreground sm:text-[44px] md:text-[56px] md:leading-[64px]"
          >
            <span className="inline-flex flex-wrap items-center justify-center">
              <span className="shrink-0">{t('landing.hero.titleStart')}</span>
              <span className="inline-flex shrink-0 items-center justify-center">
                <span>&nbsp;SkillHub</span>
                <SkillhubEyes />
              </span>
              <span className="shrink-0">{t('landing.hero.titleEnd')}</span>
            </span>
          </h1>
          <div className="mt-5 flex justify-center">
            <span className="text-[16px] font-normal leading-7 tracking-[-0.17px] text-foreground/60 md:text-[20px]">
              {t('landing.hero.subtitle')}
            </span>
          </div>
        </div>

        {/* Agent install pill */}
        <div className="mt-[68px] flex justify-center">
          <div className="relative flex h-12 w-full max-w-[655px] items-center gap-3 overflow-hidden rounded-full border border-[#E6E9EF] bg-white py-[5px] pl-5 pr-[5px]">
            <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit]">
              <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 604 48" preserveAspectRatio="none">
                {PILL_DASH_SEGMENTS.map((segment) => (
                  <rect
                    key={segment.offset}
                    x="0.5"
                    y="0.5"
                    width="603"
                    height="47"
                    rx="23"
                    pathLength={100}
                    fill="none"
                    stroke="#000000"
                    strokeWidth="1"
                    strokeLinecap="round"
                    strokeOpacity={segment.opacity}
                    strokeDasharray={`${segment.dash} ${100 - segment.dash}`}
                    strokeDashoffset={segment.offset}
                  >
                    <animate
                      attributeName="stroke-dashoffset"
                      from={segment.offset}
                      to={segment.offset - 100}
                      dur="5s"
                      repeatCount="indefinite"
                      calcMode="linear"
                    />
                  </rect>
                ))}
              </svg>
            </span>
            <span className="relative z-10 min-w-0 flex-1 truncate text-left text-[14px] font-normal leading-[22px] text-foreground">
              {t('landing.installBanner.text', { url: installDocUrl })}
            </span>
            <button
              type="button"
              onClick={() => copyBanner(installPrompt).catch((err) => console.error('Failed to copy:', err))}
              aria-label={bannerCopied ? (t('copyButton.copied') || 'Copied') : t('landing.installBanner.copy')}
              className="relative z-10 flex h-9 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-[#202020] px-5 text-[14px] font-medium leading-[22px] text-white transition-colors duration-150 hover:bg-[#383838] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {bannerCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {bannerCopied ? t('copyButton.copied') : t('landing.installBanner.copy')}
            </button>
          </div>
        </div>
      </section>

      {/* Three-step onboarding */}
      <section className="pt-20 md:pt-28">
        <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
          {t('landing.steps.label')}
        </p>
        <h2 className="mt-3 text-xl font-semibold tracking-tight text-foreground md:text-2xl">
          {t('landing.steps.title')}
        </h2>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* 01 Register */}
          <div className="flex flex-col rounded-xl border bg-card p-8" style={{ borderColor: 'hsl(var(--border-card))' }}>
            <span className="text-sm font-medium text-muted-foreground">01</span>
            <h3 className="mt-3 text-lg font-medium text-foreground">{t('landing.steps.register.title')}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed" style={{ color: 'hsl(var(--text-secondary))' }}>
              {t('landing.steps.register.description')}
            </p>
            <div className="mt-6 flex items-center gap-4">
              <Link
                to="/register"
                search={{ returnTo: '' }}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                {t('landing.steps.register.signup')}
              </Link>
              <Link
                to="/login"
                search={{ returnTo: '' }}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {t('landing.steps.register.login')}
              </Link>
            </div>
          </div>

          {/* 02 Install CLI */}
          <div className="flex flex-col rounded-xl border bg-card p-8" style={{ borderColor: 'hsl(var(--border-card))' }}>
            <span className="text-sm font-medium text-muted-foreground">02</span>
            <h3 className="mt-3 text-lg font-medium text-foreground">{t('landing.steps.cli.title')}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed" style={{ color: 'hsl(var(--text-secondary))' }}>
              {t('landing.steps.cli.description')}
            </p>
            <div className="mt-6">
              <CommandSnippet command="npm i -g @astron-team/skillhub@latest" />
            </div>
          </div>

          {/* 03 Publish */}
          <div className="flex flex-col rounded-xl border bg-card p-8" style={{ borderColor: 'hsl(var(--border-card))' }}>
            <span className="text-sm font-medium text-muted-foreground">03</span>
            <h3 className="mt-3 text-lg font-medium text-foreground">{t('landing.steps.publish.title')}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed" style={{ color: 'hsl(var(--text-secondary))' }}>
              {t('landing.steps.publish.description')}
            </p>
            <div className="mt-6">
              <CommandSnippet command="skillhub publish ./my-skill" />
            </div>
          </div>
        </div>
      </section>

      {/* Popular skills */}
      <section className="pt-20 md:pt-28">
        <div className="mb-8 flex items-end justify-between">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">{t('home.popularTitle')}</h2>
          <Link
            to="/search"
            search={{ q: '', sort: 'downloads', page: 0, starredOnly: false }}
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            {t('home.viewAll')} →
          </Link>
        </div>
        {isLoadingPopular ? (
          <SkeletonList count={6} />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {popularSkills?.items.map((skill) => (
              <SkillCard
                key={skill.id}
                skill={skill}
                onClick={() => handleSkillClick(skill.namespace, skill.slug)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
