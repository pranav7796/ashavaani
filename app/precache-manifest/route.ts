import fs from "node:fs"
import path from "node:path"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

function walk(dir: string, urls: string[]) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walk(full, urls)
      continue
    }
    if (entry.name.endsWith(".map")) continue
    const rel = path.relative(path.join(process.cwd(), ".next"), full).split(path.sep).join("/")
    urls.push(`/_next/${rel}`)
  }
}

export function GET() {
  const root = path.join(process.cwd(), ".next", "static")
  const urls: string[] = []
  if (fs.existsSync(root)) walk(root, urls)
  return Response.json({ urls })
}
