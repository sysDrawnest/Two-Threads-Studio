import React, { useState, useMemo } from 'react';
import {
  Tags,
  Edit,
  Plus,
  Trash2,
  X,
  Eye,
  EyeOff,
  ChevronRight,
  ChevronDown,
  Shirt,
  Sparkles,
  Baby,
  Home,
  Scissors,
  Palette,
  Search,
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '../../services/adminService';
import {
  CATALOG_DEPARTMENTS,
  CanonicalDepartment,
  DEPARTMENT_LABEL_MAP,
  PRODUCT_TYPE_LIST,
  normalizeDepartmentKey,
  toDbDepartment,
} from '../../config/catalogTaxonomy';
import { AttributeFieldDefinition, CatalogDepartment } from '../../types/product';
import { AdminSkeleton, AdminConfirmDialog } from '../../components/admin/ui';
import toast from 'react-hot-toast';

const DEPT_ICONS: Record<CanonicalDepartment, React.FC<{ className?: string }>> = {
  MEN: Shirt,
  WOMEN: Sparkles,
  KIDS: Baby,
  HOME_LIVING: Home,
  CRAFT_DIY: Scissors,
  ART: Palette,
};

export const CategoryManagement: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedDept, setSelectedDept] = useState<CanonicalDepartment>('WOMEN');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'active' | '' | 'inactive'>('active');
  const [expandedParents, setExpandedParents] = useState<Record<string, boolean>>({});

  // Right-side drawer states
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);

  // Form fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [department, setDepartment] = useState<CatalogDepartment>(CatalogDepartment.WOMEN);
  const [parentId, setParentId] = useState<string>('');
  const [productTypeHint, setProductTypeHint] = useState<string>('GENERAL');
  const [customFields, setCustomFields] = useState<AttributeFieldDefinition[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);

  // Delete dialog state
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const invalidateAllCatalogQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] }),
      queryClient.invalidateQueries({ queryKey: ['categories'] }),
      queryClient.invalidateQueries({ queryKey: ['adminCategoryOptions'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-products'] }),
      queryClient.invalidateQueries({ queryKey: ['products'] }),
      queryClient.invalidateQueries({ queryKey: ['homepage'] }),
    ]);
  };

  const { data: response, isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => adminService.listCategoriesAdmin(),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const categories: any[] = response?.categories || [];

  const createMutation = useMutation({
    mutationFn: adminService.createCategory,
    onSuccess: async () => {
      await invalidateAllCatalogQueries();
      toast.success('Category created');
      closeDrawer();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Failed to create category');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => adminService.updateCategory(id, data),
    onSuccess: async () => {
      await invalidateAllCatalogQueries();
      toast.success('Category updated');
      closeDrawer();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Failed to update category');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (id: string) => adminService.toggleCategoryActive(id),
    onSuccess: async (res: any) => {
      await invalidateAllCatalogQueries();
      const cat = res?.category;
      toast.success(cat?.isActive ? `"${cat.name}" activated` : `"${cat?.name || 'Category'}" deactivated`);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Failed to update status');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: adminService.deleteCategory,
    onSuccess: async () => {
      await invalidateAllCatalogQueries();
      toast.success('Category deleted');
      setDeletingId(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Failed to delete category');
      setDeletingId(null);
    },
  });

  // Department stats (active categories & total products)
  const departmentStats = useMemo(() => {
    const stats: Record<string, { catCount: number; productCount: number }> = {};
    for (const d of CATALOG_DEPARTMENTS) {
      stats[d.value] = { catCount: 0, productCount: 0 };
    }
    for (const cat of categories) {
      const key = normalizeDepartmentKey(cat.department);
      if (key === 'OTHER' || !stats[key]) continue;
      if (cat.isActive !== false) {
        stats[key].catCount += 1;
      }
      stats[key].productCount += cat._count?.products ?? 0;
    }
    return stats;
  }, [categories]);

  // Build hierarchical tree for the selected department (or across all if searching)
  const hierarchyGroups = useMemo(() => {
    const q = search.trim().toLowerCase();

    const matchesFilter = (cat: any) => {
      const matchesStatus =
        status === '' || (status === 'active' ? cat.isActive === true : cat.isActive === false);
      const matchesSearch =
        !q ||
        cat.name.toLowerCase().includes(q) ||
        (cat.slug && cat.slug.toLowerCase().includes(q)) ||
        (cat.description && cat.description.toLowerCase().includes(q));
      const matchesDept = q ? true : normalizeDepartmentKey(cat.department) === selectedDept;
      return matchesStatus && matchesSearch && matchesDept;
    };

    const visible = categories.filter(matchesFilter);
    const visibleIds = new Set(visible.map((c) => c.id));

    // Group children under their parentId
    const childrenByParent = new Map<string, any[]>();
    for (const cat of visible) {
      if (cat.parentId && visibleIds.has(cat.parentId)) {
        const arr = childrenByParent.get(cat.parentId) || [];
        arr.push(cat);
        childrenByParent.set(cat.parentId, arr);
      }
    }

    // Top-level items: no parentId, OR parent isn't in visible set
    const roots = visible
      .filter((c) => !c.parentId || !visibleIds.has(c.parentId))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name));

    return roots.map((root) => ({
      parent: root,
      children: (childrenByParent.get(root.id) || []).sort(
        (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name)
      ),
    }));
  }, [categories, selectedDept, search, status]);

  const toggleExpand = (id: string) => {
    setExpandedParents((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAllVisible = () => {
    const next: Record<string, boolean> = {};
    for (const g of hierarchyGroups) {
      if (g.children.length > 0) next[g.parent.id] = true;
    }
    setExpandedParents(next);
  };

  const collapseAllVisible = () => setExpandedParents({});

  const openCreateDrawer = (presetParent?: any) => {
    setEditingCategory(null);
    setName('');
    setDescription('');
    setImage('');
    setDepartment(toDbDepartment(presetParent ? normalizeDepartmentKey(presetParent.department) : selectedDept));
    setParentId(presetParent?.id || '');
    setProductTypeHint(presetParent?.productTypeHint || 'GENERAL');
    setCustomFields([]);
    setIsActive(true);
    setSortOrder(0);
    setIsDrawerOpen(true);
  };

  const openEditDrawer = (cat: any) => {
    setEditingCategory(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setImage(cat.image || '');
    setDepartment(normalizeDepartmentKey(cat.department) as CatalogDepartment);
    setParentId(cat.parentId || '');
    setProductTypeHint(cat.productTypeHint || 'GENERAL');
    setCustomFields(Array.isArray(cat.attributeSchema) ? cat.attributeSchema : []);
    setIsActive(cat.isActive ?? true);
    setSortOrder(cat.sortOrder ?? 0);
    setIsDrawerOpen(true);
  };

  const closeDrawer = () => {
    setIsDrawerOpen(false);
    setEditingCategory(null);
  };

  const addCustomField = () => {
    setCustomFields((prev) => [...prev, { key: '', label: '', type: 'text', placeholder: '', options: [] }]);
  };

  const updateCustomField = (index: number, patch: Partial<AttributeFieldDefinition>) => {
    setCustomFields((prev) =>
      prev.map((f, i) => {
        if (i !== index) return f;
        const next = { ...f, ...patch };
        if (patch.label !== undefined && !f.key) {
          next.key = patch.label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
        }
        return next;
      })
    );
  };

  const removeCustomField = (index: number) => {
    setCustomFields((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Category name is required');
      return;
    }

    const sanitizedCustomFields = customFields
      .filter((f) => f.label.trim() && (f.key.trim() || f.label.trim()))
      .map((f) => ({
        key: (f.key.trim() || f.label.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_')).slice(0, 64),
        label: f.label.trim(),
        type: f.type,
        placeholder: f.placeholder?.trim() || undefined,
        options:
          f.type === 'select' && Array.isArray(f.options)
            ? f.options.map((o) => o.trim()).filter(Boolean)
            : undefined,
      }));

    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      image: image.trim() || null,
      department: toDbDepartment(department),
      parentId: parentId || null,
      productTypeHint: productTypeHint || 'GENERAL',
      attributeSchema: sanitizedCustomFields.length > 0 ? sanitizedCustomFields : null,
      isActive,
      sortOrder: Number(sortOrder) || 0,
    };

    if (editingCategory) {
      updateMutation.mutate({ id: editingCategory.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const parentCandidates = categories.filter(
    (c: any) => (!editingCategory || c.id !== editingCategory.id) && !c.parentId
  );

  const selectedDeptInfo = CATALOG_DEPARTMENTS.find((d) => d.value === selectedDept);

  return (
    <div className="min-h-screen bg-[#f5f0eb] text-[#2d2520] -m-4 sm:-m-6 p-4 sm:p-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#e3dad1] pb-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#8b6f5c] font-medium mb-1">
            6 Departments · {categories.filter((c) => c.isActive !== false).length} Active Categories
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-light text-[#2d2520] tracking-tight">
            Catalogue Structure
          </h1>
          <p className="text-sm text-[#6b5a4e] mt-1">
            Manage departments, categories and product organisation
          </p>
        </div>

        <button
          onClick={() => openCreateDrawer()}
          className="inline-flex items-center justify-center gap-2 bg-[#2d2520] text-[#faf7f4] px-5 py-2.5 text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#8b6f5c] transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Category
        </button>
      </div>

      {/* Search & Status Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-[#8b6f5c] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search departments and categories..."
            className="w-full bg-white border border-[#e3dad1] pl-10 pr-4 py-2 text-sm text-[#2d2520] placeholder-[#9c8b7e] focus:outline-none focus:border-[#8b6f5c]"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-[#6b5a4e] mr-1">Status:</span>
          {(['active', '', 'inactive'] as const).map((val) => {
            const label = val === 'active' ? 'Active' : val === 'inactive' ? 'Inactive' : 'All';
            const active = status === val;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setStatus(val)}
                className={`px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2d2520] text-[#faf7f4] border-[#2d2520]'
                    : 'bg-white text-[#6b5a4e] border-[#e3dad1] hover:border-[#8b6f5c]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Two-Column Workspace: Left Departments Panel + Main Category Hierarchy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Panel — Departments */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-[#e3dad1]">
          <div className="px-4 py-3.5 border-b border-[#e3dad1] flex items-center justify-between bg-[#faf7f4]">
            <span className="text-xs uppercase tracking-[0.18em] font-semibold text-[#2d2520]">
              Departments
            </span>
            <span className="text-[11px] text-[#8b6f5c] font-medium">6 total</span>
          </div>

          <div className="divide-y divide-[#f0e9e2]">
            {CATALOG_DEPARTMENTS.map((dept) => {
              const Icon = DEPT_ICONS[dept.value];
              const isSelected = !search.trim() && selectedDept === dept.value;
              const stat = departmentStats[dept.value] || { catCount: 0, productCount: 0 };

              return (
                <button
                  key={dept.value}
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setSelectedDept(dept.value);
                  }}
                  className={`w-full text-left px-4 py-3.5 flex items-center justify-between transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#faf7f4] border-l-2 border-l-[#8b6f5c]'
                      : 'hover:bg-[#faf7f4]/60 border-l-2 border-l-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className={`h-4 w-4 shrink-0 ${isSelected ? 'text-[#8b6f5c]' : 'text-[#9c8b7e]'}`} />
                    <div className="min-w-0">
                      <p className={`text-sm truncate ${isSelected ? 'font-semibold text-[#2d2520]' : 'font-medium text-[#4e3c30]'}`}>
                        {dept.shortLabel}
                      </p>
                      <p className="text-[11px] text-[#8b6f5c]">
                        {stat.catCount} {stat.catCount === 1 ? 'category' : 'categories'} · {stat.productCount} {stat.productCount === 1 ? 'product' : 'products'}
                      </p>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="text-[10px] uppercase tracking-wider text-[#8b6f5c] font-semibold">
                      Selected
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Panel — Expandable Category Hierarchy */}
        <section className="lg:col-span-8 xl:col-span-9 bg-white border border-[#e3dad1]">
          <div className="px-5 py-4 border-b border-[#e3dad1] bg-[#faf7f4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-medium text-[#2d2520]">
                {search.trim()
                  ? `Search Results for "${search.trim()}"`
                  : `${selectedDeptInfo?.shortLabel} / Category hierarchy`}
              </h2>
              {!search.trim() && selectedDeptInfo?.description && (
                <p className="text-xs text-[#6b5a4e] mt-0.5">{selectedDeptInfo.description}</p>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={expandAllVisible}
                className="text-[#8b6f5c] hover:text-[#2d2520] underline underline-offset-4 cursor-pointer"
              >
                Expand all
              </button>
              <span className="text-[#d8cdc2]">·</span>
              <button
                type="button"
                onClick={collapseAllVisible}
                className="text-[#8b6f5c] hover:text-[#2d2520] underline underline-offset-4 cursor-pointer"
              >
                Collapse all
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="p-6">
              <AdminSkeleton className="h-72 w-full" />
            </div>
          ) : hierarchyGroups.length === 0 ? (
            <div className="p-12 text-center">
              <Tags className="h-8 w-8 text-[#c8b5aa] mx-auto mb-3" />
              <p className="font-serif text-lg text-[#2d2520]">No categories found</p>
              <p className="text-xs text-[#6b5a4e] mt-1 mb-5">
                {search ? 'Try adjusting your search or status filter.' : 'This department has no categories matching the current status.'}
              </p>
              <button
                type="button"
                onClick={() => openCreateDrawer()}
                className="inline-flex items-center gap-1.5 border border-[#2d2520] px-4 py-2 text-xs uppercase tracking-wider text-[#2d2520] hover:bg-[#2d2520] hover:text-white transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Category
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#f0e9e2]">
              {hierarchyGroups.map(({ parent, children }) => {
                const hasChildren = children.length > 0;
                const isExpanded = Boolean(expandedParents[parent.id]) || Boolean(search.trim());

                return (
                  <div key={parent.id} className="bg-white">
                    {/* Parent Category Row */}
                    <div className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#faf7f4]/70 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => hasChildren && toggleExpand(parent.id)}
                          disabled={!hasChildren}
                          className={`w-6 h-6 flex items-center justify-center shrink-0 ${
                            hasChildren
                              ? 'text-[#6b5a4e] hover:text-[#2d2520] cursor-pointer'
                              : 'text-transparent cursor-default'
                          }`}
                          aria-label={isExpanded ? 'Collapse subcategories' : 'Expand subcategories'}
                        >
                          {hasChildren && (isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />)}
                        </button>

                        <div className="h-9 w-9 bg-[#f5f0eb] border border-[#e3dad1] overflow-hidden shrink-0 flex items-center justify-center">
                          {parent.image ? (
                            <img src={parent.image} alt={parent.name} className="h-full w-full object-cover" />
                          ) : (
                            <Tags className="h-4 w-4 text-[#8b6f5c]" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              onClick={() => hasChildren && toggleExpand(parent.id)}
                              className={`text-sm font-semibold text-[#2d2520] ${hasChildren ? 'cursor-pointer hover:text-[#8b6f5c]' : ''}`}
                            >
                              {parent.name}
                            </span>
                            {hasChildren && (
                              <span className="text-[11px] text-[#8b6f5c]">
                                {children.length} {children.length === 1 ? 'subcategory' : 'subcategories'}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-[#9c8b7e]">/{parent.slug}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 pl-9 sm:pl-0">
                        <span className="text-xs text-[#6b5a4e]">
                          {parent._count?.products ?? 0} {(parent._count?.products ?? 0) === 1 ? 'product' : 'products'}
                        </span>

                        <span
                          className={`text-[11px] px-2 py-0.5 border ${
                            parent.isActive
                              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                              : 'border-[#e3dad1] bg-[#f5f0eb] text-[#6b5a4e]'
                          }`}
                        >
                          {parent.isActive ? 'Active' : 'Inactive'}
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openCreateDrawer(parent)}
                            title="Add subcategory"
                            className="p-1.5 text-[#8b6f5c] hover:text-[#2d2520] hover:bg-[#f5f0eb] transition-colors cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleMutation.mutate(parent.id)}
                            disabled={toggleMutation.isPending}
                            title={parent.isActive ? 'Deactivate' : 'Activate'}
                            className="p-1.5 text-[#6b5a4e] hover:text-[#2d2520] hover:bg-[#f5f0eb] transition-colors cursor-pointer"
                          >
                            {parent.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5 text-emerald-700" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditDrawer(parent)}
                            title="Edit category"
                            className="p-1.5 text-[#6b5a4e] hover:text-[#2d2520] hover:bg-[#f5f0eb] transition-colors cursor-pointer"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingId(parent.id)}
                            title="Delete category"
                            className="p-1.5 text-[#6b5a4e] hover:text-[#a34a38] hover:bg-[#fdf3f1] transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Indented Subcategories */}
                    {hasChildren && isExpanded && (
                      <div className="bg-[#faf7f4]/50 border-t border-[#f0e9e2] divide-y divide-[#f0e9e2]">
                        {children.map((child) => (
                          <div
                            key={child.id}
                            className="pl-12 pr-5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#f5f0eb]/70 transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-2 h-px bg-[#c8b5aa] shrink-0" />
                              <div className="min-w-0">
                                <p className="text-sm text-[#2d2520] truncate">{child.name}</p>
                                <p className="text-[11px] font-mono text-[#9c8b7e]">/{child.slug}</p>
                              </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-4 pl-4 sm:pl-0">
                              <span className="text-xs text-[#6b5a4e]">
                                {child._count?.products ?? 0} {(child._count?.products ?? 0) === 1 ? 'product' : 'products'}
                              </span>

                              <span
                                className={`text-[11px] px-2 py-0.5 border ${
                                  child.isActive
                                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                                    : 'border-[#e3dad1] bg-[#f5f0eb] text-[#6b5a4e]'
                                }`}
                              >
                                {child.isActive ? 'Active' : 'Inactive'}
                              </span>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => toggleMutation.mutate(child.id)}
                                  disabled={toggleMutation.isPending}
                                  title={child.isActive ? 'Deactivate' : 'Activate'}
                                  className="p-1.5 text-[#6b5a4e] hover:text-[#2d2520] hover:bg-white transition-colors cursor-pointer"
                                >
                                  {child.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5 text-emerald-700" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditDrawer(child)}
                                  title="Edit subcategory"
                                  className="p-1.5 text-[#6b5a4e] hover:text-[#2d2520] hover:bg-white transition-colors cursor-pointer"
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeletingId(child.id)}
                                  title="Delete subcategory"
                                  className="p-1.5 text-[#6b5a4e] hover:text-[#a34a38] hover:bg-[#fdf3f1] transition-colors cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Right-Side Slide-Over Drawer for Create / Edit */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]">
          <div className="w-full max-w-xl bg-[#faf7f4] h-full shadow-2xl border-l border-[#e3dad1] flex flex-col">
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#e3dad1] bg-white">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#8b6f5c]">
                  {editingCategory ? 'Edit Category' : 'New Category'}
                </p>
                <h2 className="font-serif text-2xl font-light text-[#2d2520]">
                  {editingCategory ? editingCategory.name : 'Create Category'}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                className="p-2 text-[#6b5a4e] hover:text-[#2d2520] cursor-pointer"
                aria-label="Close drawer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* 1. Category Information */}
              <div className="bg-white border border-[#e3dad1] p-5 space-y-4">
                <h3 className="text-xs uppercase tracking-[0.18em] font-semibold text-[#8b6f5c]">
                  1. Category Information
                </h3>
                <div>
                  <label className="block text-xs font-medium text-[#2d2520] mb-1.5">
                    Category Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Crochet Tops & Blouses"
                    className="w-full border border-[#d8cdc2] bg-white px-3.5 py-2 text-sm text-[#2d2520] focus:outline-none focus:border-[#8b6f5c]"
                    required
                  />
                </div>
              </div>

              {/* 2. Department & Parent */}
              <div className="bg-white border border-[#e3dad1] p-5 space-y-4">
                <h3 className="text-xs uppercase tracking-[0.18em] font-semibold text-[#8b6f5c]">
                  2. Department &amp; Parent
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#2d2520] mb-1.5">
                      Department *
                    </label>
                    <select
                      value={normalizeDepartmentKey(department)}
                      onChange={(e) => setDepartment(toDbDepartment(e.target.value))}
                      className="w-full border border-[#d8cdc2] bg-white px-3.5 py-2 text-sm text-[#2d2520] focus:outline-none focus:border-[#8b6f5c]"
                    >
                      {CATALOG_DEPARTMENTS.map((dept) => (
                        <option key={dept.value} value={dept.value}>
                          {dept.shortLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#2d2520] mb-1.5">
                      Parent Category (Optional)
                    </label>
                    <select
                      value={parentId}
                      onChange={(e) => setParentId(e.target.value)}
                      className="w-full border border-[#d8cdc2] bg-white px-3.5 py-2 text-sm text-[#2d2520] focus:outline-none focus:border-[#8b6f5c]"
                    >
                      <option value="">— Top-Level Category —</option>
                      {parentCandidates.map((c: any) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({DEPARTMENT_LABEL_MAP[normalizeDepartmentKey(c.department)] || 'Other'})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* 3. Product Specification Template */}
              <div className="bg-white border border-[#e3dad1] p-5 space-y-3">
                <h3 className="text-xs uppercase tracking-[0.18em] font-semibold text-[#8b6f5c]">
                  3. Product Specification Template
                </h3>
                <select
                  value={productTypeHint}
                  onChange={(e) => setProductTypeHint(e.target.value)}
                  className="w-full border border-[#d8cdc2] bg-white px-3.5 py-2 text-sm text-[#2d2520] focus:outline-none focus:border-[#8b6f5c]"
                >
                  {PRODUCT_TYPE_LIST.map((tpl) => (
                    <option key={tpl.key} value={tpl.key}>
                      {tpl.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4. Category Image & Description */}
              <div className="bg-white border border-[#e3dad1] p-5 space-y-4">
                <h3 className="text-xs uppercase tracking-[0.18em] font-semibold text-[#8b6f5c]">
                  4. Category Image &amp; Description
                </h3>
                <div>
                  <label className="block text-xs font-medium text-[#2d2520] mb-1.5">
                    Image URL (Optional)
                  </label>
                  <input
                    type="text"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    placeholder="https://... or /assets/..."
                    className="w-full border border-[#d8cdc2] bg-white px-3.5 py-2 text-sm text-[#2d2520] focus:outline-none focus:border-[#8b6f5c]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2d2520] mb-1.5">
                    Description
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    placeholder="Describe products belonging to this category..."
                    className="w-full border border-[#d8cdc2] bg-white px-3.5 py-2 text-sm text-[#2d2520] focus:outline-none focus:border-[#8b6f5c]"
                  />
                </div>
              </div>

              {/* 5. Extra Attributes */}
              <div className="bg-white border border-[#e3dad1] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs uppercase tracking-[0.18em] font-semibold text-[#8b6f5c]">
                      5. Extra Attributes
                    </h3>
                    <p className="text-[11px] text-[#6b5a4e] mt-0.5">
                      Optional category-specific fields shown in Product Create/Edit.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addCustomField}
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#d8cdc2] text-xs text-[#2d2520] hover:bg-[#f5f0eb] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>

                {customFields.map((field, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-[#faf7f4] p-2 border border-[#e3dad1]">
                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) => updateCustomField(idx, { label: e.target.value })}
                      placeholder="Label"
                      className="col-span-4 px-2 py-1.5 text-xs border border-[#d8cdc2] bg-white"
                    />
                    <select
                      value={field.type}
                      onChange={(e) => updateCustomField(idx, { type: e.target.value as any })}
                      className="col-span-3 px-2 py-1.5 text-xs border border-[#d8cdc2] bg-white"
                    >
                      <option value="text">Text</option>
                      <option value="select">Dropdown</option>
                      <option value="number">Number</option>
                      <option value="boolean">Yes/No</option>
                    </select>
                    <input
                      type="text"
                      value={field.type === 'select' ? (field.options || []).join(', ') : field.placeholder || ''}
                      onChange={(e) =>
                        field.type === 'select'
                          ? updateCustomField(idx, { options: e.target.value.split(',').map((s) => s.trim()) })
                          : updateCustomField(idx, { placeholder: e.target.value })
                      }
                      placeholder={field.type === 'select' ? 'Options (comma-separated)' : 'Placeholder'}
                      className="col-span-4 px-2 py-1.5 text-xs border border-[#d8cdc2] bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => removeCustomField(idx)}
                      className="col-span-1 flex justify-center text-[#a34a38] hover:opacity-75 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* 6. Publishing & Sort Order */}
              <div className="bg-white border border-[#e3dad1] p-5 space-y-4">
                <h3 className="text-xs uppercase tracking-[0.18em] font-semibold text-[#8b6f5c]">
                  6. Publishing &amp; Sort Order
                </h3>
                <div className="flex items-center justify-between gap-4">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="border-[#d8cdc2] text-[#2d2520] focus:ring-0"
                    />
                    <span className="text-sm text-[#2d2520]">Active (visible in Admin &amp; Storefront)</span>
                  </label>

                  <div className="w-24">
                    <label className="block text-[11px] text-[#6b5a4e] mb-1">Sort Order</label>
                    <input
                      type="number"
                      value={sortOrder}
                      onChange={(e) => setSortOrder(Number(e.target.value))}
                      min={0}
                      className="w-full border border-[#d8cdc2] bg-white px-2.5 py-1.5 text-sm text-[#2d2520]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2 pb-6">
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="px-5 py-2.5 border border-[#d8cdc2] bg-white text-xs uppercase tracking-wider text-[#2d2520] hover:bg-[#f5f0eb] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="px-6 py-2.5 bg-[#2d2520] text-[#faf7f4] text-xs uppercase tracking-wider hover:bg-[#8b6f5c] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {createMutation.isPending || updateMutation.isPending ? 'Saving...' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AdminConfirmDialog
        isOpen={deletingId !== null}
        title="Delete Category"
        description="Are you sure you want to delete this category? Categories with assigned products cannot be deleted."
        confirmText="Delete"
        isDestructive={true}
        isLoading={deleteMutation.isPending}
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)}
        onClose={() => setDeletingId(null)}
      />
    </div>
  );
};
