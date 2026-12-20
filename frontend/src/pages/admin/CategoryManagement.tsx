import React, { useState } from 'react';
import { Tags, Edit, Plus, Trash2, X, Eye, EyeOff, FolderTree } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '../../services/adminService';
import {
  CATALOG_DEPARTMENTS,
  DEPARTMENT_LABEL_MAP,
  PRODUCT_TYPE_LIST,
  normalizeDepartmentKey,
  toDbDepartment,
} from '../../config/catalogTaxonomy';
import { AttributeFieldDefinition, CatalogDepartment } from '../../types/product';
import {
  AdminTable,
  AdminTableBody,
  AdminTableCell,
  AdminTableHead,
  AdminTableHeader,
  AdminTableRow,
  AdminBadge,
  AdminSearchBar,
  AdminFilterBar,
  AdminSkeleton,
  AdminEmptyState,
  AdminConfirmDialog,
} from '../../components/admin/ui';
import toast from 'react-hot-toast';

export const CategoryManagement: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('active'); // 'active' | '' | 'inactive'
  const [departmentFilter, setDepartmentFilter] = useState('');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);

  // Form fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [department, setDepartment] = useState<CatalogDepartment>(CatalogDepartment.OTHER);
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

  // Query ALL categories (active & inactive) via /categories/admin
  const { data: response, isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => adminService.listCategoriesAdmin(),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const categories = response?.categories || [];

  const createMutation = useMutation({
    mutationFn: adminService.createCategory,
    onSuccess: async () => {
      await invalidateAllCatalogQueries();
      toast.success('Category created successfully');
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Failed to create category');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => adminService.updateCategory(id, data),
    onSuccess: async () => {
      await invalidateAllCatalogQueries();
      toast.success('Category updated successfully');
      closeModal();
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
      toast.success('Category deleted successfully');
      setDeletingId(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Failed to delete category');
      setDeletingId(null);
    },
  });

  const openCreateModal = () => {
    setEditingCategory(null);
    setName('');
    setDescription('');
    setImage('');
    setDepartment(CatalogDepartment.OTHER);
    setParentId('');
    setProductTypeHint('GENERAL');
    setCustomFields([]);
    setIsActive(true);
    setSortOrder(0);
    setIsModalOpen(true);
  };

  const openEditModal = (cat: any) => {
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
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingCategory(null);
  };

  const addCustomField = () => {
    setCustomFields((prev) => [
      ...prev,
      { key: '', label: '', type: 'text', placeholder: '', options: [] },
    ]);
  };

  const updateCustomField = (index: number, patch: Partial<AttributeFieldDefinition>) => {
    setCustomFields((prev) =>
      prev.map((f, i) => {
        if (i !== index) return f;
        const next = { ...f, ...patch };
        if (patch.label !== undefined && !f.key) {
          next.key = patch.label
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '');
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

  const filteredCategories = categories
    .filter((cat: any) => {
      const matchesSearch =
        cat.name.toLowerCase().includes(search.toLowerCase()) ||
        (cat.description && cat.description.toLowerCase().includes(search.toLowerCase())) ||
        (cat.slug && cat.slug.toLowerCase().includes(search.toLowerCase()));

      const matchesDepartment =
        !departmentFilter ||
        normalizeDepartmentKey(cat.department) === normalizeDepartmentKey(departmentFilter);

      if (status === 'active') return matchesSearch && matchesDepartment && cat.isActive === true;
      if (status === 'inactive') return matchesSearch && matchesDepartment && cat.isActive === false;
      return matchesSearch && matchesDepartment;
    })
    .sort((a: any, b: any) => {
      const deptA = normalizeDepartmentKey(a.department);
      const deptB = normalizeDepartmentKey(b.department);
      if (deptA !== deptB) return deptA.localeCompare(deptB);
      const groupA = a.parent?.name || a.name;
      const groupB = b.parent?.name || b.name;
      if (groupA !== groupB) return groupA.localeCompare(groupB);
      if (!a.parent && b.parent) return -1;
      if (a.parent && !b.parent) return 1;
      return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    });

  const departmentCounts = CATALOG_DEPARTMENTS.reduce((acc, dept) => {
    acc[dept.value] = categories.filter(
      (c: any) => c.isActive !== false && normalizeDepartmentKey(c.department) === dept.value
    ).length;
    return acc;
  }, {} as Record<string, number>);

  const parentCandidates = categories.filter(
    (c: any) => !editingCategory || c.id !== editingCategory.id
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary-container">Departments &amp; Categories</h1>
          <p className="text-sm text-on-secondary-container mt-1">
            Organize products by department, hierarchy, and category-specific attribute templates
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-primary-container px-4 py-2 text-sm font-medium text-white hover:bg-primary-container/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Category
        </button>
      </div>

      {/* Six Canonical Departments Quick Switcher */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setDepartmentFilter('')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
            !departmentFilter
              ? 'bg-primary-container text-white border-primary-container'
              : 'bg-background text-primary-container border-outline-variant hover:bg-surface-container'
          }`}
        >
          All Departments ({categories.filter((c: any) => c.isActive !== false).length})
        </button>
        {CATALOG_DEPARTMENTS.map((dept) => {
          const isSelected = departmentFilter === dept.value;
          return (
            <button
              key={dept.value}
              type="button"
              onClick={() => setDepartmentFilter(isSelected ? '' : dept.value)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                isSelected
                  ? 'bg-primary-container text-white border-primary-container'
                  : 'bg-background text-primary-container border-outline-variant hover:bg-surface-container'
              }`}
            >
              {dept.shortLabel} ({departmentCounts[dept.value] ?? 0})
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-outline-variant bg-background overflow-hidden">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 p-4 border-b border-outline-variant bg-surface-container/30">
          <AdminSearchBar
            value={search}
            onChange={(v) => setSearch(v)}
            placeholder="Search categories or slugs..."
            className="w-full lg:w-72"
          />
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="rounded-md border border-outline-variant bg-white dark:bg-[#1a1613] px-3 py-1.5 text-xs font-medium text-primary-container outline-none"
            >
              <option value="">All Departments</option>
              {CATALOG_DEPARTMENTS.map((dept) => (
                <option key={dept.value} value={dept.value}>
                  {dept.shortLabel}
                </option>
              ))}
            </select>
            <AdminFilterBar
              label="Status"
              options={[
                { label: 'All', value: '' },
                { label: 'Active', value: 'active' },
                { label: 'Inactive', value: 'inactive' },
              ]}
              value={status}
              onChange={(v) => setStatus(v)}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="p-4"><AdminSkeleton className="h-96 w-full" /></div>
        ) : filteredCategories.length === 0 ? (
          <AdminEmptyState
            icon={Tags}
            title="No categories found"
            description={search || status || departmentFilter ? 'Try adjusting your search or filter criteria.' : 'Start by creating a category for your storefront.'}
            action={
              !search && !status && !departmentFilter && (
                <button
                  onClick={openCreateModal}
                  className="mt-4 inline-flex items-center justify-center rounded-md border border-outline-variant px-4 py-2 text-sm font-medium text-primary-container hover:bg-surface-container transition-colors"
                >
                  Create your first category
                </button>
              )
            }
          />
        ) : (
          <AdminTable>
            <AdminTableHeader>
              <AdminTableRow>
                <AdminTableHead>Category</AdminTableHead>
                <AdminTableHead>Department</AdminTableHead>
                <AdminTableHead>Template</AdminTableHead>
                <AdminTableHead>Products</AdminTableHead>
                <AdminTableHead>Status</AdminTableHead>
                <AdminTableHead className="text-right">Actions</AdminTableHead>
              </AdminTableRow>
            </AdminTableHeader>
            <AdminTableBody>
              {filteredCategories.map((cat: any) => {
                const tpl = PRODUCT_TYPE_LIST.find((t) => t.key === cat.productTypeHint);
                return (
                  <AdminTableRow key={cat.id}>
                    <AdminTableCell>
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-surface-container overflow-hidden border border-outline-variant shrink-0">
                          {cat.image ? (
                            <img src={cat.image} alt={cat.name} className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-on-secondary-container/50">
                              <Tags className="h-4 w-4" />
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="font-semibold text-primary-container flex items-center gap-1.5">
                            {cat.parent && (
                              <span className="text-xs font-normal text-on-secondary-container flex items-center gap-1">
                                <FolderTree className="h-3 w-3" /> {cat.parent.name} /
                              </span>
                            )}
                            <span>{cat.name}</span>
                          </div>
                          <p className="text-[11px] font-mono text-on-secondary-container">/{cat.slug}</p>
                        </div>
                      </div>
                    </AdminTableCell>
                    <AdminTableCell>
                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-surface-container text-xs font-medium text-primary-container">
                        {DEPARTMENT_LABEL_MAP[normalizeDepartmentKey(cat.department)] || DEPARTMENT_LABEL_MAP[cat.department] || cat.department || 'Other'}
                      </span>
                    </AdminTableCell>
                    <AdminTableCell className="text-xs text-on-secondary-container">
                      {tpl ? tpl.label : cat.productTypeHint || 'Auto-detected'}
                    </AdminTableCell>
                    <AdminTableCell className="font-mono text-xs">
                      {cat._count?.products ?? 0}
                    </AdminTableCell>
                    <AdminTableCell>
                      <AdminBadge variant={cat.isActive ? 'success' : 'default'}>
                        {cat.isActive ? 'Active' : 'Inactive'}
                      </AdminBadge>
                    </AdminTableCell>
                    <AdminTableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => toggleMutation.mutate(cat.id)}
                          disabled={toggleMutation.isPending}
                          title={cat.isActive ? 'Deactivate category' : 'Activate category'}
                          className="inline-flex items-center justify-center p-2 text-on-secondary-container hover:bg-surface-container rounded-md transition-colors"
                        >
                          {cat.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4 text-emerald-700" />}
                        </button>
                        <button
                          onClick={() => openEditModal(cat)}
                          title="Edit category"
                          className="inline-flex items-center justify-center p-2 text-on-secondary-container hover:bg-surface-container rounded-md transition-colors"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeletingId(cat.id)}
                          title="Delete category"
                          className="inline-flex items-center justify-center p-2 text-on-secondary-container hover:bg-[#fce8e6] hover:text-[#c5221f] rounded-md transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </AdminTableCell>
                  </AdminTableRow>
                );
              })}
            </AdminTableBody>
          </AdminTable>
        )}
      </div>

      {/* Edit / Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-xl bg-background border border-outline-variant shadow-xl overflow-hidden my-8">
            <div className="flex items-center justify-between border-b border-outline-variant px-6 py-4 bg-surface-container/20">
              <h2 className="font-serif text-lg font-bold text-primary-container">
                {editingCategory ? `Edit Category: ${editingCategory.name}` : 'Create Category'}
              </h2>
              <button onClick={closeModal} className="text-on-secondary-container hover:text-primary-container">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    Category Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-md border border-[#c8b5aa] bg-transparent px-3.5 py-2 text-sm text-[#1f1610] placeholder-[#8f7e73] outline-none"
                    placeholder="e.g. Men's Shirts, Women's Bikinis, Lippan Art"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    Department / Audience *
                  </label>
                  <select
                    value={normalizeDepartmentKey(department)}
                    onChange={(e) => setDepartment(toDbDepartment(e.target.value))}
                    className="w-full rounded-md border border-[#c8b5aa] bg-white px-3.5 py-2 text-sm text-[#1f1610] outline-none"
                  >
                    {CATALOG_DEPARTMENTS.map((dept) => (
                      <option key={dept.value} value={dept.value}>
                        {dept.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    Parent Category (Optional)
                  </label>
                  <select
                    value={parentId}
                    onChange={(e) => setParentId(e.target.value)}
                    className="w-full rounded-md border border-[#c8b5aa] bg-white px-3.5 py-2 text-sm text-[#1f1610] outline-none"
                  >
                    <option value="">— Top-Level Category —</option>
                    {parentCandidates.map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({DEPARTMENT_LABEL_MAP[normalizeDepartmentKey(c.department)] || 'Other'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    Product Specification Template
                  </label>
                  <select
                    value={productTypeHint}
                    onChange={(e) => setProductTypeHint(e.target.value)}
                    className="w-full rounded-md border border-[#c8b5aa] bg-white px-3.5 py-2 text-sm text-[#1f1610] outline-none"
                  >
                    {PRODUCT_TYPE_LIST.map((tpl) => (
                      <option key={tpl.key} value={tpl.key}>
                        {tpl.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="w-full rounded-md border border-[#c8b5aa] bg-transparent px-3.5 py-2 text-sm text-[#1f1610] placeholder-[#8f7e73] outline-none"
                  placeholder="Describe products belonging to this category..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    Image URL (Optional)
                  </label>
                  <input
                    type="text"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    className="w-full rounded-md border border-[#c8b5aa] bg-transparent px-3.5 py-2 text-sm text-[#1f1610] placeholder-[#8f7e73] outline-none"
                    placeholder="https://... or /assets/..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#4e3c30] mb-1.5">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                    min={0}
                    className="w-full rounded-md border border-[#c8b5aa] bg-transparent px-3.5 py-2 text-sm text-[#1f1610] outline-none"
                  />
                </div>
              </div>

              {/* Optional Custom Attribute Schema for this Category */}
              <div className="rounded-lg border border-[#c8b5aa]/50 bg-[#fef8f3]/60 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#4e3c30]">
                      Category-Specific Extra Attributes (Optional)
                    </h3>
                    <p className="text-[11px] text-[#786455]">
                      Add custom specification fields shown in Product Create/Edit for this category.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addCustomField}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#c8b5aa] text-xs font-medium text-[#4e3c30] hover:bg-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Attribute
                  </button>
                </div>

                {customFields.map((field, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-white p-2 rounded border border-[#c8b5aa]/40">
                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) => updateCustomField(idx, { label: e.target.value })}
                      placeholder="Label (e.g. Waist Rise)"
                      className="col-span-4 px-2 py-1.5 text-xs border border-[#c8b5aa]/60 rounded"
                    />
                    <select
                      value={field.type}
                      onChange={(e) => updateCustomField(idx, { type: e.target.value as any })}
                      className="col-span-3 px-2 py-1.5 text-xs border border-[#c8b5aa]/60 rounded bg-white"
                    >
                      <option value="text">Text</option>
                      <option value="select">Dropdown</option>
                      <option value="number">Number</option>
                      <option value="boolean">Yes/No</option>
                    </select>
                    <input
                      type="text"
                      value={
                        field.type === 'select'
                          ? (field.options || []).join(', ')
                          : field.placeholder || ''
                      }
                      onChange={(e) =>
                        field.type === 'select'
                          ? updateCustomField(idx, {
                              options: e.target.value.split(',').map((s) => s.trim()),
                            })
                          : updateCustomField(idx, { placeholder: e.target.value })
                      }
                      placeholder={field.type === 'select' ? 'Options (comma-separated)' : 'Placeholder text'}
                      className="col-span-4 px-2 py-1.5 text-xs border border-[#c8b5aa]/60 rounded"
                    />
                    <button
                      type="button"
                      onClick={() => removeCustomField(idx)}
                      className="col-span-1 flex justify-center text-[#c62828] hover:opacity-75"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-[#c8b5aa] text-primary-container focus:ring-0"
                />
                <span className="text-sm font-semibold text-[#3c2b1e]">
                  Active (available in Product Forms and visible on Storefront)
                </span>
              </label>

              <div className="flex justify-end gap-3 pt-4 border-t border-outline-variant">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-md border border-outline-variant text-sm font-medium text-primary-container hover:bg-surface-container transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="px-4 py-2 rounded-md bg-primary-container text-sm font-medium text-white hover:bg-primary-container/90 transition-colors disabled:opacity-50"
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
