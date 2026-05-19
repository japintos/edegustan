/** Normaliza rutas relativas (/uploads/...) o URLs absolutas (Cloudinary). */
export function resolveAssetUrl(imagenUrl: string | null | undefined): string | null {
  if (!imagenUrl) return null;
  if (imagenUrl.startsWith("http://") || imagenUrl.startsWith("https://")) return imagenUrl;
  return imagenUrl.startsWith("/") ? imagenUrl : `/${imagenUrl}`;
}

/** Imagen de combo para la web: Cloudinary directo; /uploads del POS con fallback al primer producto. */
export function comboDisplayImageUrl(combo: {
  imagenUrl?: string | null;
  comboProducts?: Array<{ product?: { imagenUrl?: string | null } | null }>;
}): string | null {
  const raw = combo.imagenUrl;
  if (raw && (raw.startsWith("https://") || raw.startsWith("http://"))) {
    return raw;
  }

  if (raw?.startsWith("/uploads/")) {
    const componentImg = combo.comboProducts?.map((cp) => cp.product?.imagenUrl).find(Boolean);
    if (componentImg) return resolveAssetUrl(componentImg);
  }

  return resolveAssetUrl(raw);
}
