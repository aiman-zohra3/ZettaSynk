"use client"

import React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Lightbulb, TrendingUp, Users, Package, Percent } from "lucide-react"

const iconMap = {
  "Top Customer": Users,
  "Best Product": Package,
  "Seasonal Trend": TrendingUp,
  "Discount Impact": Percent,
  "Default": Lightbulb
}

export function BusinessInsights({ insights }) {
  if (!insights || insights.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Business Insights</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No insights available yet.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">AI-Generated Insights</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {insights.map((insight, index) => {
          const IconComponent = iconMap[insight.title] || iconMap.Default
          return (
            <Card key={index}>
              <CardHeader className="pb-3">
                <div className="flex items-center space-x-2">
                  <IconComponent className="h-5 w-5 text-blue-600" />
                  <CardTitle className="text-sm font-medium">
                    {insight.title}
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-2">
                  {insight.content}
                </p>
                {insight.recommendation && (
                  <div className="mt-3 p-3 bg-blue-50 rounded-md border border-blue-200">
                    <p className="text-xs font-semibold text-blue-800 mb-1">
                      Recommendation:
                    </p>
                    <p className="text-sm text-blue-700">
                      {insight.recommendation}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
