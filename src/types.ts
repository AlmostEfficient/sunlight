export interface DocHut {
  name: string
  bookingUrl: string
}

export interface Place {
  id: string
  name: string
  region: string
  summary: string
  lat: number
  lon: number
  driveTimeHours: number
  driveTimeLabel: string
  tripLengthDays: 1 | 2 | 3
  docHut: DocHut | null
  tags: string[]
  highlights: string[]
}

export interface DayForecast {
  date: string
  label: string
  weatherCode: number
  tempMax: number
  tempMin: number
  precipitationProbability: number
  windSpeedMax: number
}

export interface PlaceForecast {
  placeId: string
  forecasts: DayForecast[]
  fetchedAt: number
}

export interface WeatherCache {
  [placeId: string]: PlaceForecast
}

export type WeatherCondition = 'SUN' | 'CLOUD' | 'RAIN' | 'WIND' | 'SNOW' | 'STORM'

export interface FilterState {
  tripLengths: (1 | 2 | 3)[]
  avoidRain: boolean
  mildTemps: boolean
  tags: string[]
}
