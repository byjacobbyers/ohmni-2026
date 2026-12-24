'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { useCycle } from 'motion/react'
import AuroraBits from '@/components/animations/aurora-bits'
import Route from '@/components/route'
import MenuButton from '@/components/header/menu-button'
import MobileNav from '@/components/navigation/mobile'
import DesktopNav from '@/components/navigation/desktop'
import { PRIMARY_AURORA_STOPS } from '@/components/ui/primary-button-aurora-layers'
import { cn } from '@/lib/utils'
import type { HeaderProps } from '@/types/components/header-type'
import { motion } from 'motion/react'

const BOOK_NOW_TITLE = 'Book Now'

/** Scroll progress 0–1; past 5% of the page switches logo → ring. */
function usePageScrollProgress() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const update = () => {
      const el = document.documentElement
      const maxScroll = Math.max(1, el.scrollHeight - window.innerHeight)
      const y = window.scrollY ?? el.scrollTop
      setProgress(Math.min(1, Math.max(0, y / maxScroll)))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  return progress
}

/** ViewBox units for the ring (display size comes from `w-7 h-7` = 7×`--spacing`). */
const LOGO_VB = 32
const RING_STROKE = 2.2
/** Stroke is centered on the path; outer edge flush with logo box in viewBox space. */
const RING_R = LOGO_VB / 2 - RING_STROKE / 2
const RING_C = 2 * Math.PI * RING_R

function HeaderScrollLogoMark({ brandName }: { brandName: string }) {
  const progress = usePageScrollProgress()
  const showRing = progress > 0.05
  const offset = RING_C * (1 - progress)

  return (
    <div
      className="relative flex h-7 w-7 items-center justify-center"
      aria-hidden
    >
      <div className="aspect-square p-[0.5px] h-full w-full overflow-hidden">
        <img
          src="/ohmni.svg"
          alt={`${brandName} logo`}
          className="h-full w-full object-contain"
        />
      </div>
      <svg
        viewBox={`0 0 ${LOGO_VB} ${LOGO_VB}`}
        preserveAspectRatio="xMidYMid meet"
        className={cn(
          'pointer-events-none absolute inset-0 z-10 block transition-opacity duration-200 ease-out motion-reduce:transition-none',
          showRing ? 'opacity-100' : 'opacity-0'
        )}
      >
        <circle
          cx={LOGO_VB / 2}
          cy={LOGO_VB / 2}
          r={RING_R}
          fill="none"
          stroke="var(--primary)"
          strokeWidth={RING_STROKE}
        />
        <circle
          cx={LOGO_VB / 2}
          cy={LOGO_VB / 2}
          r={RING_R}
          fill="none"
          stroke="var(--foreground)"
          strokeWidth={RING_STROKE}
          strokeLinecap="round"
          strokeDasharray={RING_C}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${LOGO_VB / 2} ${LOGO_VB / 2})`}
        />
      </svg>
    </div>
  )
}

export default function Header({ navigation, brandName, brandTagline, lang }: HeaderProps) {
  const [isOpen, toggleDropdown] = useCycle(false, true)
  const headerRef = useRef<HTMLElement>(null)
  const [dimensions, setDimensions] = useState({ height: 64 })
  const [headerAuroraActive, setHeaderAuroraActive] = useState(false)
  const [headerAuroraMounted, setHeaderAuroraMounted] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const measure = () => {
      if (headerRef.current) {
        setDimensions({ height: headerRef.current.offsetHeight })
      }
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 16)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  const closeMenu = () => {
    toggleDropdown()
  }

  return (
    <>
      <header
        ref={headerRef}
        className={cn(
          'sticky top-0 z-50 w-full border-b-4 border-primary px-5 isolate transition-shadow duration-200 ease-out',
          scrolled && 'shadow-md'
        )}
      >
        {/* Decoration is clipped here rather than on the header, so the nav
            dropdown can extend below the bar without being cut off. */}
        <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-0 z-0 bg-background transition-opacity duration-200 ease-out',
            scrolled ? 'opacity-100' : 'opacity-80',
            headerAuroraActive && 'opacity-0 motion-reduce:opacity-100'
          )}
          />
          <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-0 z-0 transition-opacity duration-300 ease-out opacity-0 motion-reduce:opacity-0',
            headerAuroraActive && 'opacity-100'
          )}
        >
          {headerAuroraMounted ? (
            <div className="relative h-full min-h-16 w-full">
              <span aria-hidden className="absolute inset-0 bg-muted/40" />
              <AuroraBits
                colorStops={[...PRIMARY_AURORA_STOPS]}
                blend={0.5}
                amplitude={1}
                speed={0.6}
                />
            </div>
          ) : null}
        </div>
        </div>
        <div className="relative z-10 flex h-16 items-center justify-between">
          <Link
            href={lang === 'es' ? '/es' : '/'}
            className="inline-flex items-center gap-2 self-center"
          >
            <HeaderScrollLogoMark brandName={brandName} />
            <div className="flex items-end gap-2 leading-none">
              <h1
                className="text-2xl font-bold leading-none p-0 lg:text-3xl"
                title={brandName}
              >
                {brandName.toUpperCase()}
              </h1>
              <span className="text-sm pb-[2px] md:pb-[3px] uppercase leading-none">
                {brandTagline}
              </span>
            </div>
          </Link>
          <DesktopNav
            items={navigation?.items}
            lang={lang}
            bookNowTitle={BOOK_NOW_TITLE}
            onBookNowHoverChange={(active) => {
              if (active) setHeaderAuroraMounted(true)
              setHeaderAuroraActive(active)
            }}
          />
          <div className="flex lg:hidden">
            <MenuButton
              onClick={() => toggleDropdown()}
              isOpen={isOpen}
              defaultColor="var(--foreground)"
            />
          </div>
        </div>
      </header>

      <motion.div
        initial={'closed'}
        animate={isOpen ? 'open' : 'closed'}
        transition={{ duration: 1, ease: [0.83, 0, 0.17, 1] }}
        variants={{
          closed: {
            y: '-100%',
            opacity: 0,
          },
          open: {
            y: 0,
            opacity: 1,
          },
        }}
        style={{
          paddingTop: dimensions.height,
        }}
        className='fixed left-0 top-0 z-40 flex h-[100dvh] w-screen flex-col overflow-y-auto bg-background lg:hidden'
        aria-hidden={!isOpen}
        // inert pairs with aria-hidden: without it the closed drawer's links
        // stay keyboard-focusable (Lighthouse aria-hidden-focus)
        inert={!isOpen}
        // Lenis swallows wheel events for the page; this hands them back so
        // the drawer scrolls natively with a wheel or trackpad
        data-lenis-prevent
      >
        {navigation && (
          <MobileNav
            data={navigation}
            lang={lang}
            closeMenu={closeMenu}
            onBookNowHoverChange={(active) => {
              if (active) setHeaderAuroraMounted(true)
              setHeaderAuroraActive(active)
            }}
          />
        )}
      </motion.div>
    </>
  )
}
