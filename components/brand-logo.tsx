import Image from "next/image";

type BrandLogoProps = { className?: string };

export function BrandLogo({ className }: BrandLogoProps) {
  return (
    <Image
      alt="Ruang Saldo"
      className={className}
      height={273}
      priority
      src="/ruang-saldo-logo.png"
      width={600}
    />
  );
}
