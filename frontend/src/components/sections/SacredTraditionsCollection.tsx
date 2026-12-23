import React from 'react';
import showcaseVideo from '../../assets/1798020841766945.mp4';

export default function SacredTraditionsCollection() {
  return (
    <section className="relative w-full aspect-[2/1] overflow-hidden bg-[#ECE8E1]">
      <video
        src={showcaseVideo}
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        className="w-full h-full object-cover object-center"
      />
    </section>
  );
}
