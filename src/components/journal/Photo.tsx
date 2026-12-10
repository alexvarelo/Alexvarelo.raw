import type { JournalPhoto } from "@/lib/journal";

export const photoSrc = (photo: JournalPhoto, width: number) =>
  `${photo.raw}${photo.raw.includes("?") ? "&" : "?"}w=${width}&q=75&auto=format&fit=max`;

const WIDTHS = [160, 480, 900, 1400, 2000];

export function Photo({
  photo,
  sizes,
  alt = photo.caption,
  priority,
}: {
  photo: JournalPhoto;
  sizes: string;
  alt?: string;
  priority?: boolean;
}) {
  return (
    <img
      sizes={sizes}
      srcSet={WIDTHS.map((w) => `${photoSrc(photo, w)} ${w}w`).join(", ")}
      src={photoSrc(photo, 900)}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      style={{ backgroundColor: photo.color }}
    />
  );
}
