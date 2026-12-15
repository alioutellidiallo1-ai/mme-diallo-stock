type LogoProps = {
  size?: number;
  className?: string;
};

export function HangerIcon({ size = 32, className = "" }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      className={className}
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Crochet du cintre */}
      <path d="M 50 30 C 50 18 62 18 62 30" />
      {/* Corps du cintre (triangle) */}
      <path d="M 50 30 L 85 62 L 15 62 Z" />
    </svg>
  );
}

export function LogoFull({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <HangerIcon size={36} />
      <div className="leading-tight">
        <p className="font-bold text-lg">Mme Diallo</p>
        <p className="text-[10px] opacity-70 tracking-widest uppercase">Boutique</p>
      </div>
    </div>
  );
}