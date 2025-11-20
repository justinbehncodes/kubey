import { useNavigate } from 'react-router-dom'
import { ComparisonAction } from '@/components/ui'

interface ComparisonBannerProps {
  selectedItems: string[]
}

export default function ComparisonBanner({ selectedItems }: ComparisonBannerProps) {
  const navigate = useNavigate()

  if (selectedItems.length <= 1) {
    return null
  }

  const handleCompare = () => {
    // Navigate to compare page with selected clusters as URL params
    const params = new URLSearchParams()
    selectedItems.forEach(id => params.append('cluster', id))
    navigate(`/compare?${params.toString()}`)
  }

  return (
    <div className="rounded-lg border bg-muted/50 p-4 flex justify-between items-start">
      <div>
        <h3 className="font-semibold text-foreground mb-2">
          Ready to Compare
        </h3>
        <p className="text-sm text-muted-foreground">
          You have selected {selectedItems.length} cluster{selectedItems.length > 1 ? 's' : ''}. Click Compare to view deployment differences.
        </p>
      </div>
      <ComparisonAction onClick={handleCompare} />
    </div>
  )
}
