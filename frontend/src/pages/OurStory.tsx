import React from 'react';
import PageContainer from '../components/layout/PageContainer';
import { Link } from 'react-router-dom';
import { ScrollReveal, StaggerContainer } from '../components/ui/ScrollReveal';

// Assets (already in frontend/src/assets)
import aboutImg1 from '../assets/stitch/close_up_of_high_quality_unbleached_linen_fabric_texture_natural_beige_tones.webp';
import aboutImg2 from '../assets/stitch/hand_drawn_embroidery_patterns_and_sketches_on_paper_charcoal_pencil_artistic.webp';
import aboutImg3 from '../assets/stitch/close_up_of_hands_carefully_packing_an_embroidery_kit_with_recycled_paper_and.webp';
import aboutHeroBanner from '../assets/about page banner .jpeg';

const CRAFT_DEPARTMENTS = [
  {
    name: 'Men',
    desc: 'Hand-embroidered shirts, kurtas, trousers, and handkerchiefs tailored from breathable natural fabrics.',
    link: '/shop?department=MEN',
  },
  {
    name: 'Women',
    desc: 'Handmade crochet clothing and accessories—tops, dresses, skirts, cover-ups, cardigans, and bags.',
    link: '/collection/womenswear',
  },
  {
    name: 'Kids',
    desc: 'Soft handmade baby clothing sets, everyday wear, and heirloom crochet toys crafted with gentle yarns.',
    link: '/shop?department=KIDS',
  },
  {
    name: 'Home & Living',
    desc: 'Textile décor, macramé and crochet wall hangings, and lasting handmade flower bouquets.',
    link: '/shop?department=HOME_LIVING',
  },
  {
    name: 'Craft & DIY',
    desc: 'Thoughtfully curated embroidery kits so you can experience the calm of making by hand.',
    link: '/shop?department=CRAFT_DIY',
  },
  {
    name: 'Art',
    desc: 'Lippan art, embroidered textile pieces, framed wall art, and limited-edition artisan objects.',
    link: '/shop?department=ART',
  },
];

const VALUES = [
  {
    title: 'Made Slowly, By Hand',
    text: 'Every stitch, knot, and brushstroke takes time. We never rush a piece through a factory line—each creation is finished individually with patience and care.',
  },
  {
    title: 'Natural & Considered Materials',
    text: 'From breathable organic cotton and unbleached linen to soft crochet yarns and natural wood, we choose materials that feel good to wear, hold, and live with.',
  },
  {
    title: 'Personal & Customisable',
    text: 'Many of our garments and art pieces can be tailored to your fit, lining preference, initials, or special request—because handmade should feel truly yours.',
  },
];

const OurStory: React.FC = () => {
  return (
    <PageContainer>
      {/* Mission Statement Hero with Background Banner */}
      <section className="relative w-full py-20 md:py-32 px-6 md:px-16 text-center overflow-hidden bg-[#1C1C1B] flex items-center justify-center min-h-[420px] md:min-h-[540px]">
        {/* Background Image */}
        <img
          src={aboutHeroBanner}
          alt="Our Story Header - Two Threads Studio"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-75"
        />
        {/* Dark Overlay for Text Contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#1C1C1B]/85 via-[#1C1C1B]/45 to-[#1C1C1B]/25" />

        <div className="relative z-10 max-w-4xl mx-auto">
          <ScrollReveal direction="up" delay={0.1}>
            <p className="font-sans text-[11px] tracking-[0.35em] uppercase text-[#f0d5c8] mb-6 md:mb-8 font-bold drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)]">
              Our Story
            </p>
          </ScrollReveal>
          <ScrollReveal direction="up" delay={0.2}>
            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-7xl font-light leading-tight mb-8 md:mb-10 text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.5)]">
              We believe in the beauty of the handmade, and the peace found in the process.
            </h1>
          </ScrollReveal>
          <ScrollReveal direction="up" delay={0.3}>
            <p className="font-sans text-sm md:text-base text-white/90 leading-relaxed md:leading-loose max-w-2xl mx-auto font-normal drop-shadow-[0_1px_8px_rgba(0,0,0,0.55)]">
              TwoThreads Studio brings together two threads—thoughtful design and patient handcraft. From hand-embroidered menswear and crochet womenswear to home décor, art, and DIY kits, every piece is created individually with intention and care.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* Craftsmanship Process */}
      <section className="py-24 px-6 md:px-16 bg-background">
        <div className="max-w-7xl mx-auto">
          <ScrollReveal direction="up" className="text-center mb-16">
            <p className="font-sans text-xs tracking-[0.3em] uppercase text-[#8b6f5c] mb-3">
              How We Make
            </p>
            <h2 className="font-serif text-3xl md:text-4xl font-light text-primary-container mb-4">
              The Craftsmanship Process
            </h2>
            <p className="font-sans text-sm text-[#5a4a3f] max-w-xl mx-auto">
              How every TwoThreads Studio piece comes to life—from raw material to your doorstep.
            </p>
          </ScrollReveal>

          <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-12">
            {[
              {
                num: '01',
                title: 'Sourcing',
                img: aboutImg1,
                text: 'We begin with honest, tactile materials—breathable organic cotton, unbleached linen, soft crochet yarns, and natural accents selected for comfort, drape, and lasting quality.',
              },
              {
                num: '02',
                title: 'Design & Craft',
                img: aboutImg2,
                text: 'Every motif, garment, and artwork is sketched and handcrafted in small batches. Whether it is delicate hand embroidery, intricate crochet, or textured Lippan art, each piece carries the warmth of the maker’s hands.',
              },
              {
                num: '03',
                title: 'Finishing & Care',
                img: aboutImg3,
                text: 'Before leaving our studio, every item is inspected, steam-finished, and wrapped carefully in recycled paper packaging—ready to wear, display, gift, or stitch at home.',
              },
            ].map((step, i) => (
              <ScrollReveal key={i} direction="up" className="flex flex-col group cursor-default">
                <div className="relative aspect-[1/1] md:aspect-[4/5] overflow-hidden bg-surface-container mb-6">
                  <img
                    src={step.img}
                    alt={step.title}
                    className="w-full h-full object-cover grayscale opacity-85 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-700 group-hover:scale-105"
                  />
                  <div className="hidden md:block absolute top-4 left-4 bg-white/90 px-3 py-1 font-serif text-xl text-primary-container z-10 shadow-sm">
                    {step.num}
                  </div>
                </div>
                <div className="flex md:hidden items-baseline gap-4">
                  <span className="font-sans text-xs tracking-[0.2em] font-medium text-[#7f756f]">{step.num}</span>
                  <div>
                    <h3 className="font-serif text-[28px] text-primary-container mb-3 leading-[1.3]">{step.title}</h3>
                    <p className="font-sans text-base text-[#4e4540] leading-[1.6]">{step.text}</p>
                  </div>
                </div>
                <div className="hidden md:block">
                  <h3 className="font-serif text-2xl text-primary-container mb-3">{step.title}</h3>
                  <p className="font-sans text-sm text-[#5a4a3f] leading-relaxed">{step.text}</p>
                </div>
              </ScrollReveal>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* The Two Threads Behind the Studio */}
      <section className="bg-inverse-on-surface py-24 px-6 md:px-16 border-t border-b border-outline-variant/30">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-16">
          <ScrollReveal direction="left" className="w-full lg:w-5/12 order-2 lg:order-1">
            <p className="font-sans text-xs tracking-[0.3em] uppercase text-[#8b6f5c] mb-6">
              Behind the Studio
            </p>
            <h2 className="font-serif text-4xl md:text-5xl font-light text-primary-container mb-8 leading-tight">
              A return to the slow craft.
            </h2>
            <p className="font-sans text-base text-[#5a4a3f] leading-loose mb-6">
              TwoThreads Studio was born out of a quiet desire to slow down and build something meaningful together. One thread weaves the technology, platform, and brand experience; the other brings every garment, bouquet, artwork, and kit to life by hand.
            </p>
            <p className="font-sans text-base text-[#5a4a3f] leading-loose mb-10">
              &ldquo;Our goal isn&rsquo;t to become a factory or a mass-market store,&rdquo; we often say. &ldquo;It&rsquo;s to create timeless, handmade pieces that people genuinely cherish—while keeping the personal connection that started TwoThreads Studio from day one.&rdquo;
            </p>
            <div className="pt-6 border-t border-outline-variant">
              <p className="font-serif text-2xl text-primary-container">TwoThreads Studio</p>
              <p className="font-sans text-xs uppercase tracking-[0.2em] text-[#8b6f5c] mt-1">
                Independent Handmade Studio • India
              </p>
            </div>
          </ScrollReveal>
          <ScrollReveal direction="right" className="w-full lg:w-7/12 order-1 lg:order-2 relative">
            <div className="aspect-[3/4] md:aspect-[4/5] overflow-hidden bg-surface-container">
              <img
                src={aboutImg2}
                alt="Hand-drawn designs and studio workspace at TwoThreads Studio"
                className="w-full h-full object-cover grayscale opacity-90 hover:grayscale-0 hover:opacity-100 transition-all duration-1000"
              />
            </div>
            <div className="absolute -bottom-8 -left-8 w-64 h-64 border border-primary-container/20 hidden md:block pointer-events-none" />
          </ScrollReveal>
        </div>
      </section>

      {/* What We Create */}
      <section className="py-24 px-6 md:px-16 bg-background">
        <div className="max-w-7xl mx-auto">
          <ScrollReveal direction="up" className="text-center mb-16">
            <p className="font-sans text-xs tracking-[0.3em] uppercase text-[#8b6f5c] mb-3">
              Our Craft World
            </p>
            <h2 className="font-serif text-3xl md:text-5xl font-light text-primary-container mb-4">
              What We Create
            </h2>
            <p className="font-sans text-sm text-[#5a4a3f] leading-loose max-w-2xl mx-auto">
              Six departments united by one philosophy: every piece should be thoughtfully made, tactile, and built to last.
            </p>
          </ScrollReveal>

          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {CRAFT_DEPARTMENTS.map((dept) => (
              <ScrollReveal key={dept.name} direction="up">
                <Link
                  to={dept.link}
                  className="group block h-full p-8 bg-white border border-outline-variant/40 hover:border-[#8b6f5c] transition-colors duration-300"
                >
                  <h3 className="font-serif text-2xl text-primary-container mb-3 group-hover:text-[#8b6f5c] transition-colors">
                    {dept.name}
                  </h3>
                  <p className="font-sans text-sm text-[#5a4a3f] leading-relaxed mb-5">
                    {dept.desc}
                  </p>
                  <span className="font-sans text-[11px] tracking-[0.2em] uppercase text-[#8b6f5c] group-hover:underline">
                    Explore {dept.name} →
                  </span>
                </Link>
              </ScrollReveal>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* Our Values */}
      <section className="py-24 px-6 md:px-16 bg-[#ede6de]">
        <div className="max-w-6xl mx-auto">
          <ScrollReveal direction="up" className="text-center mb-16">
            <p className="font-sans text-xs tracking-[0.3em] uppercase text-[#8b6f5c] mb-3">
              What Guides Us
            </p>
            <h2 className="font-serif text-3xl md:text-4xl font-light text-primary-container">
              Our Values
            </h2>
          </ScrollReveal>
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {VALUES.map((item) => (
              <ScrollReveal key={item.title} direction="up">
                <div className="bg-white p-8 md:p-10 shadow-sm border border-outline-variant/30 h-full text-center">
                  <h3 className="font-serif text-2xl text-primary-container mb-4">{item.title}</h3>
                  <p className="font-sans text-sm text-[#5a4a3f] leading-relaxed">{item.text}</p>
                </div>
              </ScrollReveal>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* Parent Company Section */}
      <section className="py-20 px-6 md:px-16 bg-inverse-on-surface border-t border-outline-variant/20">
        <div className="max-w-3xl mx-auto text-center">
          <ScrollReveal direction="up">
            <span className="font-sans text-[10px] tracking-[0.3em] uppercase text-on-surface-variant/60 block mb-4">
              Corporate Parent
            </span>
            <h2 className="font-serif text-2xl font-light text-primary-container mb-6">
              About SYS Pvt. Ltd.
            </h2>
            <p className="font-sans text-xs text-[#5a4a3f]/80 leading-relaxed max-w-2xl mx-auto mb-8">
              Two Threads Studio operates as a proud member of the SYS Pvt. Ltd. family. SYS Pvt. Ltd. builds digital-first consumer brands focused on craftsmanship, technology, design, and meaningful products—giving our studio strong operational foundations while preserving full creative independence and traditional craft heritage.
            </p>
            <div className="w-12 h-px bg-outline-variant/40 mx-auto" />
          </ScrollReveal>
        </div>
      </section>

      {/* Outro CTA */}
      <section className="py-24 px-6 md:px-16 text-center bg-background border-t border-outline-variant/20">
        <ScrollReveal direction="up">
          <h2 className="font-serif text-3xl md:text-4xl font-light text-primary-container mb-6">
            Ready to discover something handmade?
          </h2>
          <Link
            to="/shop"
            className="inline-block bg-primary-container text-inverse-on-surface px-9 py-4 font-sans text-sm tracking-[0.15em] uppercase cursor-pointer hover:bg-[#5a3d2b] transition-colors no-underline mt-4 outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary-container"
          >
            Explore the Collection
          </Link>
        </ScrollReveal>
      </section>
    </PageContainer>
  );
};

export default OurStory;
