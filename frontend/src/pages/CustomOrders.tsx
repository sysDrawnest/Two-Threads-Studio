import React, { useState, useEffect, useRef } from 'react';
import PageContainer from '../components/layout/PageContainer';
import { useAuth } from '../context/AuthContext';
import {
  customCommissionService,
  COMMISSION_STATUS_META,
  CUSTOM_INTEREST_OPTIONS,
  CustomCommission,
  getFulfilmentLabel,
  getServiceTypeLabel,
} from '../services/customCommissionService';
import { buildWhatsAppUrl } from '../config/whatsapp';
import { apiClient } from '../services/apiClient';
import {
  ImagePlus,
  X,
  Check,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  AlertCircle,
  Calendar,
} from 'lucide-react';
import heroHandsImg from '../assets/stitch/close_up_of_hands_carefully_packing_an_embroidery_kit_with_recycled_paper_and.webp';

interface SelectedImage {
  id: string;
  file: File;
  previewUrl: string;
}

const MAX_PHOTOS = 3;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
];

const FAQS = [
  {
    q: 'How much does a custom piece cost?',
    a: '[TODO: Add your pricing note here — e.g. starting range or how you quote based on material and hours of handcraft.]',
  },
  {
    q: 'How long does it take to make?',
    a: '[TODO: Add your typical making time here — e.g. for garments, crochet pieces, bouquets, or artwork.]',
  },
  {
    q: 'Can I send my own garment?',
    a: '[TODO: Add your policy on customers sending their own garments here.]',
  },
  {
    q: 'Can I make changes or cancel after confirming?',
    a: '[TODO: Add your changes and cancellation policy here.]',
  },
  {
    q: 'How does delivery work?',
    a: '[TODO: Add your delivery coverage, courier, and shipping note here.]',
  },
];

function formatShortDate(dateStr?: string | null): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function CustomOrders() {
  const { user, isAuthenticated } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const requestCardRef = useRef<HTMLElement | null>(null);

  // Form state
  const [interest, setInterest] = useState<string>('');
  const [description, setDescription] = useState('');
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);
  const [noRush, setNoRush] = useState(true);
  const [neededBy, setNeededBy] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // UI state
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitFailed, setSubmitFailed] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedCommission, setSubmittedCommission] = useState<CustomCommission | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const [studioWhatsApp, setStudioWhatsApp] = useState<string | null>(null);

  // Fetch studio WhatsApp / support phone configured in Admin Settings
  useEffect(() => {
    apiClient
      .get('/settings/public')
      .then((res) => {
        const phoneVal = res.data?.data?.supportPhone || res.data?.supportPhone || null;
        if (phoneVal) setStudioWhatsApp(String(phoneVal));
      })
      .catch(() => {
        // Fallback to env/default in buildWhatsAppUrl
      });
  }, []);

  // Past requests state (logged-in customers)
  const [myCommissions, setMyCommissions] = useState<CustomCommission[]>([]);
  const [loadingMine, setLoadingMine] = useState(false);
  const [selectedPast, setSelectedPast] = useState<CustomCommission | null>(null);

  // Pre-fill name/phone/email for signed-in users without overwriting what they typed
  useEffect(() => {
    if (!user) return;
    setFullName((prev) => prev || user.name || '');
    setEmail((prev) => prev || user.email || '');
    setPhone((prev) => prev || user.phone || '');
  }, [user]);

  // Load past requests for signed-in users
  const fetchMyCommissions = async () => {
    if (!isAuthenticated) return;
    setLoadingMine(true);
    try {
      const res = await customCommissionService.getMyCommissions();
      setMyCommissions(res.data?.commissions || []);
    } catch {
      // Non-blocking
    } finally {
      setLoadingMine(false);
    }
  };

  useEffect(() => {
    fetchMyCommissions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  // Cleanup preview URLs on unmount
  useEffect(() => {
    return () => {
      selectedImages.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setValidationError(null);

    const remaining = MAX_PHOTOS - selectedImages.length;
    if (remaining <= 0) {
      setValidationError(`You can add up to ${MAX_PHOTOS} photos.`);
      e.target.value = '';
      return;
    }

    const toAdd: SelectedImage[] = [];
    for (const file of files.slice(0, remaining)) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setValidationError('Please choose JPG, PNG, WebP, GIF, or AVIF images.');
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        setValidationError(`"${file.name}" is over 5 MB. Please pick a smaller photo.`);
        continue;
      }
      toAdd.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (toAdd.length > 0) {
      setSelectedImages((prev) => [...prev, ...toAdd]);
    }
    e.target.value = '';
  };

  const handleRemovePhoto = (id: string) => {
    setSelectedImages((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setSubmitFailed(null);

    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();
    const trimmedDesc = description.trim();
    const trimmedEmail = email.trim();

    if (!trimmedDesc && selectedImages.length === 0) {
      setValidationError('Write a few words about your idea or add at least one photo.');
      return;
    }
    if (trimmedName.length < 2) {
      setValidationError('Please enter your name.');
      return;
    }
    if (!/^[+\d\s()-]{7,20}$/.test(trimmedPhone)) {
      setValidationError('Please enter a valid WhatsApp number.');
      return;
    }
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setValidationError('Please enter a valid email address, or leave it blank.');
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('fullName', trimmedName);
      formData.append('phone', trimmedPhone);
      if (trimmedEmail) formData.append('email', trimmedEmail);
      if (interest) formData.append('interest', interest);
      if (trimmedDesc) formData.append('description', trimmedDesc);
      if (!noRush && neededBy) formData.append('desiredCompletionDate', neededBy);
      selectedImages.forEach((img) => formData.append('referenceImages', img.file));

      const response = await customCommissionService.submitCommission(formData);
      const saved = response.data.commission;
      setSubmittedCommission(saved);

      // Clear form only after confirmed save
      selectedImages.forEach((img) => URL.revokeObjectURL(img.previewUrl));
      setSelectedImages([]);
      setDescription('');
      setInterest('');
      setNoRush(true);
      setNeededBy('');

      if (isAuthenticated) {
        fetchMyCommissions();
      }
      requestCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch {
      // Preserve ALL form contents on failure
      setSubmitFailed(
        "Your request didn't send. Your details are still here, so try again or message us on WhatsApp."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const buildConfirmationWhatsAppUrl = (commission: CustomCommission) => {
    const parts = [
      `Hi TwoThreads, I've just sent request ${commission.referenceNumber}`,
    ];
    const topic = commission.interest
      ? commission.interest.toLowerCase()
      : '';
    if (topic) parts[0] += `: ${topic}`;
    if (commission.desiredCompletionDate) {
      parts[0] += `, needed by ${formatShortDate(commission.desiredCompletionDate)}`;
    }
    parts[0] += '.';
    return buildWhatsAppUrl(parts[0], studioWhatsApp);
  };

  const todayIso = new Date().toISOString().split('T')[0];

  return (
    <PageContainer disablePadding>
      <div className="min-h-screen bg-[#f5f0eb] text-[#2d2520] font-sans">
        {/* ── 1. Opening ─────────────────────────────────────────────── */}
        <section className="max-w-3xl mx-auto px-5 sm:px-8 pt-10 pb-8 md:pt-14 md:pb-10">
          {isAuthenticated && (
            <div className="mb-5">
              <a
                href="#your-requests"
                className="text-sm underline underline-offset-4 text-[#2d2520]/80 hover:text-[#A34A38] transition-colors"
              >
                Your requests{myCommissions.length > 0 ? ` (${myCommissions.length})` : ''}
              </a>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-center">
            <div className="md:col-span-7">
              <h1 className="font-serif text-4xl sm:text-5xl md:text-[54px] font-light leading-[1.08] tracking-tight text-[#2d2520]">
                Have an idea?
                <br />
                We&rsquo;ll make it by hand.
              </h1>
              <p className="mt-4 text-base sm:text-lg text-[#2d2520]/80 leading-relaxed">
                A photo, an occasion or half a thought is enough to start.
              </p>
            </div>
            <div className="md:col-span-5">
              <div className="aspect-[4/3] md:aspect-[4/5] overflow-hidden bg-[#ede6de]">
                <img
                  src={heroHandsImg}
                  alt="Handmade craft being prepared at TwoThreads Studio"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </section>

        {/* ── 2. The Request Card (running-stitch centerpiece) ───────── */}
        <section
          ref={requestCardRef}
          className="max-w-2xl mx-auto px-4 sm:px-8 pb-14 scroll-mt-24"
        >
          <div
            className={`relative bg-[#ede6de] px-5 py-7 sm:px-9 sm:py-10 transition-all duration-700 ${
              submittedCommission
                ? 'border-2 border-solid border-[#A34A38]'
                : 'border-2 border-dashed border-[#A34A38]/85'
            }`}
          >
            {submittedCommission ? (
              /* Confirmation Screen */
              <div className="py-4 text-center space-y-5">
                <div className="w-12 h-12 rounded-full bg-[#A34A38] text-[#f5f0eb] flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6" />
                </div>

                <h2 className="font-serif text-3xl sm:text-4xl font-light text-[#2d2520]">
                  We&rsquo;ve got your idea.
                </h2>

                <p className="text-base text-[#2d2520]/85 leading-relaxed max-w-md mx-auto">
                  The two of us will read it and message you within 2 days.
                </p>

                <div className="py-3">
                  <span className="text-xs uppercase tracking-[0.2em] text-[#2d2520]/65 block mb-1">
                    Reference number
                  </span>
                  <span className="font-serif text-2xl sm:text-3xl tracking-wide text-[#2d2520]">
                    {submittedCommission.referenceNumber}
                  </span>
                </div>

                <div className="pt-2 flex flex-col items-center gap-4">
                  <a
                    href={buildConfirmationWhatsAppUrl(submittedCommission)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-[#A34A38] hover:bg-[#8d3d2d] text-[#f5f0eb] text-base font-medium px-8 py-4 transition-colors no-underline"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>Continue on WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setSubmittedCommission(null)}
                    className="text-sm text-[#2d2520]/75 underline underline-offset-4 hover:text-[#2d2520] cursor-pointer"
                  >
                    Send another idea
                  </button>
                </div>
              </div>
            ) : (
              /* Request Form */
              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                <div>
                  <h2 className="font-serif text-3xl font-light text-[#2d2520]">
                    Tell us your idea
                  </h2>
                </div>

                {/* Error Banner (preserves all form contents) */}
                {submitFailed && (
                  <div
                    role="alert"
                    className="flex flex-col gap-3 py-3.5 px-4 bg-[#f5f0eb] border-l-4 border-[#A34A38] text-sm text-[#2d2520]"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 text-[#A34A38] shrink-0 mt-0.5" />
                      <span>{submitFailed}</span>
                    </div>
                    <a
                      href={buildWhatsAppUrl(
                        `Hi TwoThreads, I tried sending a custom order idea on the website.${description.trim() ? `\n\n${description.trim()}` : ''}`,
                        studioWhatsApp
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-[#A34A38] font-medium underline underline-offset-4 w-fit"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Message us on WhatsApp</span>
                    </a>
                  </div>
                )}

                {validationError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 py-3 px-4 bg-[#f5f0eb] border-l-4 border-[#A34A38] text-sm text-[#2d2520]"
                  >
                    <AlertCircle className="w-4 h-4 text-[#A34A38] shrink-0 mt-0.5" />
                    <span>{validationError}</span>
                  </div>
                )}

                {/* Optional Chips */}
                <div>
                  <p className="text-sm text-[#2d2520]/80 mb-3">
                    What kind of piece? <span className="text-[#2d2520]/55">(optional)</span>
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {CUSTOM_INTEREST_OPTIONS.map((option) => {
                      const active = interest === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setInterest(active ? '' : option)}
                          aria-pressed={active}
                          className={`px-4 py-2.5 text-sm sm:text-base transition-colors cursor-pointer border ${
                            active
                              ? 'bg-[#2d2520] text-[#f5f0eb] border-[#2d2520]'
                              : 'bg-[#f5f0eb] text-[#2d2520] border-[#8b6f5c]/45 hover:border-[#2d2520]'
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Idea Description */}
                <div>
                  <label htmlFor="custom-idea" className="block text-sm text-[#2d2520]/85 mb-2">
                    Who is it for, and what are you imagining?
                  </label>
                  <textarea
                    id="custom-idea"
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="A few words is enough — e.g. a crochet cardigan for my sister's birthday, or something for my parents' anniversary."
                    className="w-full bg-[#f5f0eb] border border-[#8b6f5c]/45 focus:border-[#2d2520] px-4 py-3 text-base text-[#2d2520] placeholder:text-[#2d2520]/45 outline-none resize-y"
                  />
                </div>

                {/* Photo Upload (up to 3) */}
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    multiple
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />
                  {selectedImages.length < MAX_PHOTOS && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full flex items-center justify-center gap-2.5 py-3.5 px-4 bg-[#f5f0eb] border border-dashed border-[#8b6f5c] text-base text-[#2d2520] hover:border-[#2d2520] transition-colors cursor-pointer"
                    >
                      <ImagePlus className="w-5 h-5 text-[#A34A38]" />
                      <span>Add a photo (a screenshot is fine)</span>
                    </button>
                  )}

                  {selectedImages.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-3">
                      {selectedImages.map((img) => (
                        <div key={img.id} className="relative w-20 h-20 overflow-hidden bg-[#f5f0eb]">
                          <img
                            src={img.previewUrl}
                            alt="Selected reference"
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(img.id)}
                            aria-label="Remove photo"
                            className="absolute top-1 right-1 w-6 h-6 rounded-full bg-[#2d2520]/85 text-[#f5f0eb] flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      {selectedImages.length < MAX_PHOTOS && (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="w-20 h-20 flex flex-col items-center justify-center bg-[#f5f0eb] border border-dashed border-[#8b6f5c] text-xs text-[#2d2520]/80 cursor-pointer"
                        >
                          <ImagePlus className="w-4 h-4 mb-1" />
                          <span>{selectedImages.length}/{MAX_PHOTOS}</span>
                        </button>
                      )}
                    </div>
                  )}
                  <p className="mt-2 text-xs text-[#2d2520]/65">
                    Up to {MAX_PHOTOS} photos, max 5 MB each. Either a few words or a photo is required.
                  </p>
                </div>

                {/* Needed By */}
                <div>
                  <p className="text-sm text-[#2d2520]/85 mb-2.5 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#8b6f5c]" />
                    <span>Needed by</span>
                    <span className="text-[#2d2520]/55">(optional)</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setNoRush(true);
                        setNeededBy('');
                      }}
                      className={`px-4 py-2.5 text-base border transition-colors cursor-pointer ${
                        noRush
                          ? 'bg-[#2d2520] text-[#f5f0eb] border-[#2d2520]'
                          : 'bg-[#f5f0eb] text-[#2d2520] border-[#8b6f5c]/45'
                      }`}
                    >
                      No rush
                    </button>
                    <input
                      type="date"
                      min={todayIso}
                      value={neededBy}
                      onChange={(e) => {
                        setNeededBy(e.target.value);
                        setNoRush(!e.target.value);
                      }}
                      aria-label="Needed by date"
                      className="flex-1 min-w-[170px] bg-[#f5f0eb] border border-[#8b6f5c]/45 focus:border-[#2d2520] px-4 py-2.5 text-base text-[#2d2520] outline-none"
                    />
                  </div>
                </div>

                {/* Contact Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label htmlFor="custom-name" className="block text-sm text-[#2d2520]/85 mb-1.5">
                      Your name *
                    </label>
                    <input
                      id="custom-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Full name"
                      className="w-full bg-[#f5f0eb] border border-[#8b6f5c]/45 focus:border-[#2d2520] px-4 py-3 text-base text-[#2d2520] placeholder:text-[#2d2520]/45 outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="custom-phone" className="block text-sm text-[#2d2520]/85 mb-1.5">
                      WhatsApp number *
                    </label>
                    <input
                      id="custom-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98..."
                      className="w-full bg-[#f5f0eb] border border-[#8b6f5c]/45 focus:border-[#2d2520] px-4 py-3 text-base text-[#2d2520] placeholder:text-[#2d2520]/45 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="custom-email" className="block text-sm text-[#2d2520]/85 mb-1.5">
                    Email <span className="text-[#2d2520]/55">(optional)</span>
                  </label>
                  <input
                    id="custom-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-[#f5f0eb] border border-[#8b6f5c]/45 focus:border-[#2d2520] px-4 py-3 text-base text-[#2d2520] placeholder:text-[#2d2520]/45 outline-none"
                  />
                </div>

                {/* Submit */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-[#A34A38] hover:bg-[#8d3d2d] disabled:opacity-60 text-[#f5f0eb] text-base font-medium py-4 px-8 transition-colors cursor-pointer"
                  >
                    {isSubmitting ? 'Sending your idea...' : 'Send my idea'}
                  </button>
                  <p className="mt-3 text-center text-sm text-[#2d2520]/75">
                    No payment now. We&rsquo;ll send a price first, and you decide.
                  </p>
                </div>
              </form>
            )}
          </div>
        </section>

        {/* ── 3. How It Works (numbered sequence) ────────────────────── */}
        <section className="max-w-3xl mx-auto px-5 sm:px-8 py-12 border-t border-[#8b6f5c]/30">
          <h2 className="font-serif text-3xl sm:text-4xl font-light text-[#2d2520] mb-8">
            How it works
          </h2>
          <ol className="space-y-6">
            {[
              {
                num: '1',
                title: 'We reply within 2 days',
                text: 'The two of us read every note and photo you send, then message you on WhatsApp.',
              },
              {
                num: '2',
                title: 'We agree the design and price together',
                text: 'We talk through colours, sizing, materials, and timeline until everything feels right.',
              },
              {
                num: '3',
                title: 'We make it by hand',
                text: 'Once you give the go-ahead, we craft your piece in our studio and share updates along the way.',
              },
            ].map((step) => (
              <li key={step.num} className="flex gap-5 items-baseline">
                <span className="font-serif text-3xl text-[#8b6f5c] shrink-0 w-7">
                  {step.num}
                </span>
                <div>
                  <h3 className="font-serif text-2xl font-normal text-[#2d2520]">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-base text-[#2d2520]/80 leading-relaxed">
                    {step.text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* ── 4. Five FAQs (placeholders — no invented policies) ────── */}
        <section className="max-w-3xl mx-auto px-5 sm:px-8 py-12 border-t border-[#8b6f5c]/30">
          <h2 className="font-serif text-3xl sm:text-4xl font-light text-[#2d2520] mb-6">
            Common questions
          </h2>
          <div className="divide-y divide-[#8b6f5c]/30 border-t border-b border-[#8b6f5c]/30">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={faq.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="font-serif text-xl sm:text-2xl font-normal text-[#2d2520]">
                      {faq.q}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-5 h-5 text-[#8b6f5c] shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-[#8b6f5c] shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <p className="pb-5 text-base text-[#2d2520]/75 leading-relaxed">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* ── 5. Logged-in Customer Past Requests ─────────────────────── */}
        {isAuthenticated && (
          <section
            id="your-requests"
            className="max-w-3xl mx-auto px-5 sm:px-8 py-12 border-t border-[#8b6f5c]/30 scroll-mt-24"
          >
            <h2 className="font-serif text-3xl font-light text-[#2d2520] mb-6">
              Your requests
            </h2>
            {loadingMine ? (
              <p className="text-base text-[#2d2520]/70">Loading your requests...</p>
            ) : myCommissions.length === 0 ? (
              <p className="text-base text-[#2d2520]/70">
                You haven&rsquo;t sent any custom requests yet.
              </p>
            ) : (
              <div className="divide-y divide-[#8b6f5c]/30 border-t border-b border-[#8b6f5c]/30">
                {myCommissions.map((item) => {
                  const meta = COMMISSION_STATUS_META[item.status] || {
                    label: item.status,
                    badgeVariant: 'info' as const,
                  };
                  const statusTone =
                    meta.badgeVariant === 'error'
                      ? 'bg-[#fbeee9] text-[#A34A38] border-[#A34A38]/40'
                      : meta.badgeVariant === 'warning'
                        ? 'bg-[#fdf6e7] text-[#8b6220] border-[#8b6220]/35'
                        : meta.badgeVariant === 'gold'
                          ? 'bg-[#f4ebd9] text-[#6b4f2d] border-[#8b6f5c]/45'
                          : 'bg-[#ede6de] text-[#2d2520] border-[#8b6f5c]/40';
                  const heading = item.interest
                    ? item.interest
                    : item.serviceTypeLabel || getServiceTypeLabel(item.serviceType);
                  const isExpanded = selectedPast?.id === item.id;

                  return (
                    <div key={item.id} className="py-5">
                      <button
                        type="button"
                        onClick={() => setSelectedPast(isExpanded ? null : item)}
                        className="w-full text-left flex flex-wrap items-center justify-between gap-3 cursor-pointer"
                      >
                        <div>
                          <span className="text-xs tracking-[0.15em] uppercase text-[#8b6f5c] block">
                            {item.referenceNumber} · {formatShortDate(item.createdAt)}
                          </span>
                          <span className="font-serif text-2xl text-[#2d2520]">
                            {heading}
                          </span>
                        </div>
                        <span className={`text-xs px-3 py-1 border ${statusTone}`}>
                          {meta.label}
                        </span>
                      </button>

                      {isExpanded && (
                        <div className="mt-4 space-y-3 text-base text-[#2d2520]/85">
                          {item.description && (
                            <p className="leading-relaxed">{item.description}</p>
                          )}
                          {item.desiredCompletionDate && (
                            <p className="text-sm text-[#2d2520]/70">
                              Needed by: {formatShortDate(item.desiredCompletionDate)}
                            </p>
                          )}
                          {!item.interest && (
                            <p className="text-sm text-[#2d2520]/70">
                              {item.fulfilmentMethodLabel ||
                                getFulfilmentLabel(item.fulfilmentMethod)}
                              {item.garmentType ? ` · ${item.garmentType}` : ''}
                              {item.textileItemType ? ` · ${item.textileItemType}` : ''}
                            </p>
                          )}
                          {item.referenceImages && item.referenceImages.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {item.referenceImages.map((img, i) => (
                                <a
                                  key={`${item.id}-img-${i}`}
                                  href={img.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="w-16 h-16 overflow-hidden bg-[#ede6de] block"
                                >
                                  <img
                                    src={img.url}
                                    alt={`Reference ${i + 1}`}
                                    className="w-full h-full object-cover"
                                  />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ── 6. Quiet Closing Line ──────────────────────────────────── */}
        <section className="max-w-3xl mx-auto px-5 sm:px-8 pt-8 pb-20 border-t border-[#8b6f5c]/30 text-center">
          <p className="text-base text-[#2d2520]/80">
            Prefer to talk it through first?{' '}
            <a
              href={buildWhatsAppUrl(
                "Hi TwoThreads, I have a quick question about a custom order.",
                studioWhatsApp
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#A34A38] underline underline-offset-4 hover:text-[#8d3d2d] font-medium"
            >
              Message us on WhatsApp
            </a>
            .
          </p>
        </section>
      </div>
    </PageContainer>
  );
}
