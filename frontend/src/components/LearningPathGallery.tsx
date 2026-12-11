import { useState } from 'react'
import CircularGallery from './CircularGallery.jsx'
import { learningPathGalleryItems } from '../data/learningPaths'
import { usePrefersReducedMotion } from '../lib/usePrefersReducedMotion'
import { useTheme } from '../lib/theme'

function supportsWebGL2(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2')
    context?.getExtension('WEBGL_lose_context')?.loseContext()
    return Boolean(context)
  } catch {
    return false
  }
}

function StaticGallery() {
  return <ul className="fn-learning-gallery-fallback" aria-label="Learning paths">
    {learningPathGalleryItems.map((item) => <li key={item.image}>
      <figure>
        <img src={item.image} alt="" loading="lazy" />
        <figcaption>{item.text}</figcaption>
      </figure>
    </li>)}
  </ul>
}

export function LearningPathGallery() {
  const prefersReducedMotion = usePrefersReducedMotion()
  const { theme } = useTheme()
  const [webGLAvailable] = useState(supportsWebGL2)

  if (!webGLAvailable || prefersReducedMotion) return <StaticGallery />

  return <CircularGallery
    items={learningPathGalleryItems}
    bend={3}
    textColor={theme === 'dark' ? '#eef4f6' : '#162028'}
    borderRadius={0.05}
    scrollEase={0.05}
    itemSize={0.9}
    itemAspect={1.18}
    font="600 22px Chakra Petch"
    dpr={1.5}
    aria-label="Explore six technical learning paths"
  />
}
