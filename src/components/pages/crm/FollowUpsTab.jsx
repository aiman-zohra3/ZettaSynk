"use client"

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Calendar, Clock, User } from 'lucide-react'

const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'

export default function FollowUpsTab() {
  const [followups, setFollowups] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchFollowups()
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(() => {
      fetchFollowups()
    }, 30000)
    
    return () => clearInterval(interval)
  }, [])

  const fetchFollowups = async () => {
    try {
      const response = await fetch(`${API_URL}/api/v1/workflows/followups`)
      const data = await response.json()
      if (data.success) {
        setFollowups(data.followups)
      }
    } catch (error) {
      console.error('Error fetching follow-ups:', error)
    } finally {
      setLoading(false)
    }
  }

  const isUpcoming = (date, time) => {
    const followupDateTime = new Date(`${date}T${time}`)
    const now = new Date()
    return followupDateTime > now
  }

  const isPast = (date, time) => {
    const followupDateTime = new Date(`${date}T${time}`)
    const now = new Date()
    return followupDateTime < now
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p>Loading follow-ups...</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Automated Follow-ups</CardTitle>
          <CardDescription>
            Follow-up reminders created by the Auto Follow-up Reminder workflow (24h lead time) when leads are created or moved to New, Qualified, or Proposition
          </CardDescription>
        </CardHeader>
        <CardContent>
          {followups.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No follow-ups scheduled yet</p>
              <p className="text-sm text-muted-foreground mt-2">
                Follow-ups will appear here when leads are created or moved to New, Qualified, or Proposition in CRM
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-medium">Lead Name</th>
                    <th className="text-left p-3 font-medium">Follow-up Date</th>
                    <th className="text-left p-3 font-medium">Follow-up Time</th>
                    <th className="text-left p-3 font-medium">Created By</th>
                    <th className="text-left p-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {followups.map((followup) => (
                    <tr 
                      key={followup.id} 
                      className={`border-b hover:bg-muted/50 ${
                        isPast(followup.follow_up_date, followup.follow_up_time) ? 'opacity-60' : ''
                      }`}
                    >
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{followup.lead_name}</span>
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span>{new Date(followup.follow_up_date).toLocaleDateString()}</span>
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span>{followup.follow_up_time}</span>
                        </div>
                      </td>
                      <td className="p-3">
                        <Badge variant="outline" className="text-xs">
                          {followup.created_by_workflow === 'crm_followup' ? 'Auto Follow-up' : 'Workflow'}
                        </Badge>
                      </td>
                      <td className="p-3">
                        {isUpcoming(followup.follow_up_date, followup.follow_up_time) ? (
                          <Badge className="bg-blue-100 text-blue-800">Upcoming</Badge>
                        ) : (
                          <Badge variant="secondary">Past Due</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary Stats */}
      {followups.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Follow-ups</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{followups.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Upcoming</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {followups.filter(f => isUpcoming(f.follow_up_date, f.follow_up_time)).length}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Past Due</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-600">
                {followups.filter(f => isPast(f.follow_up_date, f.follow_up_time)).length}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
