import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import { ScrollReveal } from '../components/ui/ScrollReveal';
import { useAuth } from '../context/AuthContext';
import {
  customCommissionService,
  COMMISSION_CATEGORIES,
  COMMISSION_STATUS_META,
  CustomCommission,
  CustomCommissionCategory,
  getCategoryLabel,
} from '../services/customCommissionService';
import { getFriendlyErrorMessage } from '../utils/getFriendlyErrorMessage';
import {
  Upload,
  X,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Image as ImageIcon,
  Eye,
  AlertCircle,
} from 'lucide-react';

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
  category?: string;
  description?: string;
  dimensions?: string;
  colorPalette?: string;
  quantity?: string;
  budgetRange?: string;
  desiredCompletionDate?: string;
  images?: string;
}

function resolveCategoryFromParam(param: string | null): CustomCommissionCategory {
  if (!param) return 'EMBROIDERY_ARTWORK';
  const normalized = param.trim().toUpperCase();
  if (normalized === 'CORPORATE' || normalized === 'CORPORATE_BULK') return 'CORPORATE_BULK';
  if (normalized === 'WEDDING' || normalized === 'WEDDING_GIFT') return 'WEDDING_GIFT';
  if (normalized === 'HOOP' || normalized === 'PERSONALISED_HOOP') return 'PERSONALISED_HOOP';
  if (normalized === 'DECOR' || normalized === 'TEXTILE_DECOR') return 'TEXTILE_DECOR';
  if (normalized === 'EMBROIDERY' || normalized === 'EMBROIDERY_ARTWORK') return 'EMBROIDERY_ARTWORK';
  if (normalized === 'OTHER') return 'OTHER';
  return 'EMBROIDERY_ARTWORK';
}

export default function CustomOrders() {
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const initialCategory = resolveCategoryFromParam(searchParams.get('category'));

  // Form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState<CustomCommissionCategory>(initialCategory);
  const [description, setDescription] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [colorPalette, setColorPalette] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [budgetRange, setBudgetRange] = useState('');
  const [desiredCompletionDate, setDesiredCompletionDate] = useState('');
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Confirmation state
  const [submittedResult, setSubmittedResult] = useState<{
    commission: CustomCommission;
    emailSent: boolean;
  } | null>(null);

  // Authenticated customer's past commission requests
  const [myCommissions, setMyCommissions] = useState<CustomCommission[]>([]);
  const [loadingMyCommissions, setLoadingMyCommissions] = useState(false);
  const [selectedPastCommission, setSelectedPastCommission] = useState<CustomCommission | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Sync URL ?category= param changes
  useEffect(() => {
    const param = searchParams.get('category');
    if (param) {
      setCategory(resolveCategoryFromParam(param));
    }
  }, [searchParams]);

  // Pre-fill customer contact info when logged in
  useEffect(() => {
    if (user) {
      setFullName((prev) => prev || user.name || '');
      setEmail((prev) => prev || user.email || '');
      setPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  // Load authenticated user's commission requests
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

  // Clean up object URLs on unmount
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
      nextErrors.description = 'Please describe your piece in at least 20 characters so we understand your vision.';
    }
    if (!dimensions.trim()) {
      nextErrors.dimensions = 'Please share your preferred dimensions or hoop size.';
    }
    if (!colorPalette.trim()) {
      nextErrors.colorPalette = 'Please share your preferred colour palette or mood.';
    }
    const qtyNum = Number(quantity);
    if (!Number.isInteger(qtyNum) || qtyNum < 1 || qtyNum > 1000) {
      nextErrors.quantity = 'Quantity must be a whole number between 1 and 1000.';
    }
    if (desiredCompletionDate) {
      const parsed = new Date(desiredCompletionDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (Number.isNaN(parsed.getTime()) || parsed < today) {
        nextErrors.desiredCompletionDate = 'Desired completion date cannot be in the past.';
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
      formData.append('fullName', fullName.trim());
      formData.append('email', email.trim());
      formData.append('phone', phone.trim());
      formData.append('category', category);
      formData.append('description', description.trim());
      formData.append('dimensions', dimensions.trim());
      formData.append('colorPalette', colorPalette.trim());
      formData.append('quantity', String(Math.floor(Number(quantity))));
      if (budgetRange.trim()) formData.append('budgetRange', budgetRange.trim());
      if (desiredCompletionDate) formData.append('desiredCompletionDate', desiredCompletionDate);

      selectedImages.forEach((img) => {
        formData.append('referenceImages', img.file);
      });

      const response = await customCommissionService.submitCommission(formData);
      setSubmittedResult(response.data);

      // Clear selected files & description for potential future request
      selectedImages.forEach((img) => URL.revokeObjectURL(img.previewUrl));
      setSelectedImages([]);
      setDescription('');
      setDimensions('');
      setColorPalette('');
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

  return (
    <PageContainer>
      <div className="bg-[#FAF9F7] min-h-screen text-[#1C1C1B]">
        {/* ─── EDITORIAL INTRODUCTION ─── */}
        <section className="px-6 md:px-16 pt-12 md:pt-20 pb-12 md:pb-16 max-w-4xl mx-auto text-center">
          <ScrollReveal direction="up">
            <p className="font-sans text-[10px] sm:text-xs tracking-[0.3em] uppercase text-[#A34A38] font-medium mb-4">
              Bespoke Commissions
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-light text-[#1C1C1B] leading-[1.12] mb-6">
              Created Slowly, Just for You.
            </h1>
            <p className="font-serif italic text-base sm:text-lg text-[#5a4a3f] leading-relaxed max-w-2xl mx-auto">
              Every bespoke piece begins as an unhurried conversation between your memory and our hands. Whether it is an heirloom portrait, a personalised hoop, or a quiet textile accent for your home, we craft each commission one stitch at a time.
            </p>
          </ScrollReveal>
        </section>

        {/* ─── HOW THE COMMISSION PROCESS WORKS ─── */}
        <section className="bg-[#ede6de]/70 border-y border-[#e2d8cd] py-12 md:py-16 px-6 md:px-16">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-10">
              <p className="font-sans text-[10px] tracking-[0.28em] uppercase text-[#8b6f5c] font-medium mb-2">
                How It Works
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-light text-[#1C1C1B]">
                From Your Story to Finished Heirloom
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
              {[
                {
                  step: '01',
                  title: 'Share Your Vision',
                  body: 'Tell us about the occasion, preferred size, colour mood, and attach any reference photos or sketches that inspire you.',
                },
                {
                  step: '02',
                  title: 'Personal Studio Review',
                  body: 'We review every commission request personally before replying with a tailored quotation and estimated crafting window.',
                },
                {
                  step: '03',
                  title: 'Crafted Once Approved',
                  body: 'Nothing is charged on submission. We only begin sourcing threads and stitching your piece once you confirm your quotation.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="bg-[#FAF9F7] border border-[#dcd2c6] p-6 md:p-7 flex flex-col gap-2.5"
                >
                  <span className="font-sans text-[10px] tracking-[0.25em] uppercase text-[#A34A38] font-semibold">
                    Step {item.step}
                  </span>
                  <h3 className="font-serif text-xl font-normal text-[#1C1C1B]">{item.title}</h3>
                  <p className="font-sans text-xs sm:text-sm text-[#5a4a3f] leading-relaxed">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── CONFIRMATION STATE OR REQUEST FORM ─── */}
        <section className="py-14 md:py-20 px-4 sm:px-6 md:px-16 max-w-4xl mx-auto">
          {submittedResult ? (
            <div className="bg-white border border-[#e5ddd3] p-8 sm:p-12 shadow-sm space-y-8 animate-in fade-in duration-500">
              <div className="text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-[#ebeee9] text-[#55695d] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <p className="font-sans text-[10px] tracking-[0.28em] uppercase text-[#A34A38] font-semibold">
                  Commission Request Received
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-light text-[#1C1C1B]">
                  Thank you, {submittedResult.commission.fullName}.
                </h2>
                <p className="font-sans text-sm text-[#5a4a3f] max-w-xl mx-auto leading-relaxed">
                  {submittedResult.emailSent
                    ? `We have sent a confirmation summary to ${submittedResult.commission.email}.`
                    : `Your request has been safely recorded in our studio under reference ${submittedResult.commission.referenceNumber}. Our team will follow up with you personally via email.`}
                </p>
              </div>

              {/* Request vs Accepted Order Disclaimer */}
              <div className="bg-[#FAF9F7] border-l-2 border-[#A34A38] p-5 text-xs sm:text-sm text-[#5a4a3f] leading-relaxed">
                <strong className="text-[#1C1C1B] font-medium block mb-1">
                  Important Note About Your Submission
                </strong>
                This submission is a <span className="text-[#1C1C1B] font-medium">commission request for studio review</span> — it is not yet an accepted order or a confirmed quotation. No payment has been taken. After reviewing your brief and reference photos, we will reach out with a personalised quotation and timeline.
              </div>

              {/* Summary Card */}
              <div className="border border-[#e5ddd3] bg-[#FAF9F7]/70 divide-y divide-[#e5ddd3] text-xs sm:text-sm">
                <div className="flex justify-between py-3 px-4">
                  <span className="text-[#786455] uppercase tracking-wider text-[11px]">Reference Number</span>
                  <span className="font-mono font-semibold text-[#A34A38]">
                    {submittedResult.commission.referenceNumber}
                  </span>
                </div>
                <div className="flex justify-between py-3 px-4">
                  <span className="text-[#786455] uppercase tracking-wider text-[11px]">Category</span>
                  <span className="text-[#1C1C1B]">
                    {submittedResult.commission.categoryLabel || getCategoryLabel(submittedResult.commission.category)}
                  </span>
                </div>
                <div className="flex justify-between py-3 px-4">
                  <span className="text-[#786455] uppercase tracking-wider text-[11px]">Dimensions / Size</span>
                  <span className="text-[#1C1C1B]">{submittedResult.commission.dimensions}</span>
                </div>
                <div className="flex justify-between py-3 px-4">
                  <span className="text-[#786455] uppercase tracking-wider text-[11px]">Colour Palette</span>
                  <span className="text-[#1C1C1B]">{submittedResult.commission.colorPalette}</span>
                </div>
                <div className="flex justify-between py-3 px-4">
                  <span className="text-[#786455] uppercase tracking-wider text-[11px]">Quantity</span>
                  <span className="text-[#1C1C1B]">{submittedResult.commission.quantity}</span>
                </div>
                <div className="flex justify-between py-3 px-4">
                  <span className="text-[#786455] uppercase tracking-wider text-[11px]">Reference Images</span>
                  <span className="text-[#1C1C1B]">
                    {submittedResult.commission.referenceImages?.length || 0} attached
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setSubmittedResult(null)}
                  className="w-full sm:w-auto px-7 py-3.5 bg-[#1C1C1B] text-[#FAF9F7] hover:bg-[#A34A38] transition-colors font-sans text-xs tracking-[0.18em] uppercase cursor-pointer"
                >
                  Submit Another Request
                </button>
                <Link
                  to="/shop"
                  className="w-full sm:w-auto text-center px-7 py-3.5 border border-[#1C1C1B] text-[#1C1C1B] hover:bg-[#ede6de] transition-colors font-sans text-xs tracking-[0.18em] uppercase no-underline"
                >
                  Browse Ready-Made Pieces
                </Link>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-[#e5ddd3] p-6 sm:p-10 md:p-12 shadow-sm">
              <div className="mb-8 border-b border-[#ece5dc] pb-6">
                <p className="font-sans text-[10px] tracking-[0.25em] uppercase text-[#8b6f5c] font-medium mb-2">
                  Request Form
                </p>
                <h2 className="font-serif text-3xl font-light text-[#1C1C1B]">
                  Tell Us About Your Piece
                </h2>
                <p className="font-sans text-xs sm:text-sm text-[#5a4a3f] mt-2">
                  Submitting this form sends a request for review and a personalised quote — never an instant charge.
                </p>
              </div>

              {submitError && (
                <div className="mb-6 p-4 bg-[#f7ebec] border border-[#eccac9] text-[#964f4e] text-xs sm:text-sm flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-8">
                {/* Contact Details */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label
                      htmlFor="cc-fullName"
                      className="block font-sans text-[11px] uppercase tracking-[0.18em] text-[#5a4a3f] mb-2 font-medium"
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
                      className="w-full bg-[#FAF9F7] border border-[#dcd2c6] px-3.5 py-2.5 text-sm font-sans text-[#1C1C1B] focus:outline-none focus:border-[#A34A38]"
                    />
                    {errors.fullName && (
                      <p className="mt-1.5 text-xs text-[#964f4e]">{errors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="cc-email"
                      className="block font-sans text-[11px] uppercase tracking-[0.18em] text-[#5a4a3f] mb-2 font-medium"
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
                      className="w-full bg-[#FAF9F7] border border-[#dcd2c6] px-3.5 py-2.5 text-sm font-sans text-[#1C1C1B] focus:outline-none focus:border-[#A34A38]"
                    />
                    {errors.email && (
                      <p className="mt-1.5 text-xs text-[#964f4e]">{errors.email}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="cc-phone"
                      className="block font-sans text-[11px] uppercase tracking-[0.18em] text-[#5a4a3f] mb-2 font-medium"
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
                      className="w-full bg-[#FAF9F7] border border-[#dcd2c6] px-3.5 py-2.5 text-sm font-sans text-[#1C1C1B] focus:outline-none focus:border-[#A34A38]"
                    />
                    {errors.phone && (
                      <p className="mt-1.5 text-xs text-[#964f4e]">{errors.phone}</p>
                    )}
                  </div>
                </div>

                {/* Category & Quantity */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="md:col-span-2">
                    <label
                      htmlFor="cc-category"
                      className="block font-sans text-[11px] uppercase tracking-[0.18em] text-[#5a4a3f] mb-2 font-medium"
                    >
                      Commission Category *
                    </label>
                    <select
                      id="cc-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as CustomCommissionCategory)}
                      className="w-full bg-[#FAF9F7] border border-[#dcd2c6] px-3.5 py-2.5 text-sm font-sans text-[#1C1C1B] focus:outline-none focus:border-[#A34A38]"
                    >
                      {COMMISSION_CATEGORIES.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="cc-quantity"
                      className="block font-sans text-[11px] uppercase tracking-[0.18em] text-[#5a4a3f] mb-2 font-medium"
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
                      className="w-full bg-[#FAF9F7] border border-[#dcd2c6] px-3.5 py-2.5 text-sm font-sans text-[#1C1C1B] focus:outline-none focus:border-[#A34A38]"
                    />
                    {errors.quantity && (
                      <p className="mt-1.5 text-xs text-[#964f4e]">{errors.quantity}</p>
                    )}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="cc-description"
                      className="block font-sans text-[11px] uppercase tracking-[0.18em] text-[#5a4a3f] font-medium"
                    >
                      Detailed Description of Your Requested Piece *
                    </label>
                    <span className="font-sans text-[11px] text-neutral-400">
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
                      if (errors.description) setErrors((p) => ({ ...p, description: undefined }));
                    }}
                    placeholder="Share the story, motifs, names or initials, framing or textile style you have in mind..."
                    className="w-full bg-[#FAF9F7] border border-[#dcd2c6] px-3.5 py-3 text-sm font-sans text-[#1C1C1B] focus:outline-none focus:border-[#A34A38] resize-y"
                  />
                  {errors.description && (
                    <p className="mt-1.5 text-xs text-[#964f4e]">{errors.description}</p>
                  )}
                </div>

                {/* Dimensions & Colour Palette */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label
                      htmlFor="cc-dimensions"
                      className="block font-sans text-[11px] uppercase tracking-[0.18em] text-[#5a4a3f] mb-2 font-medium"
                    >
                      Preferred Dimensions or Size *
                    </label>
                    <input
                      id="cc-dimensions"
                      type="text"
                      value={dimensions}
                      onChange={(e) => {
                        setDimensions(e.target.value);
                        if (errors.dimensions) setErrors((p) => ({ ...p, dimensions: undefined }));
                      }}
                      placeholder="e.g. 10-inch wooden hoop, or 16 × 20 in framed"
                      className="w-full bg-[#FAF9F7] border border-[#dcd2c6] px-3.5 py-2.5 text-sm font-sans text-[#1C1C1B] focus:outline-none focus:border-[#A34A38]"
                    />
                    {errors.dimensions && (
                      <p className="mt-1.5 text-xs text-[#964f4e]">{errors.dimensions}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="cc-palette"
                      className="block font-sans text-[11px] uppercase tracking-[0.18em] text-[#5a4a3f] mb-2 font-medium"
                    >
                      Preferred Colour Palette *
                    </label>
                    <input
                      id="cc-palette"
                      type="text"
                      value={colorPalette}
                      onChange={(e) => {
                        setColorPalette(e.target.value);
                        if (errors.colorPalette) setErrors((p) => ({ ...p, colorPalette: undefined }));
                      }}
                      placeholder="e.g. Warm terracotta, muted sage, ivory linen"
                      className="w-full bg-[#FAF9F7] border border-[#dcd2c6] px-3.5 py-2.5 text-sm font-sans text-[#1C1C1B] focus:outline-none focus:border-[#A34A38]"
                    />
                    {errors.colorPalette && (
                      <p className="mt-1.5 text-xs text-[#964f4e]">{errors.colorPalette}</p>
                    )}
                  </div>
                </div>

                {/* Optional Budget & Desired Date */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label
                      htmlFor="cc-budget"
                      className="block font-sans text-[11px] uppercase tracking-[0.18em] text-[#5a4a3f] mb-2 font-medium"
                    >
                      Budget Range <span className="text-neutral-400 normal-case tracking-normal">(Optional)</span>
                    </label>
                    <input
                      id="cc-budget"
                      type="text"
                      value={budgetRange}
                      onChange={(e) => setBudgetRange(e.target.value)}
                      placeholder="e.g. ₹4,000 – ₹8,000 or Flexible"
                      className="w-full bg-[#FAF9F7] border border-[#dcd2c6] px-3.5 py-2.5 text-sm font-sans text-[#1C1C1B] focus:outline-none focus:border-[#A34A38]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cc-date"
                      className="block font-sans text-[11px] uppercase tracking-[0.18em] text-[#5a4a3f] mb-2 font-medium"
                    >
                      Desired Completion Date <span className="text-neutral-400 normal-case tracking-normal">(Optional)</span>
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
                      className="w-full bg-[#FAF9F7] border border-[#dcd2c6] px-3.5 py-2.5 text-sm font-sans text-[#1C1C1B] focus:outline-none focus:border-[#A34A38]"
                    />
                    {errors.desiredCompletionDate && (
                      <p className="mt-1.5 text-xs text-[#964f4e]">{errors.desiredCompletionDate}</p>
                    )}
                  </div>
                </div>

                {/* Reference Images Upload (Up to 5) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block font-sans text-[11px] uppercase tracking-[0.18em] text-[#5a4a3f] font-medium">
                      Reference Images <span className="text-neutral-400 normal-case tracking-normal">(Optional, up to 5 images · max 5 MB each)</span>
                    </label>
                    <span className="font-sans text-[11px] text-[#8b6f5c]">
                      {selectedImages.length}/{MAX_IMAGES}
                    </span>
                  </div>

                  <div
                    onClick={() => selectedImages.length < MAX_IMAGES && fileInputRef.current?.click()}
                    className={`border border-dashed border-[#c7b9aa] bg-[#FAF9F7] p-6 text-center transition-colors ${
                      selectedImages.length < MAX_IMAGES
                        ? 'cursor-pointer hover:border-[#A34A38] hover:bg-[#f4efe8]/60'
                        : 'opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <Upload className="w-5 h-5 mx-auto text-[#8b6f5c] mb-2" />
                    <p className="font-sans text-xs sm:text-sm text-[#1C1C1B] font-medium">
                      {selectedImages.length < MAX_IMAGES
                        ? 'Click to attach photographs, fabric inspiration, or sketches'
                        : 'Maximum of 5 reference images reached'}
                    </p>
                    <p className="font-sans text-[11px] text-[#786455] mt-1">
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
                          className="relative group border border-[#dcd2c6] bg-[#FAF9F7] overflow-hidden"
                        >
                          <div className="aspect-square overflow-hidden bg-[#ede6de]">
                            <img
                              src={img.previewUrl}
                              alt={img.file.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="px-2 py-1.5 text-[10px] font-sans text-[#5a4a3f] truncate">
                            {img.file.name}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeImage(img.id)}
                            aria-label={`Remove ${img.file.name}`}
                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#1C1C1B]/80 text-white flex items-center justify-center hover:bg-[#A34A38] transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Submit CTA */}
                <div className="pt-4 border-t border-[#ece5dc] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="font-sans text-xs text-[#786455] flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-[#A34A38] shrink-0" />
                    <span>No payment required now — you will receive a personal studio quote after review.</span>
                  </p>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-2 bg-[#1C1C1B] hover:bg-[#A34A38] disabled:opacity-50 text-white font-sans text-xs tracking-[0.2em] uppercase px-8 py-4 transition-colors cursor-pointer shrink-0"
                  >
                    <span>{isSubmitting ? 'Sending Request...' : 'Submit Commission Request'}</span>
                    {!isSubmitting && <ArrowRight className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>

        {/* ─── AUTHENTICATED CUSTOMER'S SUBMITTED REQUESTS ─── */}
        {isAuthenticated && (
          <section className="pb-20 px-4 sm:px-6 md:px-16 max-w-4xl mx-auto">
            <div className="border-t border-[#e2d8cd] pt-12">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                  <p className="font-sans text-[10px] tracking-[0.25em] uppercase text-[#8b6f5c] font-medium mb-1">
                    Your Studio History
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl font-light text-[#1C1C1B]">
                    Your Commission Requests
                  </h2>
                </div>
              </div>

              {loadingMyCommissions ? (
                <div className="bg-white border border-[#e5ddd3] p-6 text-xs font-sans text-[#786455]">
                  Loading your commission requests...
                </div>
              ) : myCommissions.length === 0 ? (
                <div className="bg-white border border-[#e5ddd3] p-8 text-center">
                  <ImageIcon className="w-6 h-6 mx-auto text-[#8b6f5c] opacity-60 mb-2" />
                  <p className="font-sans text-sm text-[#5a4a3f]">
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
                        className="bg-white border border-[#e5ddd3] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#c7b9aa] transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-mono text-xs font-semibold text-[#A34A38]">
                              {item.referenceNumber}
                            </span>
                            <span className="text-[10px] font-sans uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#f4efe8] text-[#5a4a3f] border border-[#e2d8cd]">
                              {meta.label}
                            </span>
                          </div>
                          <p className="font-serif text-lg text-[#1C1C1B]">
                            {item.categoryLabel || getCategoryLabel(item.category)} · Qty {item.quantity}
                          </p>
                          <p className="font-sans text-xs text-[#786455]">
                            Submitted {new Date(item.createdAt).toLocaleDateString('en-IN', {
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
                          className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#dcd2c6] text-[#1C1C1B] hover:border-[#A34A38] hover:text-[#A34A38] font-sans text-[11px] tracking-[0.15em] uppercase transition-colors cursor-pointer self-start sm:self-center"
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

        {/* ─── PAST COMMISSION DETAIL MODAL ─── */}
        {selectedPastCommission && (
          <div
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setSelectedPastCommission(null)}
          >
            <div
              className="bg-[#FAF9F7] border border-[#dcd2c6] max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 space-y-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#e5ddd3] pb-4">
                <div>
                  <p className="font-mono text-xs text-[#A34A38] font-semibold">
                    {selectedPastCommission.referenceNumber}
                  </p>
                  <h3 className="font-serif text-2xl text-[#1C1C1B] mt-1">
                    {selectedPastCommission.categoryLabel || getCategoryLabel(selectedPastCommission.category)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPastCommission(null)}
                  aria-label="Close detail"
                  className="p-1.5 text-[#5a4a3f] hover:text-[#1C1C1B] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs sm:text-sm">
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#786455]">Status</span>
                  <span className="font-medium text-[#1C1C1B]">
                    {COMMISSION_STATUS_META[selectedPastCommission.status]?.label || selectedPastCommission.status}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#786455]">Quantity</span>
                  <span className="font-medium text-[#1C1C1B]">{selectedPastCommission.quantity}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#786455]">Dimensions</span>
                  <span className="text-[#1C1C1B]">{selectedPastCommission.dimensions}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#786455]">Colour Palette</span>
                  <span className="text-[#1C1C1B]">{selectedPastCommission.colorPalette}</span>
                </div>
                {selectedPastCommission.budgetRange && (
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-[#786455]">Budget Range</span>
                    <span className="text-[#1C1C1B]">{selectedPastCommission.budgetRange}</span>
                  </div>
                )}
                {selectedPastCommission.desiredCompletionDate && (
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-[#786455]">Desired Date</span>
                    <span className="text-[#1C1C1B]">
                      {new Date(selectedPastCommission.desiredCompletionDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#786455] mb-1.5">
                  Description
                </span>
                <p className="font-sans text-sm text-[#1C1C1B] leading-relaxed whitespace-pre-line bg-white border border-[#e5ddd3] p-4">
                  {selectedPastCommission.description}
                </p>
              </div>

              {selectedPastCommission.referenceImages && selectedPastCommission.referenceImages.length > 0 && (
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#786455] mb-2">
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
                        <img src={img.url} alt={`Reference ${i + 1}`} className="w-full h-full object-cover" />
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
