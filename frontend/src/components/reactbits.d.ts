declare module '*.jsx' {
  import type { ComponentType, CSSProperties } from 'react'

  export interface CircularGalleryItem {
    image: string
    text?: string
    description?: string
    alt?: string
  }

  export interface CircularGalleryProps {
    items?: CircularGalleryItem[]
    bend?: number
    textColor?: string
    borderRadius?: number
    font?: string
    fontUrl?: string
    scrollSpeed?: number
    scrollEase?: number
    itemSize?: number
    itemAspect?: number
    gap?: number
    wave?: number
    fadeEdges?: number
    shadow?: number
    grayscale?: boolean
    showTitles?: boolean
    snap?: boolean
    autoScroll?: number
    openOnClick?: boolean
    intro?: boolean
    onItemClick?: (item: CircularGalleryItem, index: number) => void
    onActiveChange?: (index: number) => void
    dpr?: number
    className?: string
    style?: CSSProperties
    'aria-label'?: string
  }

  const CircularGallery: ComponentType<CircularGalleryProps>
  export default CircularGallery
}
