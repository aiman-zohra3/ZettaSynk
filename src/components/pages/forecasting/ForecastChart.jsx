"use client"

import React from "react"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"

export function ForecastChart({ data }) {
  if (!data) return null

  const historical = data.historical || []
  const forecast = data.forecast || []

  const chartData = [
    ...historical.map((value, i) => ({
      period: `H-${historical.length - i}`,
      historical: value,
      forecast: null
    })),
    ...forecast.map((f, i) => ({
      period: `F-${i + 1}`,
      historical: null,
      forecast: f.value
    }))
  ]

  return (
    <div className="h-80">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="period" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Line 
            type="monotone" 
            dataKey="historical" 
            stroke="#2563eb" 
            strokeWidth={2}
            dot={{ r: 4 }}
            name="Historical"
          />
          <Line 
            type="monotone" 
            dataKey="forecast" 
            stroke="#16a34a" 
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={{ r: 4 }}
            name="Forecast"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
