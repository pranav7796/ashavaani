"use client"

import { useEffect } from "react"
import { applyLargeText } from "@/lib/display"

export default function DisplayPrefs() {
  useEffect(() => {
    applyLargeText()
  }, [])
  return null
}
