import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export function CalendarLegend() {
  const legendItems = [
    {
      category: "Holidays & Events",
      items: [
        { name: "Public Holiday", color: "#ef4444" },
        { name: "Company Event", color: "#10b981" },
        { name: "Training Day", color: "#3b82f6" },
      ],
    },
    {
      category: "Timesheet Status",
      items: [
        { name: "Draft", color: "#6b7280" },
        { name: "Submitted", color: "#3b82f6" },
        { name: "Approved", color: "#10b981" },
        { name: "Rejected", color: "#ef4444" },
      ],
    },
    {
      category: "Leave Requests",
      items: [
        { name: "Pending Leave", color: "#f59e0b" },
        { name: "Approved Leave", color: "#10b981" },
        { name: "Rejected Leave", color: "#ef4444" },
      ],
    },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Legend</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {legendItems.map((category) => (
          <div key={category.category}>
            <h4 className="text-sm font-medium text-gray-900 mb-3">{category.category}</h4>
            <div className="space-y-2">
              {category.items.map((item) => (
                <div key={item.name} className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded" style={{ backgroundColor: item.color }} />
                  <span className="text-sm text-gray-700">{item.name}</span>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="pt-4 border-t">
          <h4 className="text-sm font-medium text-gray-900 mb-3">Tips</h4>
          <ul className="text-xs text-gray-600 space-y-1">
            <li>• Click on events to view details</li>
            <li>• Today's date is highlighted in blue</li>
            <li>• Admins can add company events</li>
            <li>• Multi-day leaves span across dates</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}
