import { createContext, useContext } from 'react'

/** When true, slides render their final state without animation (used for PNG export). */
export const StaticContext = createContext(false)
export const useStatic = () => useContext(StaticContext)
