import { useState, useMemo, useCallback } from 'react'
import type { Place, PlaceForecast, FilterState } from '../types'

const DEFAULT_FILTERS: FilterState = {
  tripLengths: [1, 2, 3],
  avoidRain: false,
  mildTemps: false,
  tags: [],
}

interface UseFiltersResult {
  filters: FilterState
  toggleTripLength: (days: 1 | 2 | 3) => void
  toggleAvoidRain: () => void
  toggleMildTemps: () => void
  toggleTag: (tag: string) => void
  resetFilters: () => void
  filterPlaces: (places: Place[], forecasts: Map<string, PlaceForecast>) => Place[]
}

export function useFilters(): UseFiltersResult {
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS)

  const toggleTripLength = useCallback((days: 1 | 2 | 3) => {
    setFilters((prev) => {
      const current = prev.tripLengths
      if (current.includes(days)) {
        // Don't allow removing the last one
        if (current.length === 1) return prev
        return { ...prev, tripLengths: current.filter((d) => d !== days) }
      }
      return { ...prev, tripLengths: [...current, days].sort() }
    })
  }, [])

  const toggleAvoidRain = useCallback(() => {
    setFilters((prev) => ({ ...prev, avoidRain: !prev.avoidRain }))
  }, [])

  const toggleMildTemps = useCallback(() => {
    setFilters((prev) => ({ ...prev, mildTemps: !prev.mildTemps }))
  }, [])

  const toggleTag = useCallback((tag: string) => {
    setFilters((prev) => {
      const current = prev.tags
      if (current.includes(tag)) {
        return { ...prev, tags: current.filter((t) => t !== tag) }
      }
      return { ...prev, tags: [...current, tag] }
    })
  }, [])

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS)
  }, [])

  const filterPlaces = useMemo(() => {
    return (places: Place[], forecasts: Map<string, PlaceForecast>): Place[] => {
      return places.filter((place) => {
        // Filter by trip length
        if (!filters.tripLengths.includes(place.tripLengthDays)) {
          return false
        }

        // Filter by tags
        if (filters.tags.length > 0) {
          const hasMatchingTag = filters.tags.some((tag) => place.tags.includes(tag))
          if (!hasMatchingTag) return false
        }

        // Weather-based filters require forecast data
        const forecast = forecasts.get(place.id)
        if (forecast) {
          // Avoid rain: filter out if any day has >50% precipitation chance
          if (filters.avoidRain) {
            const hasHighRain = forecast.forecasts.some(
              (day) => day.precipitationProbability > 50
            )
            if (hasHighRain) return false
          }

          // Mild temps: filter out if any day has max temp <15C or >28C
          if (filters.mildTemps) {
            const hasBadTemps = forecast.forecasts.some(
              (day) => day.tempMax < 15 || day.tempMax > 28
            )
            if (hasBadTemps) return false
          }
        }

        return true
      })
    }
  }, [filters])

  return {
    filters,
    toggleTripLength,
    toggleAvoidRain,
    toggleMildTemps,
    toggleTag,
    resetFilters,
    filterPlaces,
  }
}
