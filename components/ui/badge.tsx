import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-xs font-medium w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive transition-[color,box-shadow] overflow-hidden",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground [a&]:hover:bg-primary/90",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/90",
        destructive:
          "border-transparent bg-destructive text-white [a&]:hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60",
        outline:
          "text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, asChild = false, ...props }: BadgeProps & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "span"

  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

// Campaign Status Badge Component
export function CampaignStatusBadge({ 
  status, 
  className, 
  ...props 
}: { 
  status: 'completed' | 'in-progress' | 'failed' | 'paused' | 'pending';
  className?: string; 
} & React.HTMLAttributes<HTMLDivElement>) {
  
  const getStatusClasses = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-200 hover:bg-green-100'
      case 'in-progress':
        return 'bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-100'
      case 'failed':
        return 'bg-red-100 text-red-800 border-red-200 hover:bg-red-100'
      case 'paused':
        return 'bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100'
      case 'pending':
        return 'bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-100'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-100'
    }
  }

  const getDisplayText = (status: string) => {
    switch (status.toLowerCase()) {
      case 'in-progress':
        return 'In progress'
      default:
        return status.charAt(0).toUpperCase() + status.slice(1)
    }
  }

  return (
    <Badge 
      className={cn(
        getStatusClasses(status),
        className
      )} 
      {...props}
    >
      {getDisplayText(status)}
    </Badge>
  )
}

export { Badge, badgeVariants }
