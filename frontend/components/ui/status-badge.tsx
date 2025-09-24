import { cn } from "@/lib/utils"

interface StatusBadgeProps {
  status: string
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const statusStyles = {
    Pending: "bg-warning/10 text-warning border-warning/20",
    "In Progress": "bg-primary/10 text-primary border-primary/20",
    Assigned: "bg-blue-100 text-blue-800 border-blue-200",
    Closed: "bg-success/10 text-success border-success/20",
    Resolved: "bg-success/10 text-success border-success/20",
    Rejected: "bg-destructive/10 text-destructive border-destructive/20",
  }

  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border",
        statusStyles[status as keyof typeof statusStyles] || "bg-muted text-muted-foreground border-border",
        className,
      )}
    >
      {status}
    </span>
  )
}
