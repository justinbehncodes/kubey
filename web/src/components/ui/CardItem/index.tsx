import { Check } from 'lucide-react'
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
  const handleCardClick = (e: React.MouseEvent) => {
    // Don't navigate if clicking the checkbox area
    const target = e.target as HTMLElement
    if (target.closest('[data-checkbox]')) {
      return
    }
    // Navigate on card click
    onClick?.(id)
  }

  const handleCheckboxClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onSelect?.(id, !isSelected)
  }

  return (
    <Card
      onClick={handleCardClick}
      className={`relative group cursor-pointer rounded-lg border transition-all duration-200 hover:shadow-md hover:scale-105 hover:z-10 ${
        onSelect && isSelected
          ? 'border-primary bg-primary/5 shadow-sm'
          : 'border-border hover:border-primary/50'
      }`}
    >
      {onSelect && (
        <div
          data-checkbox
          onClick={handleCheckboxClick}
          className={`absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full border transition-all cursor-pointer ${
            isSelected
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-muted-foreground/30 bg-background group-hover:border-primary/50'
          }`}
        >
          {isSelected && <Check className="h-3 w-3" />}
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
          isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-50'
        }`} />
      )}
    </Card>
  )
}