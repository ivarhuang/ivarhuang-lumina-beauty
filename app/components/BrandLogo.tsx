type BrandLogoProps = {
  variant?: "black" | "white";
  className?: string;
  priority?: boolean;
};

export default function BrandLogo({
  variant = "black",
  className = "",
  priority = false,
}: BrandLogoProps) {
  return (
    <span
      className={`brandLogoFrame brandLogoFrame--${variant} ${className}`.trim()}
    >
      <img
        className="brandLogo"
        src="/terrain-logo.png"
        width="1260"
        height="92"
        alt="TERRAIN"
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
      />
    </span>
  );
}
