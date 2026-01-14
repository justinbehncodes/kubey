/**
 * Extract the image tag from a full container image URL
 * @param image Full image URL (e.g., "registry.app.com/frontend:v1.2.3")
 * @returns Object with registry, name, and tag
 */
export function parseContainerImage(image: string) {
  // Handle images like:
  // "nginx:latest"
  // "registry.app.com/frontend:v1.2.3"
  // "gcr.io/project/image:sha256-abc123"

  const parts = image.split('/')
  const lastPart = parts[parts.length - 1]
  const [imageName, tag = 'latest'] = lastPart.split(':')

  const registry = parts.length > 1 ? parts.slice(0, -1).join('/') : ''

  return {
    registry,
    name: imageName,
    tag,
    fullName: `${imageName}:${tag}`
  }
}

/**
 * Extract just the version tag from a container image
 * @param image Full image URL
 * @returns Just the tag portion (e.g., "v1.2.3" or "latest")
 */
export function getImageTag(image: string): string {
  return parseContainerImage(image).tag
}

/**
 * Get a short display name for the image (without registry)
 * @param image Full image URL
 * @returns Image name with tag (e.g., "frontend:v1.2.3")
 */
export function getShortImageName(image: string): string {
  return parseContainerImage(image).fullName
}

/**
 * Check if two images are the same (ignoring registry differences)
 * @param image1 First image URL
 * @param image2 Second image URL
 * @returns true if name and tag match
 */
export function areImagesSame(image1: string, image2: string): boolean {
  const parsed1 = parseContainerImage(image1)
  const parsed2 = parseContainerImage(image2)

  return parsed1.name === parsed2.name && parsed1.tag === parsed2.tag
}
