import Patient from "@/components/Patient"

export const dynamic = "force-dynamic"

export default function PatientPage() {
  const gnaniConfigured = Boolean(process.env.GNANI_API_KEY?.trim())
  return <Patient gnaniConfigured={gnaniConfigured} />
}
