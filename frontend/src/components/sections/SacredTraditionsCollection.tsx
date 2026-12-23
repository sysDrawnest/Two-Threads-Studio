import React from 'react';
import sacredTraditionsImg from '../../assets/Temple_relief_with_floral_mandalas_202607141319.webp';

export default function SacredTraditionsCollection() {
  return (
    <section className="relative min-h-[320px] sm:min-h-[420px] md:h-[540px] flex items-center justify-center overflow-hidden bg-[#ECE8E1]">
      {/* Full-bleed media (ready to swap <img> for <video> when provided) */}
      <img
        src={sacredTraditionsImg}
        alt="TwoThreads Studio showcase"
        className="absolute inset-0 w-full h-full object-cover object-center"
        loading="lazy"
      />
    </section>
  );
}
