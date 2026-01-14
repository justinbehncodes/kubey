interface CloudProviderIconProps {
  provider?: 'aks' | 'eks' | 'gke' | 'k8s'
  className?: string
}

export default function CloudProviderIcon({ provider = 'k8s', className = 'h-6 w-6' }: CloudProviderIconProps) {
  // Use image files from public/images/providers/
  // Replace the SVG files with official logos:
  // - aks.svg: Azure Kubernetes Service logo
  // - eks.svg: Amazon EKS logo
  // - gke.svg: Google Kubernetes Engine logo
  // - k8s.svg: Kubernetes logo

  const src = `/images/providers/${provider}.svg`
  const altText = {
    aks: 'Azure Kubernetes Service',
    eks: 'Amazon EKS',
    gke: 'Google Kubernetes Engine',
    k8s: 'Kubernetes',
  }

  return (
    <img
      src={src}
      alt={altText[provider]}
      className={className}
    />
  )
}
