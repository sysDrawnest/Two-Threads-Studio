import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import { ScrollReveal } from '../components/ui/ScrollReveal';
import { useAuth } from '../context/AuthContext';
import {
  customCommissionService,
  COMMISSION_STATUS_META,
  CustomCommission,
  CustomCommissionCategory,
  CustomFulfilmentMethod,
  CustomServiceType,
  DIY_HOOP_SIZES,
  DIY_SKILL_LEVELS,
  EMBROIDERY_PLACEMENTS,
  EMBROIDERY_STYLES,
  GARMENT_SIZES,
  GARMENT_TYPES,
  SERVICE_TYPES,
  TEXTILE_ITEM_TYPES,
  getFulfilmentLabel,
  getServiceTypeLabel,
} from '../services/customCommissionService';
import { getFriendlyErrorMessage } from '../utils/getFriendlyErrorMessage';
import { buildWhatsAppUrl } from '../config/whatsapp';
import {
  Upload,
  X,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Image as ImageIcon,
  Eye,
  AlertCircle,
  MapPin,
  PackageCheck,
  Scissors,
  ChevronDown,
} from 'lucide-react';

import imgHeroEditorial from '../assets/Handcrafted_embroidery_in_artisa…_2K_202607291522.webp';
import imgGarmentShowcase from '../assets/Man_wearing_linen_shirt_in_202608100224.jpeg';
import imgKnitwearExample from '../assets/Woman_wearing_crochet_jacket_2K_202608051414-Recovered.webp';
import imgGiftShowcase from '../assets/Woman_holding_wool_handbag_2K_202607141448.webp';
import imgWeddingKeepsake from '../assets/portrait_of_wedding_keepsakes_for_a_luxury_em.webp';
import imgWildflowerDetail from '../assets/stitch/a_detail_shot_of_embroidered_wildflowers_on_unbleached_linen_soft_pastels_and.webp';
import imgDiyKitShowcase from '../assets/stitch/close_up_of_hands_carefully_packing_an_embroidery_kit_with_recycled_paper_and.webp';

const MAX_IMAGES = 5;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

interface SelectedImage {
  id: string;
  file: File;
  previewUrl: string;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  garmentType?: string;
  garmentSize?: string;
  garmentColor?: string;
  embroideryStyle?: string;
  embroideryPlacement?: string;
  embroideryDimensions?: string;
  threadColors?: string;
  textileItemType?: string;
  colorPalette?: string;
  diyPreferredDesign?: string;
  diyHoopSize?: string;
  diyColorPalette?: string;
  description?: string;
  quantity?: string;
  desiredCompletionDate?: string;
  preferredVisitDate?: string;
  images?: string;
}

const CUSTOM_FAQS = [
  {
    q: 'Do I need to send my own shirt or garment by courier?',
    a: 'No. Two Threads Studio normally supplies the garment or textile piece and performs the embroidery in-house. For online requests, you choose your garment type, size, and colour, and we check availability and source it for you before confirming a quote.',
  },
  {
    q: 'Can I visit the studio to choose fabrics and discuss my design in person?',
    a: 'Yes. If you are local, select "I can visit the studio" on the form and share your preferred date and time. You can explore available garments, thread shades, and placement in person before we finalise your quotation.',
  },
  {
    q: 'Is my submission an immediate order or binding charge?',
    a: 'No. Submitting the form sends a request for our studio to review garment availability and embroidery feasibility. We will send you a personalised quotation and timeline before you decide to proceed.',
  },
  {
    q: 'What comes in a DIY Embroidery Kit enquiry?',
    a: 'Each DIY kit can be curated with an embroidery hoop, suitable fabric, colour-matched embroidery threads, your printed pattern, needle, and beginner-friendly stitching notes. Because kits are tailored to your design enquiry, we review your preferences and quote first.',
  },
];

export default function CustomOrders() {
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formSectionRef = useRef<HTMLElement>(null);

  // Service & Fulfilment state
  const [serviceType, setServiceType] = useState<CustomServiceType>('PERSONALISED_GARMENT');
  const [fulfilmentMethod, setFulfilmentMethod] =
    useState<CustomFulfilmentMethod>('STUDIO_SOURCED_ONLINE');
  const [legacyCategory, setLegacyCategory] =
    useState<CustomCommissionCategory>('EMBROIDERY_ARTWORK');

  // Common fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [budgetRange, setBudgetRange] = useState('');
  const [desiredCompletionDate, setDesiredCompletionDate] = useState('');

  // Garment-specific fields
  const [garmentType, setGarmentType] = useState('Shirt');
  const [customGarmentType, setCustomGarmentType] = useState('');
  const [garmentSize, setGarmentSize] = useState('M');
  const [garmentColor, setGarmentColor] = useState('');
  const [fitPreference, setFitPreference] = useState('');
  const [fabricPreference, setFabricPreference] = useState('');
  const [embroideryStyle, setEmbroideryStyle] = useState('Minimal Floral Embroidery');
  const [embroideryPlacement, setEmbroideryPlacement] = useState('Left chest');
  const [customPlacement, setCustomPlacement] = useState('');
  const [embroideryDimensions, setEmbroideryDimensions] = useState('');
  const [threadColors, setThreadColors] = useState('');

  // Textile gift & personalisation fields
  const [textileItemType, setTextileItemType] = useState('Handkerchief');
  const [customTextileItemType, setCustomTextileItemType] = useState('');
  const [personalisationText, setPersonalisationText] = useState('');
  const [colorPalette, setColorPalette] = useState('');
  const [giftOccasion, setGiftOccasion] = useState('');
  const [dimensions, setDimensions] = useState('');

  // DIY Kit-specific fields
  const [diyPreferredDesign, setDiyPreferredDesign] = useState('');
  const [diyHoopSize, setDiyHoopSize] = useState('8-inch hoop');
  const [diyColorPalette, setDiyColorPalette] = useState('');
  const [diySkillLevel, setDiySkillLevel] = useState('Complete Beginner');
  const [diyAdditionalRequirements, setDiyAdditionalRequirements] = useState('');

  // Studio visit preferences
  const [preferredVisitDate, setPreferredVisitDate] = useState('');
  const [preferredVisitTime, setPreferredVisitTime] = useState('');
  const [visitNotes, setVisitNotes] = useState('');

  // Uploads, validation & submission state
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Confirmation & past requests state
  const [submittedResult, setSubmittedResult] = useState<{
    commission: CustomCommission;
    emailSent: boolean;
  } | null>(null);
  const [myCommissions, setMyCommissions] = useState<CustomCommission[]>([]);
  const [loadingMyCommissions, setLoadingMyCommissions] = useState(false);
  const [selectedPastCommission, setSelectedPastCommission] = useState<CustomCommission | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Sync URL ?category= / ?service= query params
  useEffect(() => {
    const catParam = (searchParams.get('category') || '').trim().toLowerCase();
    const serviceParam = (searchParams.get('service') || '').trim().toLowerCase();

    if (serviceParam === 'diy' || serviceParam === 'diy_kit' || catParam === 'diy') {
      setServiceType('DIY_KIT');
      setFulfilmentMethod('DIY_KIT');
      setLegacyCategory('PERSONALISED_HOOP');
    } else if (catParam === 'corporate' || catParam === 'corporate_bulk') {
      setServiceType('TEXTILE_GIFT_ACCESSORY');
      setFulfilmentMethod('STUDIO_SOURCED_ONLINE');
      setLegacyCategory('CORPORATE_BULK');
      setTextileItemType('Corporate / Bulk Keepsake');
      setGiftOccasion('Corporate Gifting');
    } else if (catParam === 'wedding' || catParam === 'wedding_gift') {
      setServiceType('TEXTILE_GIFT_ACCESSORY');
      setFulfilmentMethod('STUDIO_SOURCED_ONLINE');
      setLegacyCategory('WEDDING_GIFT');
      setTextileItemType('Wedding Gift');
      setGiftOccasion('Wedding');
    } else if (serviceParam === 'gift' || serviceParam === 'textile') {
      setServiceType('TEXTILE_GIFT_ACCESSORY');
      setFulfilmentMethod('STUDIO_SOURCED_ONLINE');
      setLegacyCategory('TEXTILE_DECOR');
    } else if (serviceParam === 'garment') {
      setServiceType('PERSONALISED_GARMENT');
      setFulfilmentMethod('STUDIO_SOURCED_ONLINE');
      setLegacyCategory('EMBROIDERY_ARTWORK');
    }
  }, [searchParams]);

  // Keep fulfilmentMethod aligned when serviceType switches
  const handleServiceSelect = (nextService: CustomServiceType, scrollToForm = false) => {
    setServiceType(nextService);
    setErrors({});
    setSubmitError(null);
    if (nextService === 'DIY_KIT') {
      setFulfilmentMethod('DIY_KIT');
      setLegacyCategory('PERSONALISED_HOOP');
    } else {
      setFulfilmentMethod((prev) => (prev === 'DIY_KIT' ? 'STUDIO_SOURCED_ONLINE' : prev));
      setLegacyCategory(
        nextService === 'PERSONALISED_GARMENT' ? 'EMBROIDERY_ARTWORK' : 'TEXTILE_DECOR'
      );
    }
    if (scrollToForm && formSectionRef.current) {
      formSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Pre-fill logged-in contact details
  useEffect(() => {
    if (user) {
      setFullName((prev) => prev || user.name || '');
      setEmail((prev) => prev || user.email || '');
      setPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  const fetchMyCommissions = async () => {
    if (!isAuthenticated) {
      setMyCommissions([]);
      return;
    }
    setLoadingMyCommissions(true);
    try {
      const res = await customCommissionService.getMyCommissions();
      setMyCommissions(res.data?.commissions || []);
    } catch {
      // Non-fatal
    } finally {
      setLoadingMyCommissions(false);
    }
  };

  useEffect(() => {
    fetchMyCommissions();
  }, [isAuthenticated]);

  const imagesRef = useRef<SelectedImage[]>([]);
  imagesRef.current = selectedImages;
  useEffect(() => {
    return () => {
      imagesRef.current.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    };
  }, []);

  const todayIso = new Date().toISOString().split('T')[0];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setErrors((prev) => ({ ...prev, images: undefined }));

    if (selectedImages.length + files.length > MAX_IMAGES) {
      setErrors((prev) => ({
        ...prev,
        images: `You can upload at most ${MAX_IMAGES} reference images in total.`,
      }));
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const accepted: SelectedImage[] = [];
    for (const file of files) {
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        setErrors((prev) => ({
          ...prev,
          images: `"${file.name}" is not a supported image format. Please use JPEG, PNG, WEBP, GIF, or AVIF.`,
        }));
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setErrors((prev) => ({
          ...prev,
          images: `"${file.name}" exceeds the 5 MB per-image size limit.`,
        }));
        continue;
      }
      accepted.push({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (accepted.length > 0) {
      setSelectedImages((prev) => [...prev, ...accepted]);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (id: string) => {
    setSelectedImages((prev) => {
      const target = prev.find((img) => img.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((img) => img.id !== id);
    });
    setErrors((prev) => ({ ...prev, images: undefined }));
  };

  const resolvedGarmentType =
    garmentType === 'Other' ? customGarmentType.trim() : garmentType;
  const resolvedPlacement =
    embroideryPlacement === 'Other' ? customPlacement.trim() : embroideryPlacement;
  const resolvedTextileItem =
    textileItemType === 'Other Textile Keepsake'
      ? customTextileItemType.trim()
      : textileItemType;

  const validateForm = (): boolean => {
    const nextErrors: FormErrors = {};

    if (!fullName.trim() || fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name (at least 2 characters).';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!phone.trim() || !/^[+\d\s()-]{7,20}$/.test(phone.trim())) {
      nextErrors.phone = 'Please enter a valid phone number (7–20 digits).';
    }
    if (!description.trim() || description.trim().length < 20) {
      nextErrors.description =
        'Please describe your vision in at least 20 characters so we understand what you have in mind.';
    }

    const qtyNum = Number(quantity);
    if (!Number.isInteger(qtyNum) || qtyNum < 1 || qtyNum > 1000) {
      nextErrors.quantity = 'Quantity must be a whole number between 1 and 1000.';
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (desiredCompletionDate) {
      const parsed = new Date(desiredCompletionDate);
      if (Number.isNaN(parsed.getTime()) || parsed < today) {
        nextErrors.desiredCompletionDate = 'Desired completion date cannot be in the past.';
      }
    }

    if (fulfilmentMethod === 'STUDIO_VISIT' && preferredVisitDate) {
      const parsedVisit = new Date(preferredVisitDate);
      if (Number.isNaN(parsedVisit.getTime()) || parsedVisit < today) {
        nextErrors.preferredVisitDate = 'Preferred studio visit date cannot be in the past.';
      }
    }

    if (serviceType === 'PERSONALISED_GARMENT') {
      if (!resolvedGarmentType) {
        nextErrors.garmentType = 'Please select or specify a garment type.';
      }
      if (!embroideryStyle) {
        nextErrors.embroideryStyle = 'Please choose an embroidery style.';
      }
      if (fulfilmentMethod === 'STUDIO_SOURCED_ONLINE') {
        if (!garmentSize.trim()) {
          nextErrors.garmentSize = 'Please select your garment size for online sourcing.';
        }
        if (!garmentColor.trim()) {
          nextErrors.garmentColor = 'Please share your preferred garment colour.';
        }
        if (!resolvedPlacement) {
          nextErrors.embroideryPlacement = 'Please select or describe the embroidery placement.';
        }
        if (!embroideryDimensions.trim()) {
          nextErrors.embroideryDimensions = 'Please share the approximate embroidery size.';
        }
        if (!threadColors.trim()) {
          nextErrors.threadColors = 'Please share your preferred thread colours.';
        }
      }
    }

    if (serviceType === 'TEXTILE_GIFT_ACCESSORY') {
      if (!resolvedTextileItem) {
        nextErrors.textileItemType = 'Please select or specify the textile item.';
      }
      if (fulfilmentMethod === 'STUDIO_SOURCED_ONLINE' && !colorPalette.trim()) {
        nextErrors.colorPalette = 'Please share your preferred colours.';
      }
    }

    if (serviceType === 'DIY_KIT') {
      if (!diyPreferredDesign.trim()) {
        nextErrors.diyPreferredDesign = 'Please share the design or pattern you wish to stitch.';
      }
      if (!diyHoopSize.trim()) {
        nextErrors.diyHoopSize = 'Please select a preferred hoop size.';
      }
      if (!diyColorPalette.trim()) {
        nextErrors.diyColorPalette = 'Please specify your preferred colour palette.';
      }
    }

    if (selectedImages.length > MAX_IMAGES) {
      nextErrors.images = `Maximum ${MAX_IMAGES} reference images allowed.`;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      const effectiveFulfilment: CustomFulfilmentMethod =
        serviceType === 'DIY_KIT' ? 'DIY_KIT' : fulfilmentMethod;

      formData.append('fullName', fullName.trim());
      formData.append('email', email.trim());
      formData.append('phone', phone.trim());
      formData.append('serviceType', serviceType);
      formData.append('fulfilmentMethod', effectiveFulfilment);
      formData.append('category', legacyCategory);
      formData.append('description', description.trim());
      formData.append('quantity', String(Math.floor(Number(quantity))));

      if (budgetRange.trim()) formData.append('budgetRange', budgetRange.trim());
      if (desiredCompletionDate) formData.append('desiredCompletionDate', desiredCompletionDate);

      if (serviceType === 'PERSONALISED_GARMENT') {
        formData.append('garmentType', resolvedGarmentType);
        if (garmentSize.trim()) formData.append('garmentSize', garmentSize.trim());
        if (garmentColor.trim()) formData.append('garmentColor', garmentColor.trim());
        if (fitPreference.trim()) formData.append('fitPreference', fitPreference.trim());
        if (fabricPreference.trim()) formData.append('fabricPreference', fabricPreference.trim());
        formData.append('embroideryStyle', embroideryStyle);
        if (resolvedPlacement) formData.append('embroideryPlacement', resolvedPlacement);
        if (embroideryDimensions.trim())
          formData.append('embroideryDimensions', embroideryDimensions.trim());
        if (threadColors.trim()) formData.append('threadColors', threadColors.trim());
        if (personalisationText.trim())
          formData.append('personalisationText', personalisationText.trim());
      } else if (serviceType === 'TEXTILE_GIFT_ACCESSORY') {
        formData.append('textileItemType', resolvedTextileItem);
        if (personalisationText.trim())
          formData.append('personalisationText', personalisationText.trim());
        if (colorPalette.trim()) formData.append('colorPalette', colorPalette.trim());
        if (embroideryStyle) formData.append('embroideryStyle', embroideryStyle);
        if (giftOccasion.trim()) formData.append('giftOccasion', giftOccasion.trim());
        if (dimensions.trim()) formData.append('dimensions', dimensions.trim());
      } else if (serviceType === 'DIY_KIT') {
        formData.append('diyPreferredDesign', diyPreferredDesign.trim());
        formData.append('diyHoopSize', diyHoopSize.trim());
        formData.append('diyColorPalette', diyColorPalette.trim());
        if (diySkillLevel.trim()) formData.append('diySkillLevel', diySkillLevel.trim());
        if (diyAdditionalRequirements.trim()) {
          formData.append('diyAdditionalRequirements', diyAdditionalRequirements.trim());
        }
      }

      if (effectiveFulfilment === 'STUDIO_VISIT') {
        if (preferredVisitDate) formData.append('preferredVisitDate', preferredVisitDate);
        if (preferredVisitTime.trim())
          formData.append('preferredVisitTime', preferredVisitTime.trim());
        if (visitNotes.trim()) formData.append('visitNotes', visitNotes.trim());
      }

      selectedImages.forEach((img) => {
        formData.append('referenceImages', img.file);
      });

      const response = await customCommissionService.submitCommission(formData);
      setSubmittedResult(response.data);

      selectedImages.forEach((img) => URL.revokeObjectURL(img.previewUrl));
      setSelectedImages([]);
      setDescription('');
      setQuantity('1');
      setBudgetRange('');
      setDesiredCompletionDate('');

      if (isAuthenticated) {
        fetchMyCommissions();
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setSubmitError(getFriendlyErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const openPastCommissionDetail = async (id: string) => {
    setLoadingDetail(true);
    try {
      const res = await customCommissionService.getMyCommissionById(id);
      setSelectedPastCommission(res.data.commission);
    } catch (err: any) {
      setSubmitError(getFriendlyErrorMessage(err));
    } finally {
      setLoadingDetail(false);
    }
  };

  const getConfirmationMessage = (commission: CustomCommission): string => {
    if (commission.serviceType === 'PERSONALISED_GARMENT') {
      return 'Thank you for sharing your idea with us. We will review your garment preferences and embroidery requirements and get back to you with the next steps.';
    }
    if (commission.serviceType === 'DIY_KIT') {
      return 'Thank you for your interest in creating something by hand. We will review your preferred kit specifications and contact you shortly.';
    }
    return 'Thank you for sharing your personalised textile gift idea with us. We will review your item preferences and embroidery details and get back to you with the next steps.';
  };

  return (
    <PageContainer>
      <div className="bg-[#f5f0eb] min-h-screen text-[#2d2520]">
        {/* ─── 1. HERO SECTION ─── */}
        <section className="relative overflow-hidden bg-[#1e1812] text-[#f5f0eb]">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 min-h-[520px] md:min-h-[580px]">
            <div className="lg:col-span-6 px-6 sm:px-10 md:px-14 py-14 md:py-20 flex flex-col justify-center">
              <ScrollReveal direction="up">
                <p className="font-sans text-[10px] sm:text-xs tracking-[0.3em] uppercase text-[#c7a98d] font-medium mb-4">
                  Two Threads Studio · Bespoke Commissions
                </p>
                <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-light text-white leading-[1.08] mb-6">
                  Made Personal.
                  <br />
                  Stitched by Hand.
                </h1>
                <p className="font-serif italic text-lg sm:text-xl text-[#e5d9cc] leading-relaxed mb-5 max-w-xl">
                  “You imagine it. We choose the materials, bring your design to life, and stitch it by hand.”
                </p>
                <p className="font-sans text-xs sm:text-sm text-[#cfc2b4] leading-relaxed max-w-lg mb-8">
                  Request a subtle flower on a linen shirt, initials on a sweater, a monogrammed handkerchief, a custom textile gift, or a curated DIY embroidery kit.
                </p>
                <div className="flex flex-wrap gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }
                    className="inline-flex items-center gap-2 bg-[#A34A38] hover:bg-[#8c3d2d] text-white font-sans text-xs tracking-[0.2em] uppercase px-7 py-3.5 transition-colors cursor-pointer"
                  >
                    Request a Commission <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href="#studio-vs-online"
                    className="inline-flex items-center gap-2 border border-[#8b6f5c] text-[#f5f0eb] hover:bg-white/10 font-sans text-xs tracking-[0.2em] uppercase px-6 py-3.5 transition-colors no-underline"
                  >
                    Studio Visit or Online
                  </a>
                </div>
              </ScrollReveal>
            </div>

            <div className="lg:col-span-6 relative min-h-[300px] lg:min-h-full bg-[#2d2520]">
              <img
                src={imgHeroEditorial}
                alt="Handcrafted embroidery in Two Threads Studio"
                className="w-full h-full object-cover object-center opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#1e1812] via-[#1e1812]/20 to-transparent hidden lg:block" />
            </div>
          </div>
        </section>

        {/* ─── 2. SHORT STUDIO INTRODUCTION ─── */}
        <section className="px-6 md:px-16 py-12 md:py-16 max-w-4xl mx-auto text-center">
          <p className="font-sans text-[10px] tracking-[0.28em] uppercase text-[#8b6f5c] font-medium mb-3">
            Our Bespoke Approach
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-light text-[#2d2520] mb-4">
            We Source the Piece &amp; Stitch Every Thread
          </h2>
          <p className="font-sans text-sm sm:text-base text-[#5a3d2b] leading-relaxed max-w-2xl mx-auto">
            You never need to mail in your own clothes. Tell us what garment or textile keepsake you are dreaming of—we check availability, source the piece to your size and colour preference, craft the embroidery by hand, and send you a personal quotation before any work begins.
          </p>
        </section>

        {/* ─── 3. THREE SERVICE CATEGORY SHOWCASES ─── */}
        <section className="px-6 md:px-16 pb-16 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {[
              {
                type: 'PERSONALISED_GARMENT' as CustomServiceType,
                eyebrow: 'Primary Service · 01',
                title: 'Personalised Garments',
                img: imgGarmentShowcase,
                desc: 'Shirts, T-shirts, sweaters, cardigans, sweatshirts, kurtas & dresses supplied by our studio and hand-embroidered to your brief.',
                highlights: 'Names & initials · Minimal florals · Custom artwork',
              },
              {
                type: 'TEXTILE_GIFT_ACCESSORY' as CustomServiceType,
                eyebrow: 'Keepsakes & Gifts · 02',
                title: 'Textile Gifts & Accessories',
                img: imgGiftShowcase,
                desc: 'Monogrammed handkerchiefs, tote bags, pouches, scarves, wedding keepsakes, baby gifts & thoughtful corporate commissions.',
                highlights: 'Handkerchiefs · Totes & pouches · Wedding & baby gifts',
              },
              {
                type: 'DIY_KIT' as CustomServiceType,
                eyebrow: 'Craft at Home · 03',
                title: 'DIY Embroidery Kits',
                img: imgDiyKitShowcase,
                desc: 'Prefer to stitch the piece with your own hands? Request a tailored kit with hoop, fabric, threads, needle, printed pattern & guidance.',
                highlights: 'Hoop · Threads & fabric · Printed design & notes',
              },
            ].map((card) => {
              const isSelected = serviceType === card.type;
              return (
                <div
                  key={card.type}
                  className={`flex flex-col border transition-all bg-white ${
                    isSelected
                      ? 'border-[#A34A38] shadow-md'
                      : 'border-[#ddd3c8] hover:border-[#8b6f5c]'
                  }`}
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#ede6de]">
                    <img
                      src={card.img}
                      alt={card.title}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <p className="font-sans text-[10px] tracking-[0.24em] uppercase text-[#8b6f5c] font-semibold mb-1.5">
                        {card.eyebrow}
                      </p>
                      <h3 className="font-serif text-2xl font-normal text-[#2d2520] mb-2">
                        {card.title}
                      </h3>
                      <p className="font-sans text-xs sm:text-sm text-[#5a3d2b] leading-relaxed mb-3">
                        {card.desc}
                      </p>
                      <p className="font-sans text-[11px] text-[#8b6f5c] border-t border-[#ede6de] pt-2.5">
                        {card.highlights}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleServiceSelect(card.type, true)}
                      className={`w-full py-3 font-sans text-[11px] tracking-[0.18em] uppercase transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                        isSelected
                          ? 'bg-[#A34A38] text-white'
                          : 'bg-[#2d2520] hover:bg-[#5a3d2b] text-[#f5f0eb]'
                      }`}
                    >
                      <span>Select &amp; Request</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ─── 4. EXAMPLES OF EMBROIDERY POSSIBILITIES ─── */}
        <section className="bg-[#ede6de] border-y border-[#dfd5c9] py-14 md:py-18 px-6 md:px-16">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <p className="font-sans text-[10px] tracking-[0.28em] uppercase text-[#8b6f5c] font-medium mb-2">
                Possibilities in Thread
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-light text-[#2d2520]">
                Subtle Details to Meaningful Keepsakes
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  img: imgGarmentShowcase,
                  title: 'Pocket Florals & Shirts',
                  note: 'A single wildflower sprig near a shirt pocket or subtle collar initials.',
                },
                {
                  img: imgKnitwearExample,
                  title: 'Sweaters, Cardigans & Knits',
                  note: 'Hand-stitched botanical motifs, initials, or dates on soft knitwear.',
                },
                {
                  img: imgWeddingKeepsake,
                  title: 'Handkerchiefs & Wedding Gifts',
                  note: 'Monogrammed linen handkerchiefs, dates, and meaningful heirloom textiles.',
                },
                {
                  img: imgWildflowerDetail,
                  title: 'Hoops & Tailored DIY Kits',
                  note: 'Framed botanical hoops or a hand-packed kit ready for your own slow evenings.',
                },
              ].map((ex) => (
                <div key={ex.title} className="bg-[#f5f0eb] border border-[#dcd1c5] overflow-hidden">
                  <div className="aspect-square overflow-hidden bg-[#e4dbd1]">
                    <img
                      src={ex.img}
                      alt={ex.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="font-serif text-lg text-[#2d2520] mb-1">{ex.title}</h3>
                    <p className="font-sans text-xs text-[#5a3d2b] leading-relaxed">{ex.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── 5. HOW THE PROCESS WORKS ─── */}
        <section className="py-14 md:py-18 px-6 md:px-16 max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <p className="font-sans text-[10px] tracking-[0.28em] uppercase text-[#8b6f5c] font-medium mb-2">
              How It Works
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-light text-[#2d2520]">
              Thoughtful From First Idea to Final Stitch
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                step: '01',
                title: 'Share Your Request',
                body: 'Choose garments, textile gifts, or a DIY kit, share your measurements/colours, and attach reference photos.',
              },
              {
                step: '02',
                title: 'Availability & Review',
                body: 'We verify garment/fabric availability with our suppliers and review your embroidery placement and feasibility.',
              },
              {
                step: '03',
                title: 'Personal Quotation',
                body: 'Receive a tailored quotation and timeline. Nothing is charged or committed until you approve it.',
              },
              {
                step: '04',
                title: 'Stitched by Hand',
                body: 'Once confirmed, we source your garment or kit materials, embroider by hand, and ship safely to you.',
              },
            ].map((item) => (
              <div key={item.step} className="bg-white border border-[#dfd5c9] p-6 space-y-2">
                <span className="font-sans text-[10px] tracking-[0.25em] uppercase text-[#A34A38] font-semibold block">
                  Step {item.step}
                </span>
                <h3 className="font-serif text-xl text-[#2d2520]">{item.title}</h3>
                <p className="font-sans text-xs text-[#5a3d2b] leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ─── 6. STUDIO VISIT VS. ONLINE ORDERING EXPLANATION ─── */}
        <section id="studio-vs-online" className="px-6 md:px-16 pb-14 max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#2d2520] text-[#f5f0eb] p-7 sm:p-8 space-y-3 border border-[#1e1812]">
              <div className="flex items-center gap-2 text-[#c7a98d] text-xs font-sans uppercase tracking-[0.2em]">
                <MapPin className="w-4 h-4" />
                <span>Option 01 · Local Studio Visit</span>
              </div>
              <h3 className="font-serif text-2xl font-light text-white">
                Visit Us in Person
              </h3>
              <p className="font-sans text-xs sm:text-sm text-[#d9cec2] leading-relaxed">
                Meet us at the studio to see garment silhouettes up close, hold thread skeins against natural linen, decide exact embroidery placement together, and share a preferred visit date and time.
              </p>
            </div>

            <div className="bg-white text-[#2d2520] p-7 sm:p-8 space-y-3 border border-[#dfd5c9]">
              <div className="flex items-center gap-2 text-[#A34A38] text-xs font-sans uppercase tracking-[0.2em]">
                <PackageCheck className="w-4 h-4" />
                <span>Option 02 · Studio-Sourced Online</span>
              </div>
              <h3 className="font-serif text-2xl font-light text-[#2d2520]">
                Ordering Remotely? We Source It.
              </h3>
              <p className="font-sans text-xs sm:text-sm text-[#5a3d2b] leading-relaxed">
                Select your garment type, size, and colour online and upload inspiration photos. Our studio checks garment stock and confirms availability before quoting—no shipping your own clothes required.
              </p>
            </div>
          </div>
        </section>

        {/* ─── 7. DYNAMIC CUSTOM REQUEST FORM OR CONFIRMATION ─── */}
        <section
          ref={formSectionRef}
          id="commission-form"
          className="py-10 md:py-16 px-4 sm:px-6 md:px-16 max-w-4xl mx-auto"
        >
          {submittedResult ? (
            <div className="bg-white border border-[#dfd5c9] p-8 sm:p-12 shadow-sm space-y-8 animate-in fade-in duration-500">
              <div className="text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-[#ebeee9] text-[#55695d] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <p className="font-sans text-[10px] tracking-[0.28em] uppercase text-[#A34A38] font-semibold">
                  {submittedResult.commission.serviceTypeLabel ||
                    getServiceTypeLabel(submittedResult.commission.serviceType)}{' '}
                  Request Received
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-light text-[#2d2520]">
                  Thank you, {submittedResult.commission.fullName}.
                </h2>
                <p className="font-sans text-sm text-[#5a3d2b] max-w-xl mx-auto leading-relaxed">
                  {getConfirmationMessage(submittedResult.commission)}
                </p>
                <p className="font-sans text-xs text-[#8b6f5c]">
                  {submittedResult.emailSent
                    ? `A confirmation email has been sent to ${submittedResult.commission.email}.`
                    : `Your request is safely stored under reference ${submittedResult.commission.referenceNumber}.`}
                </p>
              </div>

              <div className="bg-[#f5f0eb] border-l-2 border-[#A34A38] p-5 text-xs sm:text-sm text-[#5a3d2b] leading-relaxed">
                <strong className="text-[#2d2520] font-medium block mb-1">
                  Request for Review — Not Yet a Confirmed Order
                </strong>
                No payment has been collected. Our studio must check garment or material availability and design feasibility first, and will send you a tailored quotation before you commit.
              </div>

              <div className="border border-[#e5ddd3] bg-[#f5f0eb]/60 divide-y divide-[#e5ddd3] text-xs sm:text-sm">
                <div className="flex justify-between py-3 px-4">
                  <span className="text-[#8b6f5c] uppercase tracking-wider text-[11px]">Reference Number</span>
                  <span className="font-mono font-semibold text-[#A34A38]">
                    {submittedResult.commission.referenceNumber}
                  </span>
                </div>
                <div className="flex justify-between py-3 px-4">
                  <span className="text-[#8b6f5c] uppercase tracking-wider text-[11px]">Service</span>
                  <span className="text-[#2d2520]">
                    {getServiceTypeLabel(submittedResult.commission.serviceType)}
                  </span>
                </div>
                <div className="flex justify-between py-3 px-4">
                  <span className="text-[#8b6f5c] uppercase tracking-wider text-[11px]">Fulfilment</span>
                  <span className="text-[#2d2520]">
                    {getFulfilmentLabel(submittedResult.commission.fulfilmentMethod)}
                  </span>
                </div>
                {submittedResult.commission.garmentType && (
                  <div className="flex justify-between py-3 px-4">
                    <span className="text-[#8b6f5c] uppercase tracking-wider text-[11px]">Garment</span>
                    <span className="text-[#2d2520]">
                      {submittedResult.commission.garmentType}
                      {submittedResult.commission.garmentSize
                        ? ` · Size ${submittedResult.commission.garmentSize}`
                        : ''}
                    </span>
                  </div>
                )}
                {submittedResult.commission.textileItemType && (
                  <div className="flex justify-between py-3 px-4">
                    <span className="text-[#8b6f5c] uppercase tracking-wider text-[11px]">Textile Item</span>
                    <span className="text-[#2d2520]">{submittedResult.commission.textileItemType}</span>
                  </div>
                )}
                {submittedResult.commission.diyKitSpecs?.preferredDesign && (
                  <div className="flex justify-between py-3 px-4">
                    <span className="text-[#8b6f5c] uppercase tracking-wider text-[11px]">DIY Pattern</span>
                    <span className="text-[#2d2520]">
                      {submittedResult.commission.diyKitSpecs.preferredDesign}
                    </span>
                  </div>
                )}
                <div className="flex justify-between py-3 px-4">
                  <span className="text-[#8b6f5c] uppercase tracking-wider text-[11px]">Quantity</span>
                  <span className="text-[#2d2520]">{submittedResult.commission.quantity}</span>
                </div>
                <div className="flex justify-between py-3 px-4">
                  <span className="text-[#8b6f5c] uppercase tracking-wider text-[11px]">Reference Images</span>
                  <span className="text-[#2d2520]">
                    {submittedResult.commission.referenceImages?.length || 0} attached
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setSubmittedResult(null)}
                  className="w-full sm:w-auto px-7 py-3.5 bg-[#2d2520] text-[#f5f0eb] hover:bg-[#A34A38] transition-colors font-sans text-xs tracking-[0.18em] uppercase cursor-pointer"
                >
                  Submit Another Request
                </button>
                <Link
                  to="/shop"
                  className="w-full sm:w-auto text-center px-7 py-3.5 border border-[#2d2520] text-[#2d2520] hover:bg-[#ede6de] transition-colors font-sans text-xs tracking-[0.18em] uppercase no-underline"
                >
                  Browse Ready-Made Pieces
                </Link>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-[#dfd5c9] p-6 sm:p-10 md:p-12 shadow-sm">
              <div className="mb-8 border-b border-[#ece5dc] pb-6">
                <p className="font-sans text-[10px] tracking-[0.25em] uppercase text-[#8b6f5c] font-medium mb-2">
                  Bespoke Enquiry Form
                </p>
                <h2 className="font-serif text-3xl font-light text-[#2d2520]">
                  Tell Us What You Have in Mind
                </h2>
                <p className="font-sans text-xs sm:text-sm text-[#5a3d2b] mt-2">
                  Select a service below and share your preferences. We review availability and reply with a personal quotation before confirming.
                </p>
              </div>

              {submitError && (
                <div className="mb-6 p-4 bg-[#f7ebec] border border-[#eccac9] text-[#964f4e] text-xs sm:text-sm flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-8">
                {/* Step 1: Service Category Selector */}
                <div>
                  <label className="block font-sans text-[11px] uppercase tracking-[0.2em] text-[#5a3d2b] mb-3 font-semibold">
                    1. Choose Your Service *
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {SERVICE_TYPES.map((svc) => {
                      const active = serviceType === svc.value;
                      return (
                        <button
                          key={svc.value}
                          type="button"
                          onClick={() => handleServiceSelect(svc.value)}
                          className={`text-left p-4 border transition-all cursor-pointer ${
                            active
                              ? 'border-[#A34A38] bg-[#f5f0eb] ring-1 ring-[#A34A38]/40'
                              : 'border-[#dcd2c6] bg-[#faf8f5] hover:border-[#8b6f5c]'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-serif text-lg text-[#2d2520]">{svc.label}</span>
                            {active && <span className="w-2 h-2 rounded-full bg-[#A34A38]" />}
                          </div>
                          <p className="font-sans text-[11px] text-[#5a3d2b] leading-relaxed">
                            {svc.tagline}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 2: Fulfilment Selection */}
                {serviceType !== 'DIY_KIT' ? (
                  <div>
                    <label className="block font-sans text-[11px] uppercase tracking-[0.2em] text-[#5a3d2b] mb-3 font-semibold">
                      2. How Would You Like to Proceed? *
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setFulfilmentMethod('STUDIO_SOURCED_ONLINE')}
                        className={`text-left p-4 border transition-all cursor-pointer ${
                          fulfilmentMethod === 'STUDIO_SOURCED_ONLINE'
                            ? 'border-[#A34A38] bg-[#f5f0eb]'
                            : 'border-[#dcd2c6] bg-[#faf8f5] hover:border-[#8b6f5c]'
                        }`}
                      >
                        <div className="font-serif text-base text-[#2d2520] mb-1">
                          I am ordering online; please source the item for me
                        </div>
                        <p className="font-sans text-[11px] text-[#5a3d2b] leading-relaxed">
                          We check garment/textile stock for your chosen size and colour before sending a quote.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFulfilmentMethod('STUDIO_VISIT')}
                        className={`text-left p-4 border transition-all cursor-pointer ${
                          fulfilmentMethod === 'STUDIO_VISIT'
                            ? 'border-[#A34A38] bg-[#f5f0eb]'
                            : 'border-[#dcd2c6] bg-[#faf8f5] hover:border-[#8b6f5c]'
                        }`}
                      >
                        <div className="font-serif text-base text-[#2d2520] mb-1">
                          I can visit the studio
                        </div>
                        <p className="font-sans text-[11px] text-[#5a3d2b] leading-relaxed">
                          Explore available garments, thread shades, and placement in person at our studio.
                        </p>
                      </button>
                    </div>

                    {/* Studio Visit Optional Preferences */}
                    {fulfilmentMethod === 'STUDIO_VISIT' && (
                      <div className="mt-4 p-5 bg-[#f5f0eb] border border-[#dcd2c6] space-y-4">
                        <p className="font-sans text-xs text-[#5a3d2b]">
                          Share your preferred visit window below. Note: this captures your preference for coordination and is not an automatically confirmed appointment.
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label
                              htmlFor="cc-visitDate"
                              className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5"
                            >
                              Preferred Visit Date (Optional)
                            </label>
                            <input
                              id="cc-visitDate"
                              type="date"
                              min={todayIso}
                              value={preferredVisitDate}
                              onChange={(e) => {
                                setPreferredVisitDate(e.target.value);
                                if (errors.preferredVisitDate) {
                                  setErrors((p) => ({ ...p, preferredVisitDate: undefined }));
                                }
                              }}
                              className="w-full bg-white border border-[#dcd2c6] px-3 py-2 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                            />
                            {errors.preferredVisitDate && (
                              <p className="mt-1 text-xs text-[#964f4e]">{errors.preferredVisitDate}</p>
                            )}
                          </div>
                          <div>
                            <label
                              htmlFor="cc-visitTime"
                              className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5"
                            >
                              Preferred Time Window (Optional)
                            </label>
                            <input
                              id="cc-visitTime"
                              type="text"
                              value={preferredVisitTime}
                              onChange={(e) => setPreferredVisitTime(e.target.value)}
                              placeholder="e.g. Weekday afternoon, 3:00 PM"
                              className="w-full bg-white border border-[#dcd2c6] px-3 py-2 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                            />
                          </div>
                        </div>
                        <div>
                          <label
                            htmlFor="cc-visitNotes"
                            className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5"
                          >
                            Studio Visit Notes (Optional)
                          </label>
                          <input
                            id="cc-visitNotes"
                            type="text"
                            value={visitNotes}
                            onChange={(e) => setVisitNotes(e.target.value)}
                            placeholder="e.g. Would like to compare unbleached linen vs cotton shirt weights"
                            className="w-full bg-white border border-[#dcd2c6] px-3 py-2 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-4 bg-[#f5f0eb] border border-[#dcd2c6] flex items-start gap-3 text-xs sm:text-sm text-[#5a3d2b]">
                    <Scissors className="w-4 h-4 text-[#A34A38] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#2d2520] font-medium">DIY Embroidery Kit Enquiry:</strong>{' '}
                      Tell us the pattern, hoop size, and thread mood you’d like. We’ll review your kit request and share a personalised quotation before anything is ordered.
                    </span>
                  </div>
                )}

                {/* Step 3: Contact Details */}
                <div className="space-y-4">
                  <p className="font-sans text-[11px] uppercase tracking-[0.2em] text-[#5a3d2b] font-semibold">
                    3. Your Contact Information
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div>
                      <label
                        htmlFor="cc-fullName"
                        className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                      >
                        Full Name *
                      </label>
                      <input
                        id="cc-fullName"
                        type="text"
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (errors.fullName) setErrors((p) => ({ ...p, fullName: undefined }));
                        }}
                        placeholder="Your full name"
                        className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                      />
                      {errors.fullName && (
                        <p className="mt-1 text-xs text-[#964f4e]">{errors.fullName}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="cc-email"
                        className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                      >
                        Email Address *
                      </label>
                      <input
                        id="cc-email"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                        }}
                        placeholder="you@example.com"
                        className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                      />
                      {errors.email && (
                        <p className="mt-1 text-xs text-[#964f4e]">{errors.email}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="cc-phone"
                        className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                      >
                        Phone Number *
                      </label>
                      <input
                        id="cc-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                        }}
                        placeholder="+91 98765 43210"
                        className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                      />
                      {errors.phone && (
                        <p className="mt-1 text-xs text-[#964f4e]">{errors.phone}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Step 4: Dynamic Category-Specific Fields */}
                {serviceType === 'PERSONALISED_GARMENT' && (
                  <div className="space-y-6 pt-2 border-t border-[#ece5dc]">
                    <p className="font-sans text-[11px] uppercase tracking-[0.2em] text-[#5a3d2b] font-semibold">
                      4. Garment &amp; Embroidery Specifications
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div>
                        <label
                          htmlFor="cc-garmentType"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Garment Type *
                        </label>
                        <select
                          id="cc-garmentType"
                          value={garmentType}
                          onChange={(e) => {
                            setGarmentType(e.target.value);
                            if (errors.garmentType)
                              setErrors((p) => ({ ...p, garmentType: undefined }));
                          }}
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        >
                          {GARMENT_TYPES.map((gt) => (
                            <option key={gt} value={gt}>
                              {gt}
                            </option>
                          ))}
                        </select>
                        {garmentType === 'Other' && (
                          <input
                            type="text"
                            value={customGarmentType}
                            onChange={(e) => setCustomGarmentType(e.target.value)}
                            placeholder="Specify garment (e.g. Denim jacket)"
                            className="mt-2 w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3 py-2 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                          />
                        )}
                        {errors.garmentType && (
                          <p className="mt-1 text-xs text-[#964f4e]">{errors.garmentType}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="cc-garmentSize"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Size {fulfilmentMethod === 'STUDIO_SOURCED_ONLINE' ? '*' : '(Optional)'}
                        </label>
                        <select
                          id="cc-garmentSize"
                          value={garmentSize}
                          onChange={(e) => {
                            setGarmentSize(e.target.value);
                            if (errors.garmentSize)
                              setErrors((p) => ({ ...p, garmentSize: undefined }));
                          }}
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        >
                          {GARMENT_SIZES.map((sz) => (
                            <option key={sz} value={sz}>
                              {sz}
                            </option>
                          ))}
                        </select>
                        {errors.garmentSize && (
                          <p className="mt-1 text-xs text-[#964f4e]">{errors.garmentSize}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="cc-garmentColor"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Preferred Garment Colour{' '}
                          {fulfilmentMethod === 'STUDIO_SOURCED_ONLINE' ? '*' : '(Optional)'}
                        </label>
                        <input
                          id="cc-garmentColor"
                          type="text"
                          value={garmentColor}
                          onChange={(e) => {
                            setGarmentColor(e.target.value);
                            if (errors.garmentColor)
                              setErrors((p) => ({ ...p, garmentColor: undefined }));
                          }}
                          placeholder="e.g. Off-white, Sage, Oatmeal"
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        />
                        {errors.garmentColor && (
                          <p className="mt-1 text-xs text-[#964f4e]">{errors.garmentColor}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div>
                        <label
                          htmlFor="cc-fit"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Preferred Fit <span className="text-neutral-400 normal-case">(Optional)</span>
                        </label>
                        <input
                          id="cc-fit"
                          type="text"
                          value={fitPreference}
                          onChange={(e) => setFitPreference(e.target.value)}
                          placeholder="e.g. Relaxed, Classic, Oversized"
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="cc-fabric"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Fabric Preference <span className="text-neutral-400 normal-case">(Optional)</span>
                        </label>
                        <input
                          id="cc-fabric"
                          type="text"
                          value={fabricPreference}
                          onChange={(e) => setFabricPreference(e.target.value)}
                          placeholder="e.g. Pure linen, Heavy cotton, Wool knit"
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="cc-quantity"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Quantity *
                        </label>
                        <input
                          id="cc-quantity"
                          type="number"
                          min={1}
                          max={1000}
                          value={quantity}
                          onChange={(e) => {
                            setQuantity(e.target.value);
                            if (errors.quantity) setErrors((p) => ({ ...p, quantity: undefined }));
                          }}
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        />
                        {errors.quantity && (
                          <p className="mt-1 text-xs text-[#964f4e]">{errors.quantity}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label
                          htmlFor="cc-embroideryStyle"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Embroidery Style *
                        </label>
                        <select
                          id="cc-embroideryStyle"
                          value={embroideryStyle}
                          onChange={(e) => setEmbroideryStyle(e.target.value)}
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        >
                          {EMBROIDERY_STYLES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="cc-placement"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Embroidery Placement{' '}
                          {fulfilmentMethod === 'STUDIO_SOURCED_ONLINE' ? '*' : '(Optional)'}
                        </label>
                        <select
                          id="cc-placement"
                          value={embroideryPlacement}
                          onChange={(e) => {
                            setEmbroideryPlacement(e.target.value);
                            if (errors.embroideryPlacement)
                              setErrors((p) => ({ ...p, embroideryPlacement: undefined }));
                          }}
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        >
                          {EMBROIDERY_PLACEMENTS.map((pl) => (
                            <option key={pl} value={pl}>
                              {pl}
                            </option>
                          ))}
                        </select>
                        {embroideryPlacement === 'Other' && (
                          <input
                            type="text"
                            value={customPlacement}
                            onChange={(e) => setCustomPlacement(e.target.value)}
                            placeholder="Describe custom placement (e.g. Back yoke below collar)"
                            className="mt-2 w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3 py-2 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                          />
                        )}
                        {errors.embroideryPlacement && (
                          <p className="mt-1 text-xs text-[#964f4e]">{errors.embroideryPlacement}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div>
                        <label
                          htmlFor="cc-embDimensions"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Approx. Embroidery Size{' '}
                          {fulfilmentMethod === 'STUDIO_SOURCED_ONLINE' ? '*' : '(Optional)'}
                        </label>
                        <input
                          id="cc-embDimensions"
                          type="text"
                          value={embroideryDimensions}
                          onChange={(e) => {
                            setEmbroideryDimensions(e.target.value);
                            if (errors.embroideryDimensions)
                              setErrors((p) => ({ ...p, embroideryDimensions: undefined }));
                          }}
                          placeholder="e.g. 2 × 2 inches, subtle coin size"
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        />
                        {errors.embroideryDimensions && (
                          <p className="mt-1 text-xs text-[#964f4e]">
                            {errors.embroideryDimensions}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="cc-threadColors"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Preferred Thread Colours{' '}
                          {fulfilmentMethod === 'STUDIO_SOURCED_ONLINE' ? '*' : '(Optional)'}
                        </label>
                        <input
                          id="cc-threadColors"
                          type="text"
                          value={threadColors}
                          onChange={(e) => {
                            setThreadColors(e.target.value);
                            if (errors.threadColors)
                              setErrors((p) => ({ ...p, threadColors: undefined }));
                          }}
                          placeholder="e.g. Terracotta, olive sage & warm ivory"
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        />
                        {errors.threadColors && (
                          <p className="mt-1 text-xs text-[#964f4e]">{errors.threadColors}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="cc-persText"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Name / Initials / Text <span className="text-neutral-400 normal-case">(Optional)</span>
                        </label>
                        <input
                          id="cc-persText"
                          type="text"
                          value={personalisationText}
                          onChange={(e) => setPersonalisationText(e.target.value)}
                          placeholder="e.g. M.K. or 14.11.26"
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {serviceType === 'TEXTILE_GIFT_ACCESSORY' && (
                  <div className="space-y-6 pt-2 border-t border-[#ece5dc]">
                    <p className="font-sans text-[11px] uppercase tracking-[0.2em] text-[#5a3d2b] font-semibold">
                      4. Textile Gift &amp; Accessory Specifications
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div>
                        <label
                          htmlFor="cc-textileItem"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Item Type *
                        </label>
                        <select
                          id="cc-textileItem"
                          value={textileItemType}
                          onChange={(e) => {
                            setTextileItemType(e.target.value);
                            if (errors.textileItemType)
                              setErrors((p) => ({ ...p, textileItemType: undefined }));
                          }}
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        >
                          {TEXTILE_ITEM_TYPES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                        {textileItemType === 'Other Textile Keepsake' && (
                          <input
                            type="text"
                            value={customTextileItemType}
                            onChange={(e) => setCustomTextileItemType(e.target.value)}
                            placeholder="Specify textile item"
                            className="mt-2 w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3 py-2 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                          />
                        )}
                        {errors.textileItemType && (
                          <p className="mt-1 text-xs text-[#964f4e]">{errors.textileItemType}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="cc-giftQuantity"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Quantity *
                        </label>
                        <input
                          id="cc-giftQuantity"
                          type="number"
                          min={1}
                          max={1000}
                          value={quantity}
                          onChange={(e) => {
                            setQuantity(e.target.value);
                            if (errors.quantity) setErrors((p) => ({ ...p, quantity: undefined }));
                          }}
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        />
                        {errors.quantity && (
                          <p className="mt-1 text-xs text-[#964f4e]">{errors.quantity}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="cc-giftOccasion"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Gift Occasion <span className="text-neutral-400 normal-case">(Optional)</span>
                        </label>
                        <input
                          id="cc-giftOccasion"
                          type="text"
                          value={giftOccasion}
                          onChange={(e) => setGiftOccasion(e.target.value)}
                          placeholder="e.g. Wedding, Anniversary, Baby Gift"
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label
                          htmlFor="cc-giftPersText"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Personalisation Text / Monogram{' '}
                          <span className="text-neutral-400 normal-case">(Optional)</span>
                        </label>
                        <input
                          id="cc-giftPersText"
                          type="text"
                          value={personalisationText}
                          onChange={(e) => setPersonalisationText(e.target.value)}
                          placeholder="e.g. A & R · 22 Dec 2026"
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="cc-giftStyle"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Embroidery Style
                        </label>
                        <select
                          id="cc-giftStyle"
                          value={embroideryStyle}
                          onChange={(e) => setEmbroideryStyle(e.target.value)}
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        >
                          {EMBROIDERY_STYLES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label
                          htmlFor="cc-giftPalette"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Preferred Colours{' '}
                          {fulfilmentMethod === 'STUDIO_SOURCED_ONLINE' ? '*' : '(Optional)'}
                        </label>
                        <input
                          id="cc-giftPalette"
                          type="text"
                          value={colorPalette}
                          onChange={(e) => {
                            setColorPalette(e.target.value);
                            if (errors.colorPalette)
                              setErrors((p) => ({ ...p, colorPalette: undefined }));
                          }}
                          placeholder="e.g. Raw linen with muted terracotta & antique gold"
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        />
                        {errors.colorPalette && (
                          <p className="mt-1 text-xs text-[#964f4e]">{errors.colorPalette}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="cc-giftDimensions"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Preferred Dimensions <span className="text-neutral-400 normal-case">(Optional)</span>
                        </label>
                        <input
                          id="cc-giftDimensions"
                          type="text"
                          value={dimensions}
                          onChange={(e) => setDimensions(e.target.value)}
                          placeholder="e.g. 12 × 12 in handkerchief or standard tote"
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {serviceType === 'DIY_KIT' && (
                  <div className="space-y-6 pt-2 border-t border-[#ece5dc]">
                    <p className="font-sans text-[11px] uppercase tracking-[0.2em] text-[#5a3d2b] font-semibold">
                      4. DIY Embroidery Kit Specifications
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label
                          htmlFor="cc-diyDesign"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Preferred Design or Pattern *
                        </label>
                        <input
                          id="cc-diyDesign"
                          type="text"
                          value={diyPreferredDesign}
                          onChange={(e) => {
                            setDiyPreferredDesign(e.target.value);
                            if (errors.diyPreferredDesign)
                              setErrors((p) => ({ ...p, diyPreferredDesign: undefined }));
                          }}
                          placeholder="e.g. Meadow wildflowers, custom monogram outline"
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        />
                        {errors.diyPreferredDesign && (
                          <p className="mt-1 text-xs text-[#964f4e]">{errors.diyPreferredDesign}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="cc-diyHoop"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Hoop Size *
                        </label>
                        <select
                          id="cc-diyHoop"
                          value={diyHoopSize}
                          onChange={(e) => {
                            setDiyHoopSize(e.target.value);
                            if (errors.diyHoopSize)
                              setErrors((p) => ({ ...p, diyHoopSize: undefined }));
                          }}
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        >
                          {DIY_HOOP_SIZES.map((sz) => (
                            <option key={sz} value={sz}>
                              {sz}
                            </option>
                          ))}
                        </select>
                        {errors.diyHoopSize && (
                          <p className="mt-1 text-xs text-[#964f4e]">{errors.diyHoopSize}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div>
                        <label
                          htmlFor="cc-diyPalette"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Colour Palette *
                        </label>
                        <input
                          id="cc-diyPalette"
                          type="text"
                          value={diyColorPalette}
                          onChange={(e) => {
                            setDiyColorPalette(e.target.value);
                            if (errors.diyColorPalette)
                              setErrors((p) => ({ ...p, diyColorPalette: undefined }));
                          }}
                          placeholder="e.g. Earthy sage, mustard & dusty rose"
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        />
                        {errors.diyColorPalette && (
                          <p className="mt-1 text-xs text-[#964f4e]">{errors.diyColorPalette}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="cc-diySkill"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Skill Level
                        </label>
                        <select
                          id="cc-diySkill"
                          value={diySkillLevel}
                          onChange={(e) => setDiySkillLevel(e.target.value)}
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        >
                          {DIY_SKILL_LEVELS.map((lvl) => (
                            <option key={lvl} value={lvl}>
                              {lvl}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="cc-diyQty"
                          className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                        >
                          Kit Quantity *
                        </label>
                        <input
                          id="cc-diyQty"
                          type="number"
                          min={1}
                          max={1000}
                          value={quantity}
                          onChange={(e) => {
                            setQuantity(e.target.value);
                            if (errors.quantity) setErrors((p) => ({ ...p, quantity: undefined }));
                          }}
                          className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                        />
                        {errors.quantity && (
                          <p className="mt-1 text-xs text-[#964f4e]">{errors.quantity}</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="cc-diyExtra"
                        className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                      >
                        Additional Kit Requirements <span className="text-neutral-400 normal-case">(Optional)</span>
                      </label>
                      <input
                        id="cc-diyExtra"
                        type="text"
                        value={diyAdditionalRequirements}
                        onChange={(e) => setDiyAdditionalRequirements(e.target.value)}
                        placeholder="e.g. Gift wrapping, extra needles, beginner stitch guide"
                        className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                      />
                    </div>
                  </div>
                )}

                {/* Common Description, Optional Budget/Date & Reference Images */}
                <div className="space-y-6 pt-2 border-t border-[#ece5dc]">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="cc-description"
                        className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] font-medium"
                      >
                        Detailed Description &amp; Additional Instructions *
                      </label>
                      <span className="font-sans text-[11px] text-[#8b6f5c]">
                        {description.length}/3000
                      </span>
                    </div>
                    <textarea
                      id="cc-description"
                      rows={5}
                      maxLength={3000}
                      value={description}
                      onChange={(e) => {
                        setDescription(e.target.value);
                        if (errors.description)
                          setErrors((p) => ({ ...p, description: undefined }));
                      }}
                      placeholder="Describe the design idea, mood, motifs, text placement, or any details you would like our studio to know..."
                      className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-3 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38] resize-y"
                    />
                    {errors.description && (
                      <p className="mt-1 text-xs text-[#964f4e]">{errors.description}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="cc-budget"
                        className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                      >
                        Budget Range <span className="text-neutral-400 normal-case">(Optional)</span>
                      </label>
                      <input
                        id="cc-budget"
                        type="text"
                        value={budgetRange}
                        onChange={(e) => setBudgetRange(e.target.value)}
                        placeholder="e.g. ₹3,000 – ₹6,000 or Flexible"
                        className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cc-date"
                        className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] mb-1.5 font-medium"
                      >
                        Desired Completion Date <span className="text-neutral-400 normal-case">(Optional)</span>
                      </label>
                      <input
                        id="cc-date"
                        type="date"
                        min={todayIso}
                        value={desiredCompletionDate}
                        onChange={(e) => {
                          setDesiredCompletionDate(e.target.value);
                          if (errors.desiredCompletionDate) {
                            setErrors((p) => ({ ...p, desiredCompletionDate: undefined }));
                          }
                        }}
                        className="w-full bg-[#f5f0eb]/60 border border-[#dcd2c6] px-3.5 py-2.5 text-sm text-[#2d2520] focus:outline-none focus:border-[#A34A38]"
                      />
                      {errors.desiredCompletionDate && (
                        <p className="mt-1 text-xs text-[#964f4e]">
                          {errors.desiredCompletionDate}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Reference Images Upload */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block font-sans text-[11px] uppercase tracking-[0.16em] text-[#5a3d2b] font-medium">
                        Reference Images{' '}
                        <span className="text-neutral-400 normal-case">
                          (Optional, up to 5 images · max 5 MB each)
                        </span>
                      </label>
                      <span className="font-sans text-[11px] text-[#8b6f5c]">
                        {selectedImages.length}/{MAX_IMAGES}
                      </span>
                    </div>

                    <div
                      onClick={() =>
                        selectedImages.length < MAX_IMAGES && fileInputRef.current?.click()
                      }
                      className={`border border-dashed border-[#c7b9aa] bg-[#f5f0eb]/70 p-6 text-center transition-colors ${
                        selectedImages.length < MAX_IMAGES
                          ? 'cursor-pointer hover:border-[#A34A38] hover:bg-[#ede6de]/60'
                          : 'opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <Upload className="w-5 h-5 mx-auto text-[#8b6f5c] mb-2" />
                      <p className="font-sans text-xs sm:text-sm text-[#2d2520] font-medium">
                        {selectedImages.length < MAX_IMAGES
                          ? 'Click to attach sketches, colour inspirations, or design references'
                          : 'Maximum of 5 reference images reached'}
                      </p>
                      <p className="font-sans text-[11px] text-[#8b6f5c] mt-1">
                        JPEG, PNG, WEBP, GIF, or AVIF · Up to 5 MB per file
                      </p>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                        multiple
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </div>

                    {errors.images && (
                      <p className="mt-2 text-xs text-[#964f4e]">{errors.images}</p>
                    )}

                    {selectedImages.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4">
                        {selectedImages.map((img) => (
                          <div
                            key={img.id}
                            className="relative group border border-[#dcd2c6] bg-[#f5f0eb] overflow-hidden"
                          >
                            <div className="aspect-square overflow-hidden bg-[#ede6de]">
                              <img
                                src={img.previewUrl}
                                alt={img.file.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="px-2 py-1.5 text-[10px] font-sans text-[#5a3d2b] truncate">
                              {img.file.name}
                            </div>
                            <button
                              type="button"
                              onClick={() => removeImage(img.id)}
                              aria-label={`Remove ${img.file.name}`}
                              className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#2d2520]/80 text-white flex items-center justify-center hover:bg-[#A34A38] transition-colors cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Submit Bar */}
                <div className="pt-4 border-t border-[#ece5dc] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="font-sans text-xs text-[#5a3d2b] flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-[#A34A38] shrink-0" />
                    <span>
                      Submission is a request for review &amp; quotation — not a confirmed order or payment.
                    </span>
                  </p>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                    <a
                      href={buildWhatsAppUrl(
                        `Hi TwoThreads Studio! I'd like to discuss a custom order.${description.trim() ? `\n\nDetails: ${description.trim()}` : ''}`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 border border-[#2d2520] text-[#2d2520] hover:bg-[#25D366] hover:border-[#25D366] hover:text-white font-sans text-xs tracking-[0.18em] uppercase px-6 py-4 transition-colors no-underline"
                    >
                      <span>Chat on WhatsApp</span>
                    </a>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inline-flex items-center justify-center gap-2 bg-[#2d2520] hover:bg-[#A34A38] disabled:opacity-50 text-[#f5f0eb] font-sans text-xs tracking-[0.2em] uppercase px-8 py-4 transition-colors cursor-pointer shrink-0"
                    >
                      <span>{isSubmitting ? 'Sending Request...' : 'Submit Commission Request'}</span>
                      {!isSubmitting && <ArrowRight className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}
        </section>

        {/* ─── AUTHENTICATED CUSTOMER'S SUBMITTED REQUESTS ─── */}
        {isAuthenticated && (
          <section className="pb-16 px-4 sm:px-6 md:px-16 max-w-4xl mx-auto">
            <div className="border-t border-[#dfd5c9] pt-12">
              <div className="mb-6">
                <p className="font-sans text-[10px] tracking-[0.25em] uppercase text-[#8b6f5c] font-medium mb-1">
                  Your Studio History
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-light text-[#2d2520]">
                  Your Commission Requests
                </h2>
              </div>

              {loadingMyCommissions ? (
                <div className="bg-white border border-[#dfd5c9] p-6 text-xs font-sans text-[#5a3d2b]">
                  Loading your commission requests...
                </div>
              ) : myCommissions.length === 0 ? (
                <div className="bg-white border border-[#dfd5c9] p-8 text-center">
                  <ImageIcon className="w-6 h-6 mx-auto text-[#8b6f5c] opacity-60 mb-2" />
                  <p className="font-sans text-sm text-[#5a3d2b]">
                    You haven't submitted any custom commission requests yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {myCommissions.map((item) => {
                    const meta = COMMISSION_STATUS_META[item.status] || {
                      label: item.status,
                      badgeVariant: 'info',
                    };
                    return (
                      <div
                        key={item.id}
                        className="bg-white border border-[#dfd5c9] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#8b6f5c] transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono text-xs font-semibold text-[#A34A38]">
                              {item.referenceNumber}
                            </span>
                            <span className="text-[10px] font-sans uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#ede6de] text-[#2d2520]">
                              {meta.label}
                            </span>
                            <span className="text-[10px] font-sans uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#f5f0eb] text-[#5a3d2b] border border-[#dfd5c9]">
                              {item.fulfilmentMethodLabel || getFulfilmentLabel(item.fulfilmentMethod)}
                            </span>
                          </div>
                          <p className="font-serif text-lg text-[#2d2520]">
                            {item.serviceTypeLabel || getServiceTypeLabel(item.serviceType)}
                            {item.garmentType ? ` · ${item.garmentType}` : ''}
                            {item.textileItemType ? ` · ${item.textileItemType}` : ''} · Qty{' '}
                            {item.quantity}
                          </p>
                          <p className="font-sans text-xs text-[#8b6f5c]">
                            Submitted{' '}
                            {new Date(item.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => openPastCommissionDetail(item.id)}
                          disabled={loadingDetail}
                          className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#dcd2c6] text-[#2d2520] hover:border-[#A34A38] hover:text-[#A34A38] font-sans text-[11px] tracking-[0.15em] uppercase transition-colors cursor-pointer self-start sm:self-center"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View Details
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* ─── 8. FREQUENTLY ASKED QUESTIONS ─── */}
        <section className="bg-[#ede6de]/60 border-t border-[#dfd5c9] py-14 md:py-20 px-6 md:px-16">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-10">
              <p className="font-sans text-[10px] tracking-[0.28em] uppercase text-[#8b6f5c] font-medium mb-2">
                Questions &amp; Guidance
              </p>
              <h2 className="font-serif text-3xl font-light text-[#2d2520]">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="divide-y divide-[#d8cdc0] border-y border-[#d8cdc0]">
              {CUSTOM_FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.q} className="py-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 text-left py-1 cursor-pointer"
                    >
                      <span className="font-serif text-lg sm:text-xl text-[#2d2520]">{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#8b6f5c] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="font-sans text-xs sm:text-sm text-[#5a3d2b] leading-relaxed mt-3 pr-6">
                        {faq.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ─── PAST COMMISSION DETAIL MODAL ─── */}
        {selectedPastCommission && (
          <div
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setSelectedPastCommission(null)}
          >
            <div
              className="bg-[#f5f0eb] border border-[#dcd2c6] max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 space-y-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#dfd5c9] pb-4">
                <div>
                  <p className="font-mono text-xs text-[#A34A38] font-semibold">
                    {selectedPastCommission.referenceNumber}
                  </p>
                  <h3 className="font-serif text-2xl text-[#2d2520] mt-1">
                    {selectedPastCommission.serviceTypeLabel ||
                      getServiceTypeLabel(selectedPastCommission.serviceType)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPastCommission(null)}
                  aria-label="Close detail"
                  className="p-1.5 text-[#5a3d2b] hover:text-[#2d2520] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs sm:text-sm">
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#8b6f5c]">Status</span>
                  <span className="font-medium text-[#2d2520]">
                    {COMMISSION_STATUS_META[selectedPastCommission.status]?.label ||
                      selectedPastCommission.status}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#8b6f5c]">
                    Fulfilment
                  </span>
                  <span className="font-medium text-[#2d2520]">
                    {selectedPastCommission.fulfilmentMethodLabel ||
                      getFulfilmentLabel(selectedPastCommission.fulfilmentMethod)}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#8b6f5c]">
                    Quantity
                  </span>
                  <span className="font-medium text-[#2d2520]">{selectedPastCommission.quantity}</span>
                </div>
                {selectedPastCommission.garmentType && (
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-[#8b6f5c]">
                      Garment
                    </span>
                    <span className="text-[#2d2520]">
                      {selectedPastCommission.garmentType}
                      {selectedPastCommission.garmentSize
                        ? ` (${selectedPastCommission.garmentSize})`
                        : ''}
                    </span>
                  </div>
                )}
                {selectedPastCommission.garmentColor && (
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-[#8b6f5c]">
                      Garment Colour
                    </span>
                    <span className="text-[#2d2520]">{selectedPastCommission.garmentColor}</span>
                  </div>
                )}
                {selectedPastCommission.embroideryStyle && (
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-[#8b6f5c]">
                      Embroidery Style
                    </span>
                    <span className="text-[#2d2520]">{selectedPastCommission.embroideryStyle}</span>
                  </div>
                )}
                {selectedPastCommission.embroideryPlacement && (
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-[#8b6f5c]">
                      Placement
                    </span>
                    <span className="text-[#2d2520]">
                      {selectedPastCommission.embroideryPlacement}
                    </span>
                  </div>
                )}
                {selectedPastCommission.textileItemType && (
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-[#8b6f5c]">
                      Textile Item
                    </span>
                    <span className="text-[#2d2520]">{selectedPastCommission.textileItemType}</span>
                  </div>
                )}
                {selectedPastCommission.personalisationText && (
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-[#8b6f5c]">
                      Personalisation
                    </span>
                    <span className="text-[#2d2520]">
                      {selectedPastCommission.personalisationText}
                    </span>
                  </div>
                )}
                {(selectedPastCommission.embroideryDimensions ||
                  selectedPastCommission.dimensions) && (
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-[#8b6f5c]">
                      Dimensions
                    </span>
                    <span className="text-[#2d2520]">
                      {selectedPastCommission.embroideryDimensions ||
                        selectedPastCommission.dimensions}
                    </span>
                  </div>
                )}
                {(selectedPastCommission.threadColors || selectedPastCommission.colorPalette) && (
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-[#8b6f5c]">
                      Colours / Palette
                    </span>
                    <span className="text-[#2d2520]">
                      {selectedPastCommission.threadColors || selectedPastCommission.colorPalette}
                    </span>
                  </div>
                )}
                {selectedPastCommission.diyKitSpecs?.preferredDesign && (
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-[#8b6f5c]">
                      DIY Pattern
                    </span>
                    <span className="text-[#2d2520]">
                      {selectedPastCommission.diyKitSpecs.preferredDesign}
                    </span>
                  </div>
                )}
                {selectedPastCommission.diyKitSpecs?.hoopSize && (
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-[#8b6f5c]">
                      DIY Hoop Size
                    </span>
                    <span className="text-[#2d2520]">
                      {selectedPastCommission.diyKitSpecs.hoopSize}
                    </span>
                  </div>
                )}
                {selectedPastCommission.budgetRange && (
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-[#8b6f5c]">
                      Budget Range
                    </span>
                    <span className="text-[#2d2520]">{selectedPastCommission.budgetRange}</span>
                  </div>
                )}
                {selectedPastCommission.preferredVisitDate && (
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-[#8b6f5c]">
                      Preferred Visit
                    </span>
                    <span className="text-[#2d2520]">
                      {new Date(selectedPastCommission.preferredVisitDate).toLocaleDateString(
                        'en-IN',
                        { day: 'numeric', month: 'short', year: 'numeric' }
                      )}
                      {selectedPastCommission.preferredVisitTime
                        ? ` · ${selectedPastCommission.preferredVisitTime}`
                        : ''}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#8b6f5c] mb-1.5">
                  Description
                </span>
                <p className="font-sans text-sm text-[#2d2520] leading-relaxed whitespace-pre-line bg-white border border-[#dfd5c9] p-4">
                  {selectedPastCommission.description}
                </p>
              </div>

              {selectedPastCommission.referenceImages &&
                selectedPastCommission.referenceImages.length > 0 && (
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-[#8b6f5c] mb-2">
                      Reference Images ({selectedPastCommission.referenceImages.length})
                    </span>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                      {selectedPastCommission.referenceImages.map((img, i) => (
                        <a
                          key={`${img.filename}-${i}`}
                          href={img.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="aspect-square block border border-[#dcd2c6] overflow-hidden bg-[#ede6de]"
                        >
                          <img
                            src={img.url}
                            alt={`Reference ${i + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
