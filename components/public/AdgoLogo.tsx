'use client';

import React from 'react';
import Image from 'next/image';
import adgoLogoLight from '@/public/images/adgo-logo.png';
import adgoLogoWhite from '@/public/images/adgo-logo-white.png';

interface AdgoLogoProps {
  variant?: 'light' | 'dark';
  className?: string;
}

/**
 * Official ADGO (Pvt.) Ltd. brand mark:
 * - `light`: Warm bronze-gold & charcoal wordmark for light header backgrounds.
 * - `dark`: Pure white wordmark for dark footer backgrounds.
 */
export function AdgoLogo({variant = 'light', className = 'h-10 w-auto'}: AdgoLogoProps) {
  const src = variant === 'dark' ? adgoLogoWhite : adgoLogoLight;

  return (
    <Image
      src={src}
      alt="ADGO (Pvt.) Ltd."
      width={1325}
      height={664}
      priority
      referrerPolicy="no-referrer"
      className={className}
    />
  );
}
