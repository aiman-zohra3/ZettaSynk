"use client"

import React from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { ArrowUpRight, ArrowDownRight } from "lucide-react"

export function CategoryPerformance({ categories }) {
  if (!categories || categories.length === 0) {
    return <p className="text-center text-muted-foreground py-8">No category data available</p>
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Category</TableHead>
          <TableHead>Total Sales</TableHead>
          <TableHead>Growth Rate</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {categories.map((category) => (
          <TableRow key={category.id}>
            <TableCell className="font-medium">{category.name}</TableCell>
            <TableCell>${category.total_sales?.toLocaleString() || 0}</TableCell>
            <TableCell>
              <div className="flex items-center gap-1">
                {category.growth_rate >= 0 ? (
                  <ArrowUpRight className="h-3 w-3 text-green-500" />
                ) : (
                  <ArrowDownRight className="h-3 w-3 text-red-500" />
                )}
                {Math.abs(category.growth_rate * 100).toFixed(1)}%
              </div>
            </TableCell>
            <TableCell>
              <Badge variant={category.growth_rate >= 0 ? "default" : "destructive"}>
                {category.growth_rate >= 0 ? "Growing" : "Declining"}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
