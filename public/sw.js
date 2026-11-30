const CACHE = "ashavaani-v6"

async function store(cache, url) {
  const response = await fetch(url, { cache: "no-store" })
  if (!response.ok) return
  const headers = new Headers(response.headers)
  headers.delete("vary")
  const body = await response.arrayBuffer()
  await cache.put(url, new Response(body, { status: 200, headers }))
}

async function cacheShell() {
  const cache = await caches.open(CACHE)
  const pages = ["/", "/history", "/settings", "/supervisor", "/patient", "/inbox"]
  for (const page of pages) {
    try {
      await store(cache, page)
    } catch {
      /* the next online load can fill this in */
    }
  }
  try {
    const manifest = await fetch("/precache-manifest", { cache: "no-store" }).then((response) => response.json())
    const urls = Array.isArray(manifest.urls) ? manifest.urls : []
    await Promise.all(urls.map((url) => store(cache, url).catch(() => undefined)))
  } catch {
    /* shell HTML is already stored */
  }
  const fonts = [
    "/fonts/noto-sans-400.woff2",
    "/fonts/noto-sans-700.woff2",
    "/fonts/noto-devanagari-400.woff2",
    "/fonts/noto-devanagari-700.woff2",
    "/fonts/noto-kannada-400.woff2",
    "/fonts/noto-kannada-700.woff2",
  ]
  for (const font of fonts) {
    await store(cache, font).catch(() => undefined)
  }
  await store(cache, "/manifest.webmanifest").catch(() => undefined)
  await store(cache, "/icon-192.png").catch(() => undefined)
  await store(cache, "/icon-512.png").catch(() => undefined)
}

self.addEventListener("install", (event) => {
  event.waitUntil(cacheShell().then(() => self.skipWaiting()))
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener("fetch", (event) => {
  const request = event.request
  if (request.method !== "GET") return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone()
          caches.open(CACHE).then(async (cache) => {
            const headers = new Headers(copy.headers)
            headers.delete("vary")
            const body = await copy.arrayBuffer()
            await cache.put(request, new Response(body, { status: 200, headers }))
          }).catch(() => undefined)
        }
        return response
      })
      .catch(async () => {
        const cached = (await caches.match(request, { ignoreVary: true })) || (await caches.match(url.pathname))
        if (cached) return cached
        if (request.mode === "navigate") {
          const page = await caches.match(["/supervisor", "/patient", "/inbox"].includes(url.pathname) ? url.pathname : "/")
          if (page) return page
        }
        return new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } })
      }),
  )
})
