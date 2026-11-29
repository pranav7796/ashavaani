import type { SavedVisit } from "./types"

/** A small Bundle for a later sandbox. Not a validated FHIR document. */
export function fhirBundle(visit: SavedVisit): Record<string, unknown> {
  const patientId = visit.household_id
  const observations: Record<string, unknown>[] = [
    {
      resourceType: "Observation",
      status: "final",
      code: { text: "Visit type" },
      subject: { reference: `Patient/${patientId}` },
      valueString: visit.visit_type,
    },
  ]
  const sys = visit.fields.bp_systolic
  const dia = visit.fields.bp_diastolic
  if (sys != null && dia != null) {
    observations.push({
      resourceType: "Observation",
      status: "final",
      code: { text: "Blood pressure" },
      subject: { reference: `Patient/${patientId}` },
      valueString: `${sys}/${dia}`,
    })
  }
  if (visit.fields.weight_kg != null) {
    observations.push({
      resourceType: "Observation",
      status: "final",
      code: { text: "Body weight" },
      subject: { reference: `Patient/${patientId}` },
      valueQuantity: { value: visit.fields.weight_kg, unit: "kg" },
    })
  }
  if (visit.fields.hb != null) {
    observations.push({
      resourceType: "Observation",
      status: "final",
      code: { text: "Hemoglobin" },
      subject: { reference: `Patient/${patientId}` },
      valueQuantity: { value: visit.fields.hb, unit: "g/dL" },
    })
  }
  return {
    resourceType: "Bundle",
    type: "collection",
    meta: { note: "FHIR-like, not validated, for a future ABDM sandbox" },
    entry: [
      {
        resource: {
          resourceType: "Patient",
          id: patientId,
          name: [{ text: visit.household_name }],
        },
      },
      {
        resource: {
          resourceType: "Encounter",
          status: "finished",
          class: { code: "HH", display: visit.visit_type },
          subject: { reference: `Patient/${patientId}` },
          period: { start: visit.created_at },
        },
      },
      ...observations.map((resource) => ({ resource })),
    ],
  }
}
