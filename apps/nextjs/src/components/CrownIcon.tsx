interface CrownIconProps {
  size?: number;
  color?: string;
  className?: string;
}

export function CrownIcon({
  size = 16,
  color = "#C4972A",
  className,
}: CrownIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      aria-hidden="true"
      className={className}
    >
      <path d="M2 19h20v2H2v-2zM2 6l5 5 5-8 5 8 5-5v11H2V6z" />
    </svg>
  );
}
