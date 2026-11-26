import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { getContent } from '../api/client.js'
import {
  defaultProfile,
  defaultProjects,
  defaultSiteSettings,
  defaultTech,
} from '../../shared/contentDefaults.js'

const ContentContext = createContext(null)

const CACHE_KEY = 'portfolio_content_cache_v1'

const fallbackContent = {
  schemaVersion: 1,
  settings: defaultSiteSettings,
  profile: defaultProfile,
  projects: defaultProjects.map((project, index) => ({
    ...project,
    _id: project.slug || `fallback-project-${index}`,
  })),
  tech: defaultTech,
}

// Last successful API payload, so repeat visits paint real CMS content instantly.
function readCachedContent() {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (
      parsed?.schemaVersion !== 1 ||
      !parsed.settings ||
      !parsed.profile ||
      !Array.isArray(parsed.projects)
    ) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function writeCachedContent(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data))
  } catch {
    // Cache is best-effort (quota / private mode).
  }
}

export function ContentProvider({ children }) {
  // Never block first paint: render cached content, then bundled defaults.
  const [content, setContent] = useState(() => readCachedContent() || fallbackContent)
  const [loading, setLoading] = useState(false)
  const [offline, setOffline] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const data = await getContent()
      if (data?.settings && data?.profile) {
        setContent(data)
        writeCachedContent(data)
      }
      setOffline(false)
    } catch {
      // Keep whatever is already on screen (cache or defaults).
      setOffline(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  return (
    <ContentContext.Provider value={{ content, loading, offline, refresh }}>
      {children}
    </ContentContext.Provider>
  )
}

export function useContent() {
  const ctx = useContext(ContentContext)
  if (!ctx) throw new Error('useContent must be used inside ContentProvider')
  return ctx
}
