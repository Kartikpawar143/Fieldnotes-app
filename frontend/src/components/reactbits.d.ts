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

  export interface BranchedMenuItem {
    value: string
    label: string
    icon?: import('react').ReactNode
    href?: string
    onSelect?: () => void
  }

  export interface BranchedMenuSection {
    value?: string
    label: string
    children?: BranchedMenuItem[]
  }

  export interface BranchedMenuProps {
    items?: BranchedMenuSection[]
    defaultOpen?: number | number[]
    defaultActive?: string
    onSelect?: (value: string, item: BranchedMenuItem) => void
    onToggle?: (index: number, open: boolean) => void
    color?: string
    accentColor?: string
    lineColor?: string
    width?: number
    rowHeight?: number
    indent?: number
    trunk?: number
    radius?: number
    lineWidth?: number
    fontSize?: number
    drawDuration?: number
    foldDuration?: number
    className?: string
    ariaLabel?: string
    activeParentIndex?: number
  }

  const ReactBitsComponent: ComponentType<CircularGalleryProps | BranchedMenuProps>
  export default ReactBitsComponent
}
