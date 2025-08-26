import Image from 'next/image';

interface LogoProps {
  width?: number;
  height?: number;
  className?: string;
}

export function Logo({ width = 120, height = 40, className = '' }: LogoProps) {
  return (
    <Image
      src="/logo-red.png"
      alt="DNex Logo"
      width={width}
      height={height}
      priority
      className={className}
    />
  );
} 