/** The owner's own profile picture with a story-style gradient ring. Renders nothing without a photo. */
export function Avatar({ src, className = '', alt = 'Profilbild' }: { src?: string; className?: string; alt?: string }) {
  if (!src) return null
  // insets in % are relative to this element (absolute positioning), so the ring scales with any size
  return (
    <span className={`relative inline-block shrink-0 rounded-full bg-[conic-gradient(from_200deg,#ffc93d,#ff7a1a,#ff2e7e,#d40fc2,#7a3cff,#ffc93d)] ${className}`}>
      <span className="absolute inset-[5%] rounded-full bg-ink" />
      <img src={src} alt={alt} className="absolute inset-[10%] h-[80%] w-[80%] rounded-full object-cover" draggable={false} />
    </span>
  )
}
