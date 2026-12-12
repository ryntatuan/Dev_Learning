/**
 * Resolves any course asset path (course.json, lessons, images, datasets)
 * relative to Vite's configured BASE_URL and `public/courses/`.
 */
export function courseAssetUrl(courseId, relativePath = '') {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
  const cleanRel = String(relativePath).replace(/^(\.?\/)+/, '');
  return `${base}courses/${encodeURIComponent(courseId)}/${cleanRel}`;
}

export function registryUrl() {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
  return `${base}courses/registry.json`;
}
