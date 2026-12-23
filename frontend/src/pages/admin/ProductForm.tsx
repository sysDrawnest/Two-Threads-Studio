import React, { useState, useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Save,
  Image as ImageIcon,
  Package,
  BarChart2,
  Sparkles,
  Plus,
  Check,
  X,
  ChevronRight,
  ChevronLeft,
  Globe,
  Upload,
  Trash2,
  Truck,
  FolderTree,
  DollarSign,
  Layers,
  CheckCircle2,
  SlidersHorizontal,
  RefreshCw,
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import {
  CatalogDepartment,
  CustomizationOptionConfig,
  Product,
  ProductCustomizationConfig,
  ProductStatus,
  ProductType,
  ProductVariant,
} from '../../types/product';
import {
  CATALOG_DEPARTMENTS,
  DEPARTMENT_LABEL_MAP,
  PRODUCT_TYPE_LIST,
  PRODUCT_TYPE_TEMPLATES,
  getMergedFieldsForProduct,
  inferProductTypeKey,
  normalizeDepartmentKey,
  toDbDepartment,
} from '../../config/catalogTaxonomy';
import { AdminSkeleton } from '../../components/admin/ui';
import toast from 'react-hot-toast';

const WIZARD_STEPS = [
  { id: 1, title: 'Basic Info', icon: Package, desc: 'Name, SKU & Story' },
  { id: 2, title: 'Catalogue', icon: FolderTree, desc: 'Department & Category' },
  { id: 3, title: 'Pricing & Stock', icon: DollarSign, desc: 'Price, Cost & Stock' },
  { id: 4, title: 'Images', icon: ImageIcon, desc: 'Gallery Media' },
  { id: 5, title: 'Variants', icon: Layers, desc: 'Sizes, Colours & Options' },
  { id: 6, title: 'Specifications', icon: SlidersHorizontal, desc: 'Category Attributes' },
  { id: 7, title: 'Customisation', icon: Sparkles, desc: 'Optional Personalisation' },
  { id: 8, title: 'Shipping', icon: Truck, desc: 'Weight & Dimensions' },
  { id: 9, title: 'SEO & Publish', icon: CheckCircle2, desc: 'Meta & Visibility' },
];

export const ProductForm: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [currentStep, setCurrentStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(isEdit);
  const [uploadStatus, setUploadStatus] = useState<{ configured: boolean; provider: string }>({
    configured: true,
    provider: 'local',
  });
  const [isUploading, setIsUploading] = useState(false);

  // Quick Category Modal state
  const [isQuickCatOpen, setIsQuickCatOpen] = useState(false);
  const [quickCatName, setQuickCatName] = useState('');
  const [quickCatDesc, setQuickCatDesc] = useState('');
  const [quickCatDept, setQuickCatDept] = useState<CatalogDepartment>(CatalogDepartment.OTHER);
  const [quickCatTypeHint, setQuickCatTypeHint] = useState<string>('GENERAL');
  const [isCreatingCat, setIsCreatingCat] = useState(false);

  // Custom Spec Adder
  const [customAttrKey, setCustomAttrKey] = useState('');
  const [customAttrVal, setCustomAttrVal] = useState('');

  // Variant Quick Matrix Generator
  const [axisName1, setAxisName1] = useState('Size');
  const [axisValues1, setAxisValues1] = useState('S, M, L');
  const [axisName2, setAxisName2] = useState('');
  const [axisValues2, setAxisValues2] = useState('');

  const [lastAutoSave, setLastAutoSave] = useState<Date | null>(null);

  const [product, setProduct] = useState<Partial<Product>>({
    name: '',
    shortDescription: '',
    description: '',
    status: ProductStatus.DRAFT,
    type: ProductType.PHYSICAL,
    department: undefined,
    productType: undefined,
    attributes: {},
    isCustomizable: false,
    isPersonalizable: false,
    allowGiftWrap: true,
    customizationConfig: {
      enabled: false,
      allowGiftWrap: true,
      options: [],
    },
    price: undefined,
    comparePrice: undefined,
    costPrice: undefined,
    stockQuantity: 0,
    lowStockThreshold: 5,
    trackInventory: true,
    allowBackorders: false,
    sku: '',
    barcode: '',
    categoryId: '',
    collectionId: '',
    origin: '',
    careInstructions: '',
    estimatedTime: '',
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: false,
    isHandmade: true,
    isSustainable: true,
    isEcoFriendly: false,
    allowCod: true,
    isFreeShipping: false,
    isFragile: false,
    whatsIncluded: '',
    materialsIncluded: [],
    materials: [],
    searchKeywords: [],
    seoTitle: '',
    seoDescription: '',
    seoKeywords: '',
    ogImageUrl: '',
    canonicalUrl: '',
    weight: undefined,
    dimensions: { length: 10, width: 10, height: 5, unit: 'cm' },
    hsnCode: '',
    gstPercent: 18,
    shippingClass: 'STANDARD',
  });

  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [galleryImages, setGalleryImages] = useState<Array<{ url: string; isPrimary: boolean }>>([]);

  // Fetch ALL admin categories via React Query (always fresh!)
  const { data: catResponse, refetch: refetchCategories } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => adminService.listCategoriesAdmin(),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const allCategories: any[] = useMemo(() => {
    const list = catResponse?.categories || (Array.isArray(catResponse) ? catResponse : []);
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [catResponse]);

  // Offer active categories for selection, while still retaining an already-assigned inactive category during Edit
  const selectableCategories = useMemo(
    () =>
      allCategories.filter(
        (c) => c.isActive !== false || (isEdit && c.id === product.categoryId)
      ),
    [allCategories, isEdit, product.categoryId]
  );

  // Department-filtered categories (strictly match canonical department so MEN/WOMEN/HOME_LIVING/CRAFT_DIY/ART stay separate)
  const filteredCategoryOptions = useMemo(() => {
    if (!product.department) return selectableCategories;
    const normDept = normalizeDepartmentKey(product.department);
    const deptMatches = selectableCategories.filter(
      (c) => normalizeDepartmentKey(c.department) === normDept
    );
    const others = selectableCategories.filter(
      (c) => normalizeDepartmentKey(c.department) !== normDept
    );
    return deptMatches.length > 0 ? [...deptMatches, ...others] : selectableCategories;
  }, [selectableCategories, product.department]);

  const { data: colResponse } = useQuery({
    queryKey: ['admin-collections'],
    queryFn: () => adminService.listCollectionsAdmin(),
    staleTime: 60 * 1000,
  });
  const collectionsList: any[] = colResponse?.collections || (Array.isArray(colResponse) ? colResponse : []);

  useEffect(() => {
    adminService
      .getUploadStatus()
      .then((res) => {
        if (res?.data) setUploadStatus(res.data);
      })
      .catch(() => {});

    if (isEdit && id) {
      adminService
        .getProduct(id)
        .then((res) => {
          const prodData = res.product || res.data || res;
          const loadedCustEnabled = Boolean(
            prodData.customizationConfig?.enabled ||
              prodData.isCustomizable ||
              prodData.isPersonalizable
          );
          setProduct({
            ...prodData,
            department: prodData.department || prodData.category?.department || undefined,
            productType:
              prodData.productType ||
              prodData.category?.productTypeHint ||
              inferProductTypeKey(prodData.category, prodData.productType),
            attributes:
              prodData.attributes && typeof prodData.attributes === 'object'
                ? prodData.attributes
                : {},
            customizationConfig: prodData.customizationConfig
              ? prodData.customizationConfig
              : {
                  enabled: loadedCustEnabled,
                  allowGiftWrap: prodData.allowGiftWrap !== false,
                  options: [],
                },
          });
          setVariants(
            Array.isArray(prodData.variants)
              ? prodData.variants.map((v: any) => ({
                  id: v.id,
                  name: v.name,
                  value: v.value,
                  options: v.options || null,
                  sku: v.sku || '',
                  priceAdjustment: Number(v.priceAdjustment || 0),
                  stockQuantity: Number(v.stockQuantity || 0),
                  isActive: v.isActive !== false,
                }))
              : []
          );
          if (prodData.images && prodData.images.length > 0) {
            setGalleryImages(
              prodData.images.map((img: any) => ({
                url: img.url,
                isPrimary: Boolean(img.isPrimary),
              }))
            );
          } else if (prodData.ogImageUrl) {
            setGalleryImages([{ url: prodData.ogImageUrl, isPrimary: true }]);
          }
          setIsLoading(false);
        })
        .catch((err) => {
          console.error('Failed to load product', err);
          toast.error('Failed to load product details');
          setIsLoading(false);
        });
    } else {
      const savedDraft = localStorage.getItem('tts_product_draft');
      if (savedDraft) {
        try {
          const parsed = JSON.parse(savedDraft);
          if (parsed && parsed.name) {
            toast(
              (t) => (
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium">Restored draft for "{parsed.name}"</span>
                  <button
                    type="button"
                    onClick={() => {
                      setProduct(parsed);
                      if (parsed.galleryImages) setGalleryImages(parsed.galleryImages);
                      if (parsed.variants) setVariants(parsed.variants);
                      toast.dismiss(t.id);
                    }}
                    className="px-2 py-1 rounded bg-[#4e3c30] text-white text-xs font-bold"
                  >
                    Load
                  </button>
                </div>
              ),
              { duration: 6000 }
            );
          }
        } catch {}
      }
    }
  }, [id, isEdit]);

  // Auto-save draft every 30s
  useEffect(() => {
    if (isEdit) return;
    const interval = setInterval(() => {
      if (product.name || product.description || product.price) {
        localStorage.setItem(
          'tts_product_draft',
          JSON.stringify({ ...product, galleryImages, variants })
        );
        setLastAutoSave(new Date());
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [product, galleryImages, variants, isEdit]);

  const selectedCategory = useMemo(
    () => allCategories.find((c) => c.id === product.categoryId) || null,
    [allCategories, product.categoryId]
  );

  const effectiveTypeKey = useMemo(
    () => inferProductTypeKey(selectedCategory, product.productType),
    [selectedCategory, product.productType]
  );

  const activeTemplate = PRODUCT_TYPE_TEMPLATES[effectiveTypeKey] || PRODUCT_TYPE_TEMPLATES.GENERAL;

  const attributeFields = useMemo(
    () => getMergedFieldsForProduct(selectedCategory, product.productType),
    [selectedCategory, product.productType]
  );

  const customAttributeEntries = useMemo(() => {
    const schemaKeys = new Set(attributeFields.map((f) => f.key));
    const attrs = product.attributes || {};
    return Object.entries(attrs).filter(
      ([k, v]) => !schemaKeys.has(k) && v !== undefined && v !== null && v !== ''
    );
  }, [attributeFields, product.attributes]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target as HTMLInputElement;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setProduct((prev) => ({ ...prev, [name]: checked }));
    } else if (type === 'number') {
      setProduct((prev) => ({ ...prev, [name]: value === '' ? undefined : Number(value) }));
    } else {
      setProduct((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleCategoryChange = (newCatId: string) => {
    const cat = allCategories.find((c) => c.id === newCatId);
    const inferredType = inferProductTypeKey(cat, cat?.productTypeHint);
    setProduct((prev) => ({
      ...prev,
      categoryId: newCatId,
      department: cat?.department || prev.department,
      productType: cat?.productTypeHint || inferredType,
    }));
  };

  const handleAttributeChange = (key: string, value: any) => {
    setProduct((prev) => ({
      ...prev,
      attributes: {
        ...(prev.attributes || {}),
        [key]: value,
      },
    }));
  };

  const handleAddCustomAttribute = () => {
    const label = customAttrKey.trim();
    const val = customAttrVal.trim();
    if (!label || !val) return;
    const key = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    handleAttributeChange(key || label, val);
    setCustomAttrKey('');
    setCustomAttrVal('');
  };

  const handleRemoveAttribute = (key: string) => {
    setProduct((prev) => {
      const copy = { ...(prev.attributes || {}) };
      delete copy[key];
      return { ...prev, attributes: copy };
    });
  };

  // Variants Helpers
  const addEmptyVariant = () => {
    setVariants((prev) => [
      ...prev,
      {
        name: activeTemplate.suggestedVariantAxes[0]?.name || 'Size',
        value: '',
        sku: '',
        priceAdjustment: 0,
        stockQuantity: 10,
        isActive: true,
      },
    ]);
  };

  const generateVariantMatrix = () => {
    const vals1 = axisValues1
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const vals2 = axisValues2
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (!axisName1.trim() || vals1.length === 0) {
      toast.error('Enter at least one option name and comma-separated values.');
      return;
    }

    const generated: ProductVariant[] = [];
    const baseSku = (product.sku || product.name || 'SKU')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .slice(0, 12);

    if (axisName2.trim() && vals2.length > 0) {
      for (const v1 of vals1) {
        for (const v2 of vals2) {
          generated.push({
            name: `${axisName1.trim()} / ${axisName2.trim()}`,
            value: `${v1} / ${v2}`,
            options: { [axisName1.trim()]: v1, [axisName2.trim()]: v2 },
            sku: `${baseSku}-${v1.toUpperCase().replace(/[^A-Z0-9]/g, '')}-${v2.toUpperCase().replace(/[^A-Z0-9]/g, '')}`,
            priceAdjustment: 0,
            stockQuantity: Number(product.stockQuantity || 10),
            isActive: true,
          });
        }
      }
    } else {
      for (const v1 of vals1) {
        generated.push({
          name: axisName1.trim(),
          value: v1,
          options: { [axisName1.trim()]: v1 },
          sku: `${baseSku}-${v1.toUpperCase().replace(/[^A-Z0-9]/g, '')}`,
          priceAdjustment: 0,
          stockQuantity: Number(product.stockQuantity || 10),
          isActive: true,
        });
      }
    }

    setVariants((prev) => {
      const existingValues = new Set(prev.map((p) => `${p.name}::${p.value}`.toLowerCase()));
      const fresh = generated.filter(
        (g) => !existingValues.has(`${g.name}::${g.value}`.toLowerCase())
      );
      return [...prev, ...fresh];
    });
    toast.success(`Generated ${generated.length} variant(s)`);
  };

  // Customisation Config Helpers
  const customizationConfig: ProductCustomizationConfig = product.customizationConfig || {
    enabled: false,
    allowGiftWrap: true,
    options: [],
  };
  const isCustomEnabled = Boolean(
    customizationConfig.enabled || product.isCustomizable || product.isPersonalizable
  );

  const setCustomizationEnabled = (enabled: boolean) => {
    setProduct((prev) => ({
      ...prev,
      isCustomizable: enabled,
      isPersonalizable: enabled ? prev.isPersonalizable : false,
      customizationConfig: {
        enabled,
        allowGiftWrap: prev.allowGiftWrap !== false,
        options: prev.customizationConfig?.options || [],
      },
    }));
  };

  const addCustomizationOption = (preset?: Partial<CustomizationOptionConfig>) => {
    const label = preset?.label || 'Custom Embroidery Text / Note';
    const id =
      preset?.id ||
      `opt_${label.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 20)}_${Date.now().toString(36)}`;
    const nextOption: CustomizationOptionConfig = {
      id,
      label,
      type: preset?.type || 'text',
      price: preset?.price ?? 350,
      required: preset?.required ?? false,
      maxLength: preset?.maxLength ?? 25,
      placeholder: preset?.placeholder || 'Enter preference...',
      choices: preset?.choices,
    };

    setProduct((prev) => {
      const existingOpts = prev.customizationConfig?.options || [];
      return {
        ...prev,
        isCustomizable: true,
        customizationConfig: {
          enabled: true,
          allowGiftWrap: prev.allowGiftWrap !== false,
          options: [...existingOpts, nextOption],
        },
      };
    });
  };

  const updateCustomizationOption = (index: number, patch: Partial<CustomizationOptionConfig>) => {
    setProduct((prev) => {
      const opts = [...(prev.customizationConfig?.options || [])];
      opts[index] = { ...opts[index], ...patch };
      return {
        ...prev,
        customizationConfig: {
          enabled: true,
          allowGiftWrap: prev.allowGiftWrap !== false,
          options: opts,
        },
      };
    });
  };

  const removeCustomizationOption = (index: number) => {
    setProduct((prev) => {
      const opts = (prev.customizationConfig?.options || []).filter((_, i) => i !== index);
      return {
        ...prev,
        customizationConfig: {
          ...prev.customizationConfig,
          enabled: Boolean(prev.customizationConfig?.enabled ?? true),
          allowGiftWrap: prev.allowGiftWrap !== false,
          options: opts,
        },
      };
    });
  };

  const moveCustomizationOption = (index: number, direction: -1 | 1) => {
    setProduct((prev) => {
      const opts = [...(prev.customizationConfig?.options || [])];
      const target = index + direction;
      if (target < 0 || target >= opts.length) return prev;
      const [moved] = opts.splice(index, 1);
      opts.splice(target, 0, moved);
      return {
        ...prev,
        customizationConfig: {
          ...prev.customizationConfig,
          enabled: Boolean(prev.customizationConfig?.enabled ?? true),
          allowGiftWrap: prev.allowGiftWrap !== false,
          options: opts.map((o, i) => ({ ...o, sortOrder: i })),
        },
      };
    });
  };

  const updateSpecialRequestConfig = (patch: Record<string, any>) => {
    setProduct((prev) => ({
      ...prev,
      customizationConfig: {
        ...prev.customizationConfig,
        enabled: Boolean(prev.customizationConfig?.enabled ?? false),
        allowGiftWrap: prev.allowGiftWrap !== false,
        options: prev.customizationConfig?.options || [],
        specialRequest: {
          enabled: Boolean(prev.customizationConfig?.specialRequest?.enabled ?? false),
          heading: prev.customizationConfig?.specialRequest?.heading || 'Have a special request?',
          description:
            prev.customizationConfig?.specialRequest?.description ||
            'Tell us what you would like to customise. Our studio will review your request and confirm feasibility before proceeding.',
          placeholder:
            prev.customizationConfig?.specialRequest?.placeholder ||
            'Describe your special request here...',
          required: Boolean(prev.customizationConfig?.specialRequest?.required ?? false),
          maxLength: prev.customizationConfig?.specialRequest?.maxLength || 500,
          ...patch,
        },
      },
    }));
  };

  // Image Upload
  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    try {
      const res = await adminService.uploadMultipleImages(Array.from(files));
      const uploadedResults = res?.data?.images || res?.images || [res?.data || res];
      const newImages = uploadedResults.map((item: any, idx: number) => ({
        url: item.url || item.filename,
        isPrimary: galleryImages.length === 0 && idx === 0,
      }));
      setGalleryImages((prev) => [...prev, ...newImages]);
      if (!product.ogImageUrl && newImages[0]?.url) {
        setProduct((prev) => ({ ...prev, ogImageUrl: newImages[0].url }));
      }
      toast.success(`${newImages.length} image(s) uploaded`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Image upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddImageUrl = (url: string) => {
    if (!url.trim()) return;
    const isFirst = galleryImages.length === 0;
    setGalleryImages((prev) => [...prev, { url: url.trim(), isPrimary: isFirst }]);
    if (isFirst) setProduct((prev) => ({ ...prev, ogImageUrl: url.trim() }));
    toast.success('Image URL added');
  };

  const handleRemoveImage = (index: number) => {
    setGalleryImages((prev) => {
      const updated = prev.filter((_, i) => i !== index);
      if (updated.length > 0 && !updated.some((img) => img.isPrimary)) {
        updated[0].isPrimary = true;
        setProduct((p) => ({ ...p, ogImageUrl: updated[0].url }));
      }
      return updated;
    });
  };

  const handleSetPrimaryImage = (index: number) => {
    setGalleryImages((prev) => prev.map((img, i) => ({ ...img, isPrimary: i === index })));
    setProduct((prev) => ({ ...prev, ogImageUrl: galleryImages[index].url }));
  };

  const handleMoveImage = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= galleryImages.length || fromIndex === toIndex) return;
    setGalleryImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next.map((img, i) => ({ ...img, sortOrder: i }));
    });
  };

  // Quick Category Creation (fixed response unwrap + React Query invalidation)
  const handleQuickCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCatName.trim()) return;
    try {
      setIsCreatingCat(true);
      const res = await adminService.createCategory({
        name: quickCatName.trim(),
        description: quickCatDesc.trim() || null,
        department: quickCatDept,
        productTypeHint: quickCatTypeHint || 'GENERAL',
        isActive: true,
      });
      await Promise.all([
        refetchCategories(),
        queryClient.invalidateQueries({ queryKey: ['admin-categories'] }),
        queryClient.invalidateQueries({ queryKey: ['categories'] }),
        queryClient.invalidateQueries({ queryKey: ['adminCategoryOptions'] }),
      ]);
      const createdCat = res?.category || res?.data?.category || res;
      if (createdCat?.id) {
        setProduct((prev) => ({
          ...prev,
          categoryId: createdCat.id,
          department: createdCat.department || quickCatDept,
          productType: createdCat.productTypeHint || quickCatTypeHint,
        }));
      }
      toast.success(`Category "${quickCatName.trim()}" created & selected`);
      setIsQuickCatOpen(false);
      setQuickCatName('');
      setQuickCatDesc('');
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Failed to create category');
    } finally {
      setIsCreatingCat(false);
    }
  };

  // Save / Publish
  const handleSaveProduct = async (statusOverride?: ProductStatus) => {
    if (!product.name?.trim()) {
      toast.error('Product Name is required (Section 1)');
      setCurrentStep(1);
      return;
    }
    if (!product.description?.trim()) {
      toast.error('Product Description is required (Section 1)');
      setCurrentStep(1);
      return;
    }
    if (!product.categoryId) {
      toast.error('Category is required (Section 2)');
      setCurrentStep(2);
      return;
    }
    if (product.price === undefined || product.price === null || Number(product.price) <= 0) {
      toast.error('Valid Selling Price is required (Section 3)');
      setCurrentStep(3);
      return;
    }

    const cleanVariants = variants
      .filter((v) => v.name.trim() && v.value.trim())
      .map((v) => ({
        ...(v.id ? { id: v.id } : {}),
        name: v.name.trim(),
        value: v.value.trim(),
        options: v.options || null,
        sku: v.sku?.trim() || null,
        priceAdjustment: Number(v.priceAdjustment || 0),
        stockQuantity: Math.max(0, Math.floor(Number(v.stockQuantity || 0))),
        isActive: v.isActive !== false,
      }));

    setIsSaving(true);
    try {
      const cleanUrl = (val?: string | null) => (val && val.trim() !== '' ? val.trim() : undefined);
      const num = (val: any) =>
        val !== undefined && val !== null && val !== '' && !isNaN(Number(val))
          ? Number(val)
          : undefined;

      // Clean empty attributes
      const cleanedAttrs: Record<string, any> = {};
      Object.entries(product.attributes || {}).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') cleanedAttrs[k] = v;
      });

      const finalCustomConfig: ProductCustomizationConfig = isCustomEnabled
        ? {
            enabled: true,
            allowGiftWrap: product.allowGiftWrap !== false,
            options: (customizationConfig.options || []).filter((o) => o.label.trim()),
          }
        : {
            enabled: false,
            allowGiftWrap: false,
            options: [],
          };

      const payload: any = {
        name: product.name.trim(),
        shortDescription: product.shortDescription?.trim() || undefined,
        description: product.description.trim(),
        sku: product.sku?.trim() || undefined,
        barcode: product.barcode?.trim() || undefined,
        origin: product.origin?.trim() || undefined,
        careInstructions: product.careInstructions?.trim() || undefined,
    estimatedTime: product.estimatedTime?.trim() || undefined,
        whatsIncluded: product.whatsIncluded?.trim() || undefined,
        materialsIncluded: product.whatsIncluded?.trim()
          ? product.whatsIncluded
              .split(/\r?\n/)
              .map((s) => s.trim().replace(/^[-•*]\s*/, ''))
              .filter(Boolean)
          : Array.isArray(product.materialsIncluded)
            ? product.materialsIncluded
            : [],

        categoryId: product.categoryId,
        collectionId: product.collectionId?.trim()
          ? product.collectionId.trim()
          : isEdit
            ? null
            : undefined,
        department: product.department || selectedCategory?.department || CatalogDepartment.OTHER,
        productType: product.productType || effectiveTypeKey,
        attributes: cleanedAttrs,

        status: statusOverride || product.status || ProductStatus.DRAFT,
        price: num(product.price),
        comparePrice: num(product.comparePrice),
        costPrice: num(product.costPrice),
        stockQuantity: num(product.stockQuantity) ?? 0,
        lowStockThreshold: num(product.lowStockThreshold) ?? 5,
        trackInventory: Boolean(product.trackInventory ?? true),
        allowBackorders: Boolean(product.allowBackorders),

        variants: cleanVariants,

        isCustomizable: isCustomEnabled,
        isPersonalizable: Boolean(isCustomEnabled && product.isPersonalizable),
        allowGiftWrap: isCustomEnabled ? Boolean(product.allowGiftWrap !== false) : Boolean(product.allowGiftWrap),
        customizationConfig: finalCustomConfig,

        isFeatured: Boolean(product.isFeatured),
        isBestSeller: Boolean(product.isBestSeller),
        isNewArrival: Boolean(product.isNewArrival),
        isHandmade: Boolean(product.isHandmade ?? true),
        isSustainable: Boolean(product.isSustainable ?? true),

        weight: num(product.weight),
        dimensions: product.dimensions
          ? {
              length: Number(product.dimensions.length || 0),
              width: Number(product.dimensions.width || 0),
              height: Number(product.dimensions.height || 0),
              unit: product.dimensions.unit || 'cm',
            }
          : undefined,
        gstPercent: num(product.gstPercent),
        hsnCode: product.hsnCode?.trim() || undefined,
        allowCod: Boolean(product.allowCod ?? true),
        isFreeShipping: Boolean(product.isFreeShipping),
        isFragile: Boolean(product.isFragile),

        seoTitle: product.seoTitle?.trim() || undefined,
        seoDescription: product.seoDescription?.trim() || undefined,
        seoKeywords: product.seoKeywords?.trim() || undefined,
        canonicalUrl: cleanUrl(product.canonicalUrl),
        ogImageUrl: cleanUrl(
          galleryImages.find((g) => g.isPrimary)?.url ||
            galleryImages[0]?.url ||
            product.ogImageUrl
        ),
        images: galleryImages.map((g, idx) => ({
          url: g.url,
          isPrimary: Boolean(g.isPrimary),
          sortOrder: idx,
        })),
      };

      if (isEdit && id) {
        await adminService.updateProduct(id, payload);
        toast.success('Product updated successfully');
      } else {
        await adminService.createProduct(payload);
        localStorage.removeItem('tts_product_draft');
        toast.success('Product created successfully');
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-products'] }),
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        queryClient.invalidateQueries({ queryKey: ['homepage'] }),
      ]);
      navigate('/admin/products');
    } catch (err: any) {
      console.error('Failed to save product', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to save product');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6 p-6">
        <AdminSkeleton className="h-14 w-full" />
        <AdminSkeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-24 text-[#2d2520] dark:text-[#e2deda]">
      {/* Sticky Top Header */}
      <div className="sticky top-0 z-30 bg-[#faf6f0]/95 dark:bg-[#1a1613]/95 backdrop-blur-md border-b border-[#c8b5aa]/40 dark:border-[#3d332b] py-3 px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <Link to="/admin/products" className="p-2 rounded-md hover:bg-[#ebe2d8] text-[#5c4a3e]">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif text-xl font-semibold text-[#1f1610] dark:text-white">
                {isEdit ? 'Edit Product' : 'Add New Product'}
              </h1>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded uppercase tracking-wider bg-[#8c6b3e]/10 text-[#8c6b3e]">
                {product.status || 'DRAFT'}
              </span>
            </div>
            <p className="text-xs text-[#786455]">
              Section {currentStep} of {WIZARD_STEPS.length}:{' '}
              <strong>{WIZARD_STEPS[currentStep - 1].title}</strong>
              {selectedCategory && (
                <span className="ml-2 text-[#8b6f5c]">
                  &bull; {DEPARTMENT_LABEL_MAP[product.department || selectedCategory.department]} /{' '}
                  {selectedCategory.name}
                </span>
              )}
              {lastAutoSave && (
                <span className="ml-2 text-[11px] text-[#2e7d32]">
                  &bull; Draft saved {lastAutoSave.toLocaleTimeString()}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleSaveProduct(ProductStatus.DRAFT)}
            disabled={isSaving}
            className="px-3.5 py-2 text-xs font-medium rounded-md border border-[#c8b5aa]/60 text-[#5c4a3e] hover:bg-[#ebe2d8]"
          >
            Save Draft
          </button>
          <button
            type="button"
            onClick={() => handleSaveProduct(ProductStatus.ACTIVE)}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#4e3c30] text-white hover:bg-[#3d2e24] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {isSaving ? 'Saving...' : isEdit ? 'Update & Publish' : 'Publish Product'}
          </button>
        </div>
      </div>

      {/* 9-Section Navigation Stepper */}
      <div className="rounded-xl border border-[#c8b5aa]/50 bg-white dark:bg-[#211c18] p-3 shadow-xs overflow-x-auto scrollbar-none">
        <div className="flex items-center justify-between min-w-[900px] gap-1.5">
          {WIZARD_STEPS.map((step) => {
            const Icon = step.icon;
            const isCurrent = step.id === currentStep;
            const isCompleted = step.id < currentStep;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setCurrentStep(step.id)}
                className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-all flex-1 text-center ${
                  isCurrent
                    ? 'bg-[#fef8f3] dark:bg-[#28211b] border border-[#8c6b3e]/50'
                    : isCompleted
                      ? 'hover:bg-[#f5eeea]'
                      : 'opacity-70 hover:opacity-100'
                }`}
              >
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                    isCurrent
                      ? 'bg-[#4e3c30] text-white'
                      : isCompleted
                        ? 'bg-[#2e7d32] text-white'
                        : 'bg-[#ebeeef] text-[#5c4a3e]'
                  }`}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
                </div>
                <span className="text-[11px] font-medium line-clamp-1">{step.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section Card */}
      <div className="rounded-xl border border-[#c8b5aa]/50 bg-white dark:bg-[#211c18] p-6 shadow-xs min-h-[460px]">
        <AnimatePresence mode="wait">
          {/* SECTION 1: BASIC INFORMATION */}
          {currentStep === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-5">
              <div className="border-b border-[#c8b5aa]/30 pb-3">
                <h2 className="font-serif text-lg font-medium">Section 1 — Basic Information</h2>
                <p className="text-xs text-[#786455]">Core product name, SKU, description, origin, and care details</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    Product Name <span className="text-[#c62828]">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={product.name || ''}
                    onChange={handleChange}
                    placeholder="e.g. Linen Mandarin Collar Shirt / Kutch Lippan Mirror Art"
                    className="w-full rounded-md border border-[#c8b5aa] bg-transparent px-3.5 py-2 text-sm outline-none focus:border-[#4e3c30]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    SKU Code (Optional)
                  </label>
                  <input
                    type="text"
                    name="sku"
                    value={product.sku || ''}
                    onChange={handleChange}
                    placeholder="e.g. MEN-SHIRT-001"
                    className="w-full rounded-md border border-[#c8b5aa] bg-transparent px-3.5 py-2 text-sm font-mono outline-none focus:border-[#4e3c30]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                  Short Description / Subtitle
                </label>
                <input
                  type="text"
                  name="shortDescription"
                  value={product.shortDescription || ''}
                  onChange={handleChange}
                  placeholder="Concise one-line overview shown below the title or on product cards"
                  className="w-full rounded-md border border-[#c8b5aa] bg-transparent px-3.5 py-2 text-sm outline-none focus:border-[#4e3c30]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                  Full Description <span className="text-[#c62828]">*</span>
                </label>
                <textarea
                  name="description"
                  value={product.description || ''}
                  onChange={handleChange}
                  rows={5}
                  placeholder="Describe craftsmanship, materials, silhouette, dimensions, and intended use..."
                  className="w-full rounded-md border border-[#c8b5aa] bg-transparent px-3.5 py-2 text-sm outline-none focus:border-[#4e3c30]"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    Care Instructions
                  </label>
                  <textarea
                    name="careInstructions"
                    value={product.careInstructions || ''}
                    onChange={handleChange}
                    rows={3}
                    placeholder="e.g. Gentle cold hand wash with mild detergent; dry in shade."
                    className="w-full rounded-md border border-[#c8b5aa] bg-transparent px-3.5 py-2 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    Package Contents / What&apos;s Included (One per line, optional)
                  </label>
                  <textarea
                    name="whatsIncluded"
                    value={product.whatsIncluded || ''}
                    onChange={handleChange}
                    rows={3}
                    placeholder="Leave blank if self-contained, or list included pieces/kit items"
                    className="w-full rounded-md border border-[#c8b5aa] bg-transparent px-3.5 py-2 text-sm outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    Craft Timing (Optional)
                  </label>
                  <input
                    type="text"
                    name="estimatedTime"
                    value={product.estimatedTime || ''}
                    onChange={handleChange}
                    placeholder='e.g. "12–16 hours" or "Made to order: 5–7 days"'
                    className="w-full rounded-md border border-[#c8b5aa] bg-transparent px-3.5 py-2 text-sm outline-none"
                  />
                  <p className="text-[11px] text-[#786455] mt-1">
                    Sets customer expectations on handmade pieces. Stored in products.estimatedTime.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* SECTION 2: CATALOGUE CLASSIFICATION */}
          {currentStep === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-6">
              <div className="border-b border-[#c8b5aa]/30 pb-3">
                <h2 className="font-serif text-lg font-medium">Section 2 — Catalogue Classification</h2>
                <p className="text-xs text-[#786455]">
                  Assign Department, Category, and Product Specification Template (drives relevant specs &amp; variant suggestions)
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    Department / Audience
                  </label>
                  <select
                    name="department"
                    value={product.department ? normalizeDepartmentKey(product.department) : ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setProduct((prev: any) => ({
                        ...prev,
                        department: val ? toDbDepartment(val) : '',
                      }));
                    }}
                    className="w-full rounded-md border border-[#c8b5aa] bg-white px-3.5 py-2.5 text-sm outline-none"
                  >
                    <option value="">Auto from Selected Category</option>
                    {CATALOG_DEPARTMENTS.map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30]">
                      Category <span className="text-[#c62828]">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickCatDept((product.department as CatalogDepartment) || CatalogDepartment.OTHER);
                        setQuickCatTypeHint(product.productType || 'GENERAL');
                        setIsQuickCatOpen(true);
                      }}
                      className="text-xs font-medium text-[#8c6b3e] hover:underline flex items-center gap-1"
                    >
                      <Plus className="h-3 w-3" /> Quick Create Category
                    </button>
                  </div>
                  <select
                    name="categoryId"
                    value={product.categoryId || ''}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full rounded-md border border-[#c8b5aa] bg-white px-3.5 py-2.5 text-sm outline-none"
                    required
                  >
                    <option value="">Select Category...</option>
                    {filteredCategoryOptions.map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.parent ? `${c.parent.name} › ` : ''}
                        {c.name} ({DEPARTMENT_LABEL_MAP[c.department] || 'Other'})
                        {c.isActive === false ? ' [Inactive]' : ''}
                      </option>
                    ))}
                  </select>
                  {selectedCategory?.isActive === false && (
                    <p className="text-[11px] text-[#c62828] mt-1">
                      Note: This category is currently inactive on the storefront.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    Product Specification Template
                  </label>
                  <select
                    name="productType"
                    value={product.productType || effectiveTypeKey}
                    onChange={handleChange}
                    className="w-full rounded-md border border-[#c8b5aa] bg-white px-3.5 py-2.5 text-sm outline-none"
                  >
                    {PRODUCT_TYPE_LIST.map((tpl) => (
                      <option key={tpl.key} value={tpl.key}>
                        {tpl.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-[#786455] mt-1">{activeTemplate.description}</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    Curated Collection (Optional)
                  </label>
                  <select
                    name="collectionId"
                    value={product.collectionId || ''}
                    onChange={handleChange}
                    className="w-full rounded-md border border-[#c8b5aa] bg-white px-3.5 py-2.5 text-sm outline-none"
                  >
                    <option value="">— Standalone / No Collection —</option>
                    {collectionsList.map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-lg border border-[#c8b5aa]/40 bg-[#fef8f3] p-4 text-xs text-[#5c4a3e]">
                <strong>Active Form Behaviour:</strong> Selecting <strong>{activeTemplate.label}</strong> loads{' '}
                {attributeFields.length} category-relevant specification fields in Section 6 and{' '}
                {activeTemplate.supportsVariants ? 'enables size/colour variant suggestions' : 'streamlines kit packaging fields'}. No unrelated hoop or course fields will appear.
              </div>
            </motion.div>
          )}

          {/* SECTION 3: PRICING & INVENTORY */}
          {currentStep === 3 && (
            <motion.div key="s3" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-6">
              <div className="border-b border-[#c8b5aa]/30 pb-3">
                <h2 className="font-serif text-lg font-medium">Section 3 — Pricing &amp; Inventory</h2>
                <p className="text-xs text-[#786455]">Selling price, compare-at MRP, internal cost, and stock tracking</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    Selling Price (₹) <span className="text-[#c62828]">*</span>
                  </label>
                  <input
                    type="number"
                    name="price"
                    value={product.price ?? ''}
                    onChange={handleChange}
                    placeholder="2499"
                    step="0.01"
                    className="w-full rounded-md border border-[#c8b5aa] bg-transparent px-3.5 py-2 text-sm font-mono outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    Compare-At Price / MRP (₹)
                  </label>
                  <input
                    type="number"
                    name="comparePrice"
                    value={product.comparePrice ?? ''}
                    onChange={handleChange}
                    placeholder="2999"
                    step="0.01"
                    className="w-full rounded-md border border-[#c8b5aa] bg-transparent px-3.5 py-2 text-sm font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    Cost Price (Admin Only ₹)
                  </label>
                  <input
                    type="number"
                    name="costPrice"
                    value={product.costPrice ?? ''}
                    onChange={handleChange}
                    placeholder="950"
                    step="0.01"
                    className="w-full rounded-md border border-[#c8b5aa] bg-transparent px-3.5 py-2 text-sm font-mono outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#c8b5aa]/30">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    Base Stock Quantity {variants.length > 0 && '(fallback when no variant chosen)'}
                  </label>
                  <input
                    type="number"
                    name="stockQuantity"
                    value={product.stockQuantity ?? 0}
                    onChange={handleChange}
                    min={0}
                    className="w-full rounded-md border border-[#c8b5aa] bg-transparent px-3.5 py-2 text-sm font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    Low Stock Alert Threshold
                  </label>
                  <input
                    type="number"
                    name="lowStockThreshold"
                    value={product.lowStockThreshold ?? 5}
                    onChange={handleChange}
                    min={0}
                    className="w-full rounded-md border border-[#c8b5aa] bg-transparent px-3.5 py-2 text-sm font-mono outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-2">
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input type="checkbox" name="trackInventory" checked={Boolean(product.trackInventory)} onChange={handleChange} className="rounded border-[#c8b5aa]" />
                  Track Stock Automatically
                </label>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input type="checkbox" name="allowBackorders" checked={Boolean(product.allowBackorders)} onChange={handleChange} className="rounded border-[#c8b5aa]" />
                  Allow Backorders when Out of Stock
                </label>
              </div>
            </motion.div>
          )}

          {/* SECTION 4: PRODUCT IMAGES */}
          {currentStep === 4 && (
            <motion.div key="s4" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-6">
              <div className="border-b border-[#c8b5aa]/30 pb-3">
                <h2 className="font-serif text-lg font-medium">Section 4 — Product Images</h2>
                <p className="text-xs text-[#786455]">Upload primary &amp; gallery product images ({uploadStatus.provider === 'cloudinary' ? 'Cloudinary CDN' : 'Local Storage'})</p>
              </div>

              <div className="rounded-lg border border-[#c8b5aa]/50 bg-[#fef8f3] dark:bg-[#211c18] px-4 py-3 text-xs text-[#4e3c30] dark:text-[#d8c9bc] space-y-1">
                <p className="font-semibold">Recommended Image Ratio: 4:5 Portrait (e.g. 1200×1500 px or 1080×1350 px)</p>
                <p className="text-[11px] text-[#786455] dark:text-[#a8998c]">
                  Storefront product cards, shop grids, and product detail pages display images in <strong>4:5</strong> (and <strong>3:4</strong> in collections/wishlist) using cover cropping. Keep the product centered with breathing room around the edges.
                </p>
              </div>

              <div className="border-2 border-dashed border-[#c8b5aa] rounded-xl p-6 text-center hover:bg-[#fef8f3]/50 transition-colors relative">
                <input
                  type="file"
                  multiple
                  accept="image/*,video/mp4,video/webm,video/quicktime"
                  onChange={(e) => handleFileUpload(e.target.files)}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  disabled={isUploading}
                />
                <div className="flex flex-col items-center gap-2">
                  <div className="h-10 w-10 rounded-full bg-[#ebe2d8] flex items-center justify-center text-[#4e3c30]">
                    {isUploading ? <RefreshCw className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
                  </div>
                  <p className="text-xs font-semibold">
                    {isUploading ? 'Uploading Media...' : 'Click or Drag & Drop Product Images or Videos'}
                  </p>
                  <p className="text-[11px] text-[#786455]">
                    Best results: 4:5 portrait (1200×1500 px) · JPG, PNG, WebP, or MP4/WebM/MOV (max 50 MB)
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="Or paste direct image URL..."
                  id="directImageUrl"
                  className="flex-1 rounded-md border border-[#c8b5aa] bg-transparent px-3 py-1.5 text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const input = document.getElementById('directImageUrl') as HTMLInputElement;
                    if (input?.value) {
                      handleAddImageUrl(input.value);
                      input.value = '';
                    }
                  }}
                  className="px-3 py-1.5 text-xs font-medium rounded bg-[#4e3c30] text-white hover:bg-[#3d2e24]"
                >
                  Add Image URL
                </button>
              </div>

              {galleryImages.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {galleryImages.map((img, idx) => (
                    <div
                      key={`${img.url}-${idx}`}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', String(idx))}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const fromIdx = Number(e.dataTransfer.getData('text/plain'));
                        if (!Number.isNaN(fromIdx)) handleMoveImage(fromIdx, idx);
                      }}
                      className={`relative group rounded-lg overflow-hidden border aspect-[4/5] cursor-grab active:cursor-grabbing ${
                        img.isPrimary ? 'border-[#2e7d32] ring-2 ring-[#2e7d32]/30' : 'border-[#c8b5aa]/50'
                      }`}
                    >
                      {/\.(mp4|webm|mov|m4v)(\?|$)/i.test(img.url) || img.url.includes('/video/upload/') ? (
                        <>
                          <video src={img.url} muted playsInline preload="metadata" className="w-full h-full object-cover" />
                          <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-[9px] font-bold tracking-wider uppercase pointer-events-none">
                            VIDEO
                          </span>
                        </>
                      ) : (
                        <img src={img.url} alt={`Product ${idx}`} className="w-full h-full object-cover" />
                      )}
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveImage(idx, idx - 1)}
                            title="Move left"
                            className="px-2 py-1 bg-white/90 text-[#1f1610] text-xs font-bold rounded disabled:opacity-30"
                          >
                            &larr;
                          </button>
                          <span className="text-[10px] font-mono text-white px-1">#{idx + 1}</span>
                          <button
                            type="button"
                            disabled={idx === galleryImages.length - 1}
                            onClick={() => handleMoveImage(idx, idx + 1)}
                            title="Move right"
                            className="px-2 py-1 bg-white/90 text-[#1f1610] text-xs font-bold rounded disabled:opacity-30"
                          >
                            &rarr;
                          </button>
                        </div>
                        {!img.isPrimary && (
                          <button
                            type="button"
                            onClick={() => handleSetPrimaryImage(idx)}
                            className="px-2 py-1 bg-[#2e7d32] text-white text-[10px] font-bold rounded"
                          >
                            Make Primary
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          className="p-1.5 bg-[#c62828] text-white rounded"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {img.isPrimary && (
                        <span className="absolute top-2 left-2 bg-[#2e7d32] text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                          PRIMARY
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* SECTION 5: VARIANTS */}
          {currentStep === 5 && (
            <motion.div key="s5" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-6">
              <div className="border-b border-[#c8b5aa]/30 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif text-lg font-medium">Section 5 — Product Variants</h2>
                  <p className="text-xs text-[#786455]">
                    Configure purchasable sizes, colours, diameters, or finishes with independent stock &amp; price adjustments
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addEmptyVariant}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-[#4e3c30] text-[#4e3c30] hover:bg-[#fef8f3]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Single Variant
                </button>
              </div>

              {/* Quick Generator */}
              <div className="rounded-lg border border-[#c8b5aa]/50 bg-[#fef8f3] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#4e3c30]">
                    Quick Variant Generator (e.g. Size &times; Colour)
                  </span>
                  {activeTemplate.suggestedVariantAxes[0] && (
                    <button
                      type="button"
                      onClick={() => {
                        setAxisName1(activeTemplate.suggestedVariantAxes[0]?.name || 'Size');
                        setAxisValues1((activeTemplate.suggestedVariantAxes[0]?.presets || []).join(', '));
                        if (activeTemplate.suggestedVariantAxes[1]) {
                          setAxisName2(activeTemplate.suggestedVariantAxes[1].name);
                          setAxisValues2(activeTemplate.suggestedVariantAxes[1].presets.slice(0, 2).join(', '));
                        }
                      }}
                      className="text-xs text-[#8b6f5c] underline"
                    >
                      Fill Suggested for {activeTemplate.label}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-end">
                  <div>
                    <label className="block text-[11px] text-[#786455] mb-1">Option 1 Name</label>
                    <input value={axisName1} onChange={(e) => setAxisName1(e.target.value)} placeholder="Size" className="w-full px-2.5 py-1.5 text-xs border border-[#c8b5aa] rounded bg-white" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#786455] mb-1">Values (comma-separated)</label>
                    <input value={axisValues1} onChange={(e) => setAxisValues1(e.target.value)} placeholder="S, M, L, XL" className="w-full px-2.5 py-1.5 text-xs border border-[#c8b5aa] rounded bg-white" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#786455] mb-1">Option 2 Name (Optional)</label>
                    <input value={axisName2} onChange={(e) => setAxisName2(e.target.value)} placeholder="Colour" className="w-full px-2.5 py-1.5 text-xs border border-[#c8b5aa] rounded bg-white" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#786455] mb-1">Option 2 Values</label>
                    <input value={axisValues2} onChange={(e) => setAxisValues2(e.target.value)} placeholder="Ivory, Black" className="w-full px-2.5 py-1.5 text-xs border border-[#c8b5aa] rounded bg-white" />
                  </div>
                  <button
                    type="button"
                    onClick={generateVariantMatrix}
                    className="px-3 py-1.5 text-xs font-medium rounded bg-[#4e3c30] text-white hover:bg-[#3d2e24]"
                  >
                    Generate Rows
                  </button>
                </div>
              </div>

              {variants.length === 0 ? (
                <p className="text-xs italic text-[#786455] text-center py-6 border border-dashed border-[#c8b5aa]/50 rounded-lg">
                  No variants added yet. Single-SKU products do not require variants.
                </p>
              ) : (
                <div className="space-y-2 overflow-x-auto">
                  {variants.map((v, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center p-2.5 rounded border border-[#c8b5aa]/50 bg-[#faf9f7] min-w-[700px]">
                      <input
                        value={v.name}
                        onChange={(e) => setVariants((prev) => prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row)))}
                        placeholder="Option (e.g. Size / Colour)"
                        className="col-span-3 px-2 py-1.5 text-xs border border-[#c8b5aa]/70 rounded bg-white"
                      />
                      <input
                        value={v.value}
                        onChange={(e) => setVariants((prev) => prev.map((row, i) => (i === idx ? { ...row, value: e.target.value } : row)))}
                        placeholder="Value (e.g. M / Ivory)"
                        className="col-span-3 px-2 py-1.5 text-xs border border-[#c8b5aa]/70 rounded bg-white"
                      />
                      <input
                        value={v.sku || ''}
                        onChange={(e) => setVariants((prev) => prev.map((row, i) => (i === idx ? { ...row, sku: e.target.value } : row)))}
                        placeholder="Variant SKU"
                        className="col-span-2 px-2 py-1.5 text-xs font-mono border border-[#c8b5aa]/70 rounded bg-white"
                      />
                      <input
                        type="number"
                        value={v.priceAdjustment}
                        onChange={(e) => setVariants((prev) => prev.map((row, i) => (i === idx ? { ...row, priceAdjustment: Number(e.target.value) } : row)))}
                        placeholder="+₹ Adj"
                        title="Price Adjustment (₹)"
                        className="col-span-1 px-2 py-1.5 text-xs font-mono border border-[#c8b5aa]/70 rounded bg-white"
                      />
                      <input
                        type="number"
                        min={0}
                        value={v.stockQuantity}
                        onChange={(e) => setVariants((prev) => prev.map((row, i) => (i === idx ? { ...row, stockQuantity: Number(e.target.value) } : row)))}
                        placeholder="Stock"
                        title="Stock Quantity"
                        className="col-span-1 px-2 py-1.5 text-xs font-mono border border-[#c8b5aa]/70 rounded bg-white"
                      />
                      <label className="col-span-1 flex items-center gap-1 text-[11px] justify-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={v.isActive}
                          onChange={(e) => setVariants((prev) => prev.map((row, i) => (i === idx ? { ...row, isActive: e.target.checked } : row)))}
                        />
                        Active
                      </label>
                      <button
                        type="button"
                        onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                        className="col-span-1 flex justify-center text-[#c62828] hover:opacity-75"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* SECTION 6: CATEGORY-AWARE PRODUCT SPECIFICATIONS */}
          {currentStep === 6 && (
            <motion.div key="s6" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-6">
              <div className="border-b border-[#c8b5aa]/30 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif text-lg font-medium">
                    Section 6 — Product Specifications ({activeTemplate.label})
                  </h2>
                  <p className="text-xs text-[#786455]">
                    Only specifications relevant to {selectedCategory?.name || activeTemplate.label} are shown below.
                  </p>
                </div>
                <span className="text-[11px] font-mono px-2.5 py-1 rounded bg-[#fef8f3] border border-[#c8b5aa]/50 text-[#4e3c30]">
                  Template: {effectiveTypeKey}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {attributeFields.map((field) => {
                  const val = (product.attributes || {})[field.key];
                  return (
                    <div key={field.key}>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                        {field.label}
                        {field.unit ? ` (${field.unit})` : ''}
                      </label>
                      {field.type === 'select' && field.options && field.options.length > 0 ? (
                        <select
                          value={val || ''}
                          onChange={(e) => handleAttributeChange(field.key, e.target.value)}
                          className="w-full rounded-md border border-[#c8b5aa] bg-white px-3.5 py-2 text-sm outline-none"
                        >
                          <option value="">Select {field.label}...</option>
                          {field.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : field.type === 'boolean' ? (
                        <label className="flex items-center gap-2 text-sm py-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(val)}
                            onChange={(e) => handleAttributeChange(field.key, e.target.checked)}
                          />
                          <span>Yes</span>
                        </label>
                      ) : (
                        <input
                          type={field.type === 'number' ? 'number' : 'text'}
                          value={val ?? ''}
                          onChange={(e) =>
                            handleAttributeChange(
                              field.key,
                              field.type === 'number'
                                ? e.target.value === ''
                                  ? ''
                                  : Number(e.target.value)
                                : e.target.value
                            )
                          }
                          placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}...`}
                          className="w-full rounded-md border border-[#c8b5aa] bg-transparent px-3.5 py-2 text-sm outline-none"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Extra Custom Attributes for Future Flexibility */}
              <div className="pt-4 border-t border-[#c8b5aa]/30 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#4e3c30]">
                  Additional Custom Specifications
                </h3>
                {customAttributeEntries.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {customAttributeEntries.map(([k, v]) => (
                      <div key={k} className="flex items-center justify-between px-3 py-2 rounded border border-[#c8b5aa]/50 bg-[#faf9f7] text-xs">
                        <div>
                          <span className="font-semibold uppercase text-[#786455] mr-2">{k}:</span>
                          <span>{String(v)}</span>
                        </div>
                        <button type="button" onClick={() => handleRemoveAttribute(k)} className="text-[#c62828]">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={customAttrKey}
                    onChange={(e) => setCustomAttrKey(e.target.value)}
                    placeholder="Specification name (e.g. Country of Weave)"
                    className="flex-1 rounded-md border border-[#c8b5aa] px-3 py-1.5 text-xs outline-none"
                  />
                  <input
                    type="text"
                    value={customAttrVal}
                    onChange={(e) => setCustomAttrVal(e.target.value)}
                    placeholder="Value (e.g. Handwoven in Kutch)"
                    className="flex-1 rounded-md border border-[#c8b5aa] px-3 py-1.5 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomAttribute}
                    className="px-3.5 py-1.5 rounded-md bg-[#4e3c30] text-white text-xs font-medium hover:bg-[#3d2e24]"
                  >
                    Add Spec
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* SECTION 7: OPTIONAL PRODUCT CUSTOMISATION */}
          {currentStep === 7 && (
            <motion.div key="s7" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-6">
              <div className="border-b border-[#c8b5aa]/30 pb-3">
                <h2 className="font-serif text-lg font-medium">Section 7 — Optional Product Customisation</h2>
                <p className="text-xs text-[#786455]">
                  Enable only if customers can order optional personalisation (e.g. initials on a shirt/handkerchief or hoop finish). Standard products leave this disabled.
                </p>
              </div>

              <label className="flex items-start gap-3 p-4 rounded-lg border border-[#c8b5aa]/60 bg-[#fef8f3] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isCustomEnabled}
                  onChange={(e) => setCustomizationEnabled(e.target.checked)}
                  className="mt-0.5 rounded border-[#c8b5aa]"
                />
                <div>
                  <span className="text-sm font-semibold text-[#1f1610] block">
                    Enable optional product personalisation / customisation
                  </span>
                  <span className="text-xs text-[#786455]">
                    When disabled, customisation panels are hidden on the storefront and never required at checkout.
                  </span>
                </div>
              </label>

              {isCustomEnabled ? (
                <div className="space-y-5">
                  {/* Presets & Add Button */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#786455] mr-1">
                      Quick Presets:
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        addCustomizationOption({
                          id: 'embroidered_initials',
                          label: 'Embroidered Name / Initials',
                          type: 'text',
                          price: 350,
                          maxLength: 20,
                          placeholder: 'e.g. A.K. or full name',
                        })
                      }
                      className="px-2.5 py-1 text-xs rounded border border-[#c8b5aa] hover:bg-[#fef8f3]"
                    >
                      + Embroidered Initials (+₹350)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        addCustomizationOption({
                          id: 'engraved_plate',
                          label: 'Engraved Brass Plaque Text',
                          type: 'text',
                          price: 500,
                          maxLength: 25,
                          placeholder: 'e.g. Est. 2026',
                        })
                      }
                      className="px-2.5 py-1 text-xs rounded border border-[#c8b5aa] hover:bg-[#fef8f3]"
                    >
                      + Engraved Plaque (+₹500)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        addCustomizationOption({
                          id: 'hoopFinish',
                          label: 'Hoop Finish Upgrade',
                          type: 'select',
                          price: 0,
                          choices: [
                            { label: 'Bamboo Hoop', value: 'bamboo', price: 0 },
                            { label: 'Walnut Hoop (+₹500)', value: 'walnut', price: 500 },
                          ],
                        })
                      }
                      className="px-2.5 py-1 text-xs rounded border border-[#c8b5aa] hover:bg-[#fef8f3]"
                    >
                      + Hoop Finish Choice
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        addCustomizationOption({
                          id: 'cotton_lining',
                          label: 'Breathable Knee-Length Soft Cotton Slip / Lining',
                          type: 'checkbox',
                          price: 400,
                        })
                      }
                      className="px-2.5 py-1 text-xs rounded border border-[#c8b5aa] hover:bg-[#fef8f3]"
                    >
                      + Cotton Lining / Slip (+₹400)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        addCustomizationOption({
                          id: 'custom_inseam_length',
                          label: 'Custom Inseam Length Request',
                          type: 'text',
                          price: 0,
                          maxLength: 40,
                          placeholder: 'e.g. 28 in / 30 in / 32 in',
                        })
                      }
                      className="px-2.5 py-1 text-xs rounded border border-[#c8b5aa] hover:bg-[#fef8f3]"
                    >
                      + Custom Inseam Length (Free)
                    </button>
                    <button
                      type="button"
                      onClick={() => addCustomizationOption()}
                      className="ml-auto inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#4e3c30] text-white text-xs font-medium"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Custom Option
                    </button>
                  </div>

                  {/* Configured Options */}
                  {(customizationConfig.options || []).length === 0 ? (
                    <p className="text-xs italic text-[#786455] p-4 border border-dashed border-[#c8b5aa]/50 rounded-lg text-center">
                      No custom options added yet. Use a preset or click &ldquo;Add Custom Option&rdquo; above.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {(customizationConfig.options || []).map((opt, idx) => (
                        <div key={opt.id} className="p-4 rounded-lg border border-[#c8b5aa]/50 bg-[#faf9f7] space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                            <input
                              value={opt.label}
                              onChange={(e) => updateCustomizationOption(idx, { label: e.target.value })}
                              placeholder="Option Label (e.g. Initials on Left Pocket)"
                              className="sm:col-span-5 px-2.5 py-1.5 text-xs border border-[#c8b5aa] rounded bg-white"
                            />
                            <select
                              value={opt.type}
                              onChange={(e) => updateCustomizationOption(idx, { type: e.target.value as any })}
                              className="sm:col-span-3 px-2.5 py-1.5 text-xs border border-[#c8b5aa] rounded bg-white"
                            >
                              <option value="text">Text Input</option>
                              <option value="textarea">Long Note</option>
                              <option value="number">Numeric Input</option>
                              <option value="select">Dropdown</option>
                              <option value="radio">Radio Choice</option>
                              <option value="checkbox">Checkbox Add-on</option>
                            </select>
                            <div className="sm:col-span-2 flex items-center gap-1">
                              <span className="text-xs text-[#786455] whitespace-nowrap shrink-0">+₹</span>
                              <input
                                type="number"
                                min={0}
                                value={opt.price}
                                onChange={(e) => updateCustomizationOption(idx, { price: Math.max(0, Number(e.target.value)) })}
                                className="w-full px-2 py-1.5 text-xs font-mono border border-[#c8b5aa] rounded bg-white"
                              />
                            </div>
                            <label className="sm:col-span-1 flex items-center gap-1 text-[11px] justify-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(opt.required)}
                                onChange={(e) => updateCustomizationOption(idx, { required: e.target.checked })}
                              />
                              Req
                            </label>
                            <button
                              type="button"
                              onClick={() => removeCustomizationOption(idx)}
                              className="sm:col-span-1 flex justify-center text-[#c62828]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          {/* Description, Reorder & Active Toggle */}
                          <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                            <input
                              value={opt.description || ''}
                              onChange={(e) => updateCustomizationOption(idx, { description: e.target.value })}
                              placeholder="Optional description / instructions for customers..."
                              className="flex-1 px-2.5 py-1.5 text-xs border border-[#c8b5aa]/70 rounded bg-white"
                            />
                            <div className="flex items-center gap-2 shrink-0">
                              <label className="flex items-center gap-1 text-[11px] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={opt.isActive !== false}
                                  onChange={(e) => updateCustomizationOption(idx, { isActive: e.target.checked })}
                                />
                                Active
                              </label>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveCustomizationOption(idx, -1)}
                                title="Move up"
                                className="px-2 py-1 text-[11px] border border-[#c8b5aa] rounded disabled:opacity-30"
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                disabled={idx === (customizationConfig.options || []).length - 1}
                                onClick={() => moveCustomizationOption(idx, 1)}
                                title="Move down"
                                className="px-2 py-1 text-[11px] border border-[#c8b5aa] rounded disabled:opacity-30"
                              >
                                ↓
                              </button>
                            </div>
                          </div>

                          {(opt.type === 'select' || opt.type === 'radio') && (
                            <div className="pl-2 border-l-2 border-[#c8b5aa] space-y-2">
                              <p className="text-[11px] font-semibold text-[#786455]">
                                {opt.type === 'radio' ? 'Radio Choices' : 'Dropdown Choices'} (Label | +₹):
                              </p>
                              {(opt.choices || []).map((choice, cIdx) => (
                                <div key={cIdx} className="flex gap-2 items-center">
                                  <input
                                    value={choice.label}
                                    onChange={(e) => {
                                      const nextChoices = [...(opt.choices || [])];
                                      nextChoices[cIdx] = { ...choice, label: e.target.value, value: choice.value || e.target.value.toLowerCase().replace(/\s+/g, '_') };
                                      updateCustomizationOption(idx, { choices: nextChoices });
                                    }}
                                    placeholder="Label"
                                    className="flex-1 px-2 py-1 text-xs border border-[#c8b5aa] rounded bg-white"
                                  />
                                  <input
                                    type="number"
                                    min={0}
                                    value={choice.price}
                                    onChange={(e) => {
                                      const nextChoices = [...(opt.choices || [])];
                                      nextChoices[cIdx] = { ...choice, price: Number(e.target.value) };
                                      updateCustomizationOption(idx, { choices: nextChoices });
                                    }}
                                    placeholder="Add price"
                                    className="w-24 px-2 py-1 text-xs font-mono border border-[#c8b5aa] rounded bg-white"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextChoices = (opt.choices || []).filter((_, i) => i !== cIdx);
                                      updateCustomizationOption(idx, { choices: nextChoices });
                                    }}
                                    className="text-[#c62828]"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  updateCustomizationOption(idx, {
                                    choices: [...(opt.choices || []), { label: '', value: '', price: 0 }],
                                  })
                                }
                                className="text-xs text-[#8b6f5c] underline"
                              >
                                + Add Choice
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-6 pt-3 border-t border-[#c8b5aa]/30">
                    <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        name="allowGiftWrap"
                        checked={Boolean(product.allowGiftWrap ?? true)}
                        onChange={handleChange}
                      />
                      Allow Luxury Gift Wrapping (+₹300)
                    </label>
                    <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        name="isPersonalizable"
                        checked={Boolean(product.isPersonalizable)}
                        onChange={handleChange}
                      />
                      Include Legacy Engraved Brass Plate Option (+₹500)
                    </label>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-[#c8b5aa] p-6 text-center text-xs text-[#786455]">
                  Structured customisation options are turned off for this product.
                </div>
              )}

              {/* INDEPENDENT SETTING B: Allow Special Customer Requests */}
              <div className="pt-4 border-t border-[#c8b5aa]/40 space-y-4">
                <label className="flex items-start gap-3 p-4 rounded-lg border border-[#c8b5aa]/60 bg-[#fef8f3] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(customizationConfig.specialRequest?.enabled)}
                    onChange={(e) => updateSpecialRequestConfig({ enabled: e.target.checked })}
                    className="mt-0.5 rounded border-[#c8b5aa]"
                  />
                  <div>
                    <span className="text-sm font-semibold text-[#1f1610] block">
                      Allow special customer requests (free-text message)
                    </span>
                    <span className="text-xs text-[#786455]">
                      Works independently of structured options above. Customer messages never add an automatic charge and are reviewed by the studio before fulfilment.
                    </span>
                  </div>
                </label>

                {customizationConfig.specialRequest?.enabled && (
                  <div className="p-4 rounded-lg border border-[#c8b5aa]/50 bg-[#faf9f7] space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4e3c30] mb-1">
                          Field Heading
                        </label>
                        <input
                          value={customizationConfig.specialRequest?.heading || ''}
                          onChange={(e) => updateSpecialRequestConfig({ heading: e.target.value })}
                          placeholder="Have a special request?"
                          className="w-full px-2.5 py-1.5 text-xs border border-[#c8b5aa] rounded bg-white"
                        />
                      </div>
                      <div className="flex items-end gap-4">
                        <div className="flex-1">
                          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4e3c30] mb-1">
                            Max Characters
                          </label>
                          <input
                            type="number"
                            min={50}
                            max={1000}
                            value={customizationConfig.specialRequest?.maxLength || 500}
                            onChange={(e) =>
                              updateSpecialRequestConfig({ maxLength: Math.max(50, Math.min(1000, Number(e.target.value) || 500)) })
                            }
                            className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#c8b5aa] rounded bg-white"
                          />
                        </div>
                        <label className="flex items-center gap-1.5 text-xs pb-2 cursor-pointer whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={Boolean(customizationConfig.specialRequest?.required)}
                            onChange={(e) => updateSpecialRequestConfig({ required: e.target.checked })}
                          />
                          Required
                        </label>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4e3c30] mb-1">
                        Description / Instructions
                      </label>
                      <input
                        value={customizationConfig.specialRequest?.description || ''}
                        onChange={(e) => updateSpecialRequestConfig({ description: e.target.value })}
                        placeholder="Tell us about any changes in fit, measurement, colour, or design..."
                        className="w-full px-2.5 py-1.5 text-xs border border-[#c8b5aa] rounded bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4e3c30] mb-1">
                        Placeholder Text
                      </label>
                      <input
                        value={customizationConfig.specialRequest?.placeholder || ''}
                        onChange={(e) => updateSpecialRequestConfig({ placeholder: e.target.value })}
                        placeholder="Describe your special request here..."
                        className="w-full px-2.5 py-1.5 text-xs border border-[#c8b5aa] rounded bg-white"
                      />
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* SECTION 8: SHIPPING & DIMENSIONS */}
          {currentStep === 8 && (
            <motion.div key="s8" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-6">
              <div className="border-b border-[#c8b5aa]/30 pb-3">
                <h2 className="font-serif text-lg font-medium">Section 8 — Shipping &amp; Dimensions</h2>
                <p className="text-xs text-[#786455]">Parcel dimensions, weight, GST rate, HSN code, and COD eligibility</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">Weight (kg)</label>
                  <input type="number" name="weight" value={product.weight ?? ''} onChange={handleChange} step="0.01" placeholder="0.45" className="w-full rounded-md border border-[#c8b5aa] px-3.5 py-2 text-sm font-mono outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">GST Rate (%)</label>
                  <input type="number" name="gstPercent" value={product.gstPercent ?? 18} onChange={handleChange} className="w-full rounded-md border border-[#c8b5aa] px-3.5 py-2 text-sm font-mono outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">HSN Code</label>
                  <input type="text" name="hsnCode" value={product.hsnCode || ''} onChange={handleChange} placeholder="6205" className="w-full rounded-md border border-[#c8b5aa] px-3.5 py-2 text-sm font-mono outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(['length', 'width', 'height'] as const).map((dim) => (
                  <div key={dim}>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                      Package {dim}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={product.dimensions?.[dim] ?? 10}
                      onChange={(e) =>
                        setProduct((prev) => ({
                          ...prev,
                          dimensions: { ...(prev.dimensions || { unit: 'cm' }), [dim]: Number(e.target.value) },
                        }))
                      }
                      className="w-full rounded-md border border-[#c8b5aa] px-3 py-2 text-sm font-mono outline-none"
                    />
                  </div>
                ))}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">Unit</label>
                  <select
                    value={product.dimensions?.unit || 'cm'}
                    onChange={(e) =>
                      setProduct((prev) => ({
                        ...prev,
                        dimensions: { ...(prev.dimensions || {}), unit: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-[#c8b5aa] bg-white px-3 py-2 text-sm outline-none"
                  >
                    <option value="cm">cm</option>
                    <option value="in">in</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-2">
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input type="checkbox" name="allowCod" checked={Boolean(product.allowCod ?? true)} onChange={handleChange} />
                  Allow Cash on Delivery (COD)
                </label>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input type="checkbox" name="isFreeShipping" checked={Boolean(product.isFreeShipping)} onChange={handleChange} />
                  Free Shipping Eligible
                </label>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input type="checkbox" name="isFragile" checked={Boolean(product.isFragile)} onChange={handleChange} />
                  Fragile Item
                </label>
              </div>
            </motion.div>
          )}

          {/* SECTION 9: SEO & PUBLISHING */}
          {currentStep === 9 && (
            <motion.div key="s9" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-6">
              <div className="border-b border-[#c8b5aa]/30 pb-3">
                <h2 className="font-serif text-lg font-medium">Section 9 — SEO &amp; Publishing</h2>
                <p className="text-xs text-[#786455]">Search metadata, storefront badges, and catalogue review before publishing</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">SEO Title</label>
                  <input type="text" name="seoTitle" value={product.seoTitle || ''} onChange={handleChange} maxLength={70} placeholder={product.name || 'Product Title | Two Threads Studio'} className="w-full rounded-md border border-[#c8b5aa] px-3.5 py-2 text-sm outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">Publishing Status</label>
                  <select name="status" value={product.status || ProductStatus.DRAFT} onChange={handleChange} className="w-full rounded-md border border-[#c8b5aa] bg-white px-3.5 py-2 text-sm outline-none">
                    <option value={ProductStatus.DRAFT}>Draft (Admin Only)</option>
                    <option value={ProductStatus.ACTIVE}>Active (Live on Storefront)</option>
                    <option value={ProductStatus.HIDDEN}>Hidden</option>
                    <option value={ProductStatus.ARCHIVED}>Archived</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">Meta Description</label>
                <textarea name="seoDescription" value={product.seoDescription || ''} onChange={handleChange} rows={2} maxLength={160} placeholder="Concise summary for search engines..." className="w-full rounded-md border border-[#c8b5aa] px-3.5 py-2 text-sm outline-none" />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">Search Keywords (SEO)</label>
                <input
                  type="text"
                  name="seoKeywords"
                  value={product.seoKeywords || ''}
                  onChange={handleChange}
                  maxLength={250}
                  placeholder="e.g. handmade crochet cardigan, ribbed sweater, artisan knitwear India"
                  className="w-full rounded-md border border-[#c8b5aa] px-3.5 py-2 text-sm outline-none"
                />
                <p className="text-[11px] text-[#8b6f5c] mt-1">Comma-separated keywords to help search engines discover this product.</p>
              </div>

              <div className="flex flex-wrap gap-5 pt-2">
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input type="checkbox" name="isFeatured" checked={Boolean(product.isFeatured)} onChange={handleChange} /> Featured Product
                </label>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input type="checkbox" name="isBestSeller" checked={Boolean(product.isBestSeller)} onChange={handleChange} /> Best Seller
                </label>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input type="checkbox" name="isNewArrival" checked={Boolean(product.isNewArrival)} onChange={handleChange} /> New Arrival
                </label>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input type="checkbox" name="isHandmade" checked={Boolean(product.isHandmade ?? true)} onChange={handleChange} /> Handmade
                </label>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input type="checkbox" name="isSustainable" checked={Boolean(product.isSustainable ?? true)} onChange={handleChange} /> Sustainable
                </label>
              </div>

              <div className="rounded-lg border border-[#c8b5aa]/50 bg-[#fef8f3] p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="block text-[#786455] uppercase text-[10px] font-bold">Department / Category</span>
                  <span className="font-medium">
                    {DEPARTMENT_LABEL_MAP[product.department || selectedCategory?.department || 'OTHER']} /{' '}
                    {selectedCategory?.name || 'Unassigned'}
                  </span>
                </div>
                <div>
                  <span className="block text-[#786455] uppercase text-[10px] font-bold">Price</span>
                  <span className="font-mono font-bold">₹{product.price || 0}</span>
                </div>
                <div>
                  <span className="block text-[#786455] uppercase text-[10px] font-bold">Variants</span>
                  <span className="font-mono">{variants.length} configured</span>
                </div>
                <div>
                  <span className="block text-[#786455] uppercase text-[10px] font-bold">Customisation</span>
                  <span>{isCustomEnabled ? `Enabled (${customizationConfig.options?.length || 0} options)` : 'Disabled'}</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer Controls */}
        <div className="flex items-center justify-between pt-6 border-t border-[#c8b5aa]/30 mt-8">
          <button
            type="button"
            onClick={() => setCurrentStep((prev) => Math.max(1, prev - 1))}
            disabled={currentStep === 1}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border border-[#c8b5aa]/60 text-[#5c4a3e] hover:bg-[#ebe2d8] disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" /> Previous Section
          </button>

          {currentStep < WIZARD_STEPS.length ? (
            <button
              type="button"
              onClick={() => setCurrentStep((prev) => Math.min(WIZARD_STEPS.length, prev + 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#4e3c30] text-white hover:bg-[#3d2e24]"
            >
              Next Section <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSaveProduct(ProductStatus.ACTIVE)}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold rounded-md bg-[#2e7d32] text-white hover:bg-[#256628]"
            >
              <Check className="h-4 w-4" /> {isSaving ? 'Publishing...' : 'Finish & Publish'}
            </button>
          )}
        </div>
      </div>

      {/* Quick Create Category Modal */}
      {isQuickCatOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-[#211c18] border border-[#c8b5aa]/50 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#c8b5aa]/30 px-6 py-4 bg-[#fef8f3]">
              <h3 className="font-serif text-lg font-bold text-[#1f1610]">Quick Create Category</h3>
              <button type="button" onClick={() => setIsQuickCatOpen(false)} className="text-[#786455]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleQuickCreateCategory} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                  Category Name *
                </label>
                <input
                  type="text"
                  value={quickCatName}
                  onChange={(e) => setQuickCatName(e.target.value)}
                  placeholder="e.g. Men's Shirts"
                  className="w-full rounded-md border border-[#c8b5aa] px-3.5 py-2 text-sm outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                  Department
                </label>
                <select
                  value={normalizeDepartmentKey(quickCatDept)}
                  onChange={(e) => setQuickCatDept(toDbDepartment(e.target.value))}
                  className="w-full rounded-md border border-[#c8b5aa] bg-white px-3.5 py-2 text-sm outline-none"
                >
                  {CATALOG_DEPARTMENTS.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                  Specification Template
                </label>
                <select
                  value={quickCatTypeHint}
                  onChange={(e) => setQuickCatTypeHint(e.target.value)}
                  className="w-full rounded-md border border-[#c8b5aa] bg-white px-3.5 py-2 text-sm outline-none"
                >
                  {PRODUCT_TYPE_LIST.map((tpl) => (
                    <option key={tpl.key} value={tpl.key}>
                      {tpl.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                  Description
                </label>
                <textarea
                  value={quickCatDesc}
                  onChange={(e) => setQuickCatDesc(e.target.value)}
                  rows={2}
                  className="w-full rounded-md border border-[#c8b5aa] px-3.5 py-2 text-sm outline-none"
                />
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-[#c8b5aa]/30">
                <button
                  type="button"
                  onClick={() => setIsQuickCatOpen(false)}
                  className="px-4 py-2 rounded-md border border-[#c8b5aa]/60 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingCat}
                  className="px-4 py-2 rounded-md bg-[#4e3c30] text-white text-xs font-medium hover:bg-[#3d2e24]"
                >
                  {isCreatingCat ? 'Creating...' : 'Save & Select'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
