import { cn } from '@/shared/lib/utils'

export const APP_HEADER_BASE_CLASS_NAME =
  'sticky top-0 z-50 border-b bg-white transition-shadow duration-200'

export const APP_HEADER_INNER_CLASS_NAME =
  'mx-auto flex w-full max-w-[1200px] items-center justify-between px-4 py-4 sm:px-6 md:px-8'

export const APP_HEADER_ELEVATED_CLASS_NAME = 'shadow-[0_10px_24px_-20px_rgba(15,23,42,0.32)]'

export function getAppHeaderClassName(isElevated: boolean): string {
  return cn(APP_HEADER_BASE_CLASS_NAME, isElevated && APP_HEADER_ELEVATED_CLASS_NAME)
}
