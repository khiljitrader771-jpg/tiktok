import React, { useState } from 'react';
import {
  Car,
  Coins,
  Disc,
  Flower2,
  Glasses,
  Mic,
  Sparkles,
  Trophy,
} from 'lucide-react';

export function TikTokCoinMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="10" fill="#F59E0B" />
      <circle cx="12" cy="12" r="7.5" stroke="#FEF3C7" strokeWidth="1.25" />
      <path
        d="M13.2 7.4V13.8C13.2 15.015 12.215 16 11 16C9.785 16 8.8 15.015 8.8 13.8C8.8 12.585 9.785 11.6 11 11.6C11.28 11.6 11.55 11.652 11.8 11.748V9.48C11.54 9.427 11.273 9.4 11 9.4C8.57 9.4 6.6 11.37 6.6 13.8C6.6 16.23 8.57 18.2 11 18.2C13.43 18.2 15.4 16.23 15.4 13.8V10.45C16.18 11.02 17.13 11.36 18.15 11.38V9.2C16.75 9.15 15.55 8.27 15.1 7.05H13.2V7.4Z"
        fill="#78350F"
      />
    </svg>
  );
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackLabel,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F3F4F6] to-[#E5E7EB] text-[#4B5563] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Coins className="w-7 h-7 text-[#D97706] mb-1.5" />
        {fallbackLabel && (
          <span className="text-xs font-medium text-[#374151] px-3 text-center">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function GiftVisual({
  giftId,
  giftName,
  imageUrl,
  size = 'md',
}: {
  giftId: string;
  giftName: string;
  imageUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const containerSize =
    size === 'sm' ? 'w-10 h-10 rounded-lg' : size === 'lg' ? 'w-16 h-16 rounded-xl' : 'w-14 h-14 rounded-xl';

  if (imageUrl) {
    return (
      <ResilientImage
        src={imageUrl}
        alt={giftName}
        fallbackLabel={giftName}
        className={`${containerSize} object-cover shrink-0 border border-[#E5E7EB]`}
      />
    );
  }

  const iconProps = {
    className: size === 'sm' ? 'w-5 h-5' : 'w-6 h-6',
  };

  let iconNode: React.ReactNode = <Sparkles {...iconProps} className={`${iconProps.className} text-[#111827]`} />;
  let surfaceClass = 'bg-[#F3F4F6] text-[#111827]';

  switch (giftId) {
    case 'gift_rose':
      iconNode = <Flower2 {...iconProps} className={`${iconProps.className} text-[#E11D48]`} />;
      surfaceClass = 'bg-[#FFF1F2] border border-[#FECDD3]';
      break;
    case 'gift_perfume':
      iconNode = <Sparkles {...iconProps} className={`${iconProps.className} text-[#7C3AED]`} />;
      surfaceClass = 'bg-[#F5F3FF] border border-[#DDD6FE]';
      break;
    case 'gift_doughnut':
      iconNode = <Disc {...iconProps} className={`${iconProps.className} text-[#D97706]`} />;
      surfaceClass = 'bg-[#FFFBEB] border border-[#FDE68A]';
      break;
    case 'gift_sunglasses':
      iconNode = <Glasses {...iconProps} className={`${iconProps.className} text-[#111827]`} />;
      surfaceClass = 'bg-[#F3F4F6] border border-[#E5E7EB]';
      break;
    case 'gift_mic':
      iconNode = <Mic {...iconProps} className={`${iconProps.className} text-[#0284C7]`} />;
      surfaceClass = 'bg-[#F0F9FF] border border-[#BAE6FD]';
      break;
    case 'gift_coupe':
      iconNode = <Car {...iconProps} className={`${iconProps.className} text-[#B45309]`} />;
      surfaceClass = 'bg-[#FEF3C7] border border-[#FCD34D]';
      break;
    default:
      iconNode = <Trophy {...iconProps} className={`${iconProps.className} text-[#111827]`} />;
      break;
  }

  return (
    <div className={`${containerSize} ${surfaceClass} flex items-center justify-center shrink-0`}>
      {iconNode}
    </div>
  );
}
