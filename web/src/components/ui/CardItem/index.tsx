import { Check } from 'lucide-react'
import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'

interface CardItemProps {
  id: string
  title: React.ReactNode
  description?: React.ReactNode
  imageUrl?: string
  isSelected?: boolean
  onSelect?: (id: string, selected: boolean) => void
  onClick?: (id: string) => void
}

export default function CardItem({
  id,
  title,
  description,
  imageUrl,
  isSelected = false,
  onSelect,
  onClick
}: CardItemProps) {
  const [selected, setSelected] = useState(isSelected)

  const handleCardClick = (e: React.MouseEvent) => {
    // If there's selection capability, don't navigate on card click
    if (onSelect) {
      // Don't navigate if clicking the checkbox area
      const target = e.target as HTMLElement
      if (target.closest('[data-checkbox]')) {
        return
      }
      // For selectable cards, don't navigate on card body click
      return
    }
    // For non-selectable cards, navigate on any click
    onClick?.(id)
  }

  const handleCheckboxClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    const newSelected = !selected
    setSelected(newSelected)
    onSelect?.(id, newSelected)
  }

  return (
    <Card
      onClick={handleCardClick}
      className={`relative group cursor-pointer rounded-lg border transition-all duration-200 hover:shadow-md hover:scale-105 hover:z-10 ${
        onSelect && selected
          ? 'border-primary bg-primary/5 shadow-sm'
          : 'border-border hover:border-primary/50'
      }`}
    >
      {onSelect && (
        <div
          data-checkbox
          onClick={handleCheckboxClick}
          className={`absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full border transition-all cursor-pointer ${
            selected
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-muted-foreground/30 bg-background group-hover:border-primary/50'
          }`}
        >
          {selected && <Check className="h-3 w-3" />}
        </div>
      )}

      <CardContent className="p-4">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={typeof title === 'string' ? title : 'Card image'}
            className="mb-3 h-32 w-full rounded-md object-cover"
          />
        ) : (
          <div className="mb-3 h-32 w-full rounded-md bg-muted flex items-center justify-center">
            <span className="text-muted-foreground text-sm">No image</span>
          </div>
        )}

        <div className="space-y-2">
          <h3 className="font-semibold text-foreground leading-tight">
            {title}
          </h3>
          {description && (
            <div className="text-sm text-muted-foreground">
              {description}
            </div>
          )}
        </div>
      </CardContent>

      {onSelect && (
        <div className={`absolute inset-0 rounded-lg ring-2 ring-primary transition-opacity pointer-events-none ${
          selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-50'
        }`} />
      )}
    </Card>
  )
}