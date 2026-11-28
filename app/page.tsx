import Home from "@/components/Home"

export const dynamic = "force-dynamic"

export default function Page() {
  const gnaniConfigured = Boolean(process.env.GNANI_API_KEY?.trim())
  return <Home gnaniConfigured={gnaniConfigured} />
}
