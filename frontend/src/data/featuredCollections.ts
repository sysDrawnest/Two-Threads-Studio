import botanicalImg from '../assets/botanical e…_202607141252.webp';
import shadowThreadImg from '../assets/Shadow_Thread Banner cover .png';
import minimalImg from '../assets/portrait_of_a_modern_minimal_collection_for_a_luxury.webp';
import handbagsImg from '../assets/Woman_holding_wool_handbag_2K_202607141448.webp';
import weddingImg from '../assets/portrait_of_wedding_keepsakes_for_a_luxury_em.webp';
import seasonalImg from '../assets/portrait_of_seasonal_editions_for_a_luxury_em.webp';

export interface FeaturedCollection {
  id: string;
  slug: string;
  title: string;
  description: string;
  productsSummary: string;
  image: string;
  badge?: "NEW" | "LIMITED" | "BESTSELLER" | "EDITOR'S PICK";
  featured?: boolean;
  href?: string;
}

export const featuredCollections: FeaturedCollection[] = [
  {
    id: "fc_crochet_bouquets",
    slug: "crochet-bouquets",
    title: "Crochet Bouquets & Flowers",
    description: "Hand-crocheted everlasting blooms, bouquets, and floral accents crafted to brighten spaces and gift with love.",
    productsSummary: "Crochet flower bouquets, Single stems, Yarn floral arrangements",
    image: botanicalImg,
    badge: "BESTSELLER",
    featured: true,
    href: "/shop?department=HOME_LIVING",
  },
  {
    id: "fc_shadow_and_thread",
    slug: "shadow-and-thread",
    title: "Shadow & Thread",
    description: "Brooding florals, gothic silhouettes, and textured dark weaves blending heritage handcraft with moody elegance.",
    productsSummary: "Dark botanicals, gothic silhouettes, textured dark weaves",
    image: shadowThreadImg,
    badge: "NEW"
  },
  {
    id: "fc_minimal",
    slug: "modern-minimal",
    title: "Modern Minimal",
    description: "Simple geometric forms, neutral palettes and timeless aesthetics.",
    productsSummary: "Minimal hoops, Contemporary wall art, Clean interior accents",
    image: minimalImg
  },
  {
    id: "fc_handbags",
    slug: "handbags",
    title: "Handcrafted Women's Handbags",
    description: "Luxury hand-embroidered handbags, tote bags, and clutches showcasing traditional Indian stitches.",
    productsSummary: "Embroidered totes, Silk clutches, Artisan sling bags",
    image: handbagsImg,
    badge: "EDITOR'S PICK"
  },
  {
    id: "fc_wedding",
    slug: "wedding-keepsakes",
    title: "Wedding Keepsakes",
    description: "Luxury handcrafted gifts celebrating weddings and anniversaries.",
    productsSummary: "Ring hoops, Wedding portraits, Personalized keepsakes",
    image: weddingImg,
    badge: "LIMITED",
    featured: true
  },
  {
    id: "fc_seasonal",
    slug: "seasonal-editions",
    title: "Seasonal Editions",
    description: "Limited seasonal releases available only during specific collections.",
    productsSummary: "Christmas, Autumn, Spring, Festival editions",
    image: seasonalImg,
    badge: "NEW"
  }
];
