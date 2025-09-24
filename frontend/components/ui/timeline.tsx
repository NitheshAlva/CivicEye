import { CheckCircle, Circle, Clock } from "lucide-react"

interface TimelineItem {
  status: string
  timestamp: string
  note: string
}

interface TimelineProps {
  items: TimelineItem[]
}

export function Timeline({ items }: TimelineProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getStatusIcon = (status: string, index: number, isLast: boolean) => {
    const isCompleted = ["Closed", "Resolved"].includes(status)
    const isCurrent = index === items.length - 1 && !isCompleted

    if (isCompleted) {
      return <CheckCircle className="h-5 w-5 text-success" />
    } else if (isCurrent) {
      return <Clock className="h-5 w-5 text-primary" />
    } else {
      return <Circle className="h-5 w-5 text-muted-foreground" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Closed":
      case "Resolved":
        return "text-success"
      case "In Progress":
        return "text-primary"
      case "Assigned":
        return "text-blue-600"
      case "Pending":
        return "text-warning"
      default:
        return "text-muted-foreground"
    }
  }

  return (
    <div className="space-y-4">
      {items.map((item, index) => (
        <div key={index} className="flex gap-4">
          <div className="flex flex-col items-center">
            {getStatusIcon(item.status, index, index === items.length - 1)}
            {index < items.length - 1 && <div className="w-px h-8 bg-border mt-2" />}
          </div>
          <div className="flex-1 pb-4">
            <div className="flex items-center gap-2 mb-1">
              <span className={`font-medium ${getStatusColor(item.status)}`}>{item.status}</span>
              <span className="text-sm text-muted-foreground">{formatDate(item.timestamp)}</span>
            </div>
            <p className="text-sm text-muted-foreground">{item.note}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
