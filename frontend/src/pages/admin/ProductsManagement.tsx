import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Edit, Plus, Trash2, Upload, Download } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { CATALOG_DEPARTMENTS, DEPARTMENT_LABEL_MAP } from '../../config/catalogTaxonomy';
import ProductImportModal, { getCatalogExportUrl } from '../../components/admin/ProductImportModal';
import {
  AdminTable,
  AdminTableBody,
  AdminTableCell,
  AdminTableHead,
  AdminTableHeader,
  AdminTableRow,
  AdminBadge,
  AdminPagination,
  AdminSearchBar,
  AdminFilterBar,
  AdminSkeleton,
  AdminEmptyState
} from '../../components/admin/ui';

export const ProductsManagement: React.FC = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [department, setDepartment] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: catResponse } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => adminService.listCategoriesAdmin(),
    staleTime: 0,
  });
  const categories = catResponse?.categories || [];

  const { data: response, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-products', { page, search, status, department, categoryId }],
    queryFn: async () => {
      const res = await adminService.listProducts({
        page,
        limit: 15,
        search,
        status: status || undefined,
        department: department || undefined,
        category: categoryId || undefined,
      });
      return res;
    },
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to archive "${name}"?`)) return;
    try {
      await adminService.deleteProduct(id);
      toast.success(`Product "${name}" archived successfully.`);
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    } catch (err: any) {
      toast.error(err.message || 'Failed to archive product.');
    }
  };

  const statusOptions = [
    { label: 'All', value: '' },
    { label: 'Active', value: 'ACTIVE' },
    { label: 'Draft', value: 'DRAFT' },
    { label: 'Archived', value: 'ARCHIVED' },
  ];

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl font-bold text-primary-container">Products</h1>
            <p className="text-sm text-on-secondary-container mt-1">Manage your catalog, pricing, and visibility</p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={getCatalogExportUrl({ status: status || undefined, search: search || undefined })}
              download
              className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </a>
            <button
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-700 hover:bg-amber-100 transition-colors"
            >
              <Upload className="h-4 w-4" />
              Import
            </button>
            <Link
              to="/admin/products/new"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-primary-container px-4 py-2 text-sm font-medium text-white hover:bg-primary-container/90 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Add Product
            </Link>
          </div>
        </div>

        <div className="rounded-xl border border-outline-variant bg-background overflow-hidden">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 p-4 border-b border-outline-variant bg-surface-container/30">
            <AdminSearchBar
              value={search}
              onChange={(v) => { setSearch(v); setPage(1); }}
              placeholder="Search products by name, SKU, or type..."
              className="w-full lg:w-72"
            />
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={department}
                onChange={(e) => { setDepartment(e.target.value); setPage(1); }}
                className="rounded-md border border-outline-variant bg-white dark:bg-[#1a1613] px-3 py-1.5 text-xs font-medium text-primary-container outline-none"
              >
                <option value="">All Departments</option>
                {CATALOG_DEPARTMENTS.map((d) => (
                  <option key={d.value} value={d.value}>{d.shortLabel}</option>
                ))}
              </select>
              <select
                value={categoryId}
                onChange={(e) => { setCategoryId(e.target.value); setPage(1); }}
                className="rounded-md border border-outline-variant bg-white dark:bg-[#1a1613] px-3 py-1.5 text-xs font-medium text-primary-container outline-none"
              >
                <option value="">All Categories</option>
                {categories.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name}{c.isActive === false ? ' (Inactive)' : ''}
                  </option>
                ))}
              </select>
              <AdminFilterBar
                label="Status"
                options={statusOptions}
                value={status}
                onChange={(v) => { setStatus(v); setPage(1); }}
              />
            </div>
          </div>

          {isError ? (
            <div className="p-8 text-center bg-[#fce8e6]/40 border border-[#f5c6cb] rounded-lg m-4 text-[#c5221f]">
              <p className="font-semibold text-base mb-1">Failed to load catalog products</p>
              <p className="text-xs font-mono mb-4">{(error as any)?.message || String(error)}</p>
              <button
                type="button"
                onClick={() => refetch()}
                className="px-4 py-2 text-xs font-medium bg-[#c5221f] text-white rounded-md hover:bg-[#a81a17] transition-colors"
              >
                Retry Connection
              </button>
            </div>
          ) : isLoading ? (
            <div className="p-4"><AdminSkeleton className="h-96 w-full" /></div>
          ) : (() => {
            const resObj = response as any;
            const productsList: any[] = Array.isArray(resObj)
              ? resObj
              : resObj?.products || resObj?.data?.products || (Array.isArray(resObj?.data) ? resObj.data : []);
            const paginationData = resObj?.pagination || resObj?.data?.pagination;

            if (productsList.length === 0) {
              return (
                <AdminEmptyState
                  icon={Package}
                  title="No products found"
                  description={search || status ? "Try adjusting your filters" : "You haven't added any products to your catalog yet."}
                  action={
                    !search && !status && (
                      <Link to="/admin/products/new" className="mt-4 inline-flex items-center justify-center rounded-md border border-outline-variant px-4 py-2 text-sm font-medium text-primary-container hover:bg-surface-container transition-colors">
                        Add your first product
                      </Link>
                    )
                  }
                />
              );
            }

            return (
              <>
                <AdminTable>
                  <AdminTableHeader>
                    <AdminTableRow>
                      <AdminTableHead>Product</AdminTableHead>
                      <AdminTableHead>Department &amp; Category</AdminTableHead>
                      <AdminTableHead>Variants / Stock</AdminTableHead>
                      <AdminTableHead>Price</AdminTableHead>
                      <AdminTableHead>Status</AdminTableHead>
                      <AdminTableHead className="text-right">Actions</AdminTableHead>
                    </AdminTableRow>
                  </AdminTableHeader>
                  <AdminTableBody>
                    {productsList.map((product: any) => (
                      <AdminTableRow key={product.id}>
                        <AdminTableCell>
                          <div className="flex items-center gap-4">
                            <div className="h-10 w-10 rounded-md bg-surface-container flex-shrink-0 overflow-hidden">
                              {product.images && product.images.length > 0 ? (
                                <img src={product.images[0].url} alt={product.name} className="h-full w-full object-cover" />
                              ) : product.ogImageUrl ? (
                                <img src={product.ogImageUrl} alt={product.name} className="h-full w-full object-cover" />
                              ) : (
                                <div className="h-full w-full flex items-center justify-center text-on-secondary-container/50">
                                  <Package className="h-5 w-5" />
                                </div>
                              )}
                            </div>
                            <div>
                              <p className="font-medium text-primary-container">{product.name}</p>
                              <p className="text-xs text-on-secondary-container">SKU: {product.sku || 'N/A'}</p>
                            </div>
                          </div>
                        </AdminTableCell>
                        <AdminTableCell>
                          <div className="space-y-0.5">
                            <span className="text-[10px] uppercase tracking-wider font-semibold text-[#8b6f5c] block">
                              {DEPARTMENT_LABEL_MAP[product.department || product.category?.department || 'OTHER'] || 'Other'}
                            </span>
                            <span className="text-sm text-primary-container">
                              {product.category?.name || 'Uncategorized'}
                            </span>
                          </div>
                        </AdminTableCell>
                        <AdminTableCell>
                          <div className="text-xs">
                            <span className="font-mono font-medium text-primary-container">
                              {product.stockQuantity ?? 0} in stock
                            </span>
                            {Array.isArray(product.variants) && product.variants.length > 0 && (
                              <span className="block text-[11px] text-on-secondary-container">
                                {product.variants.filter((v: any) => v.isActive !== false).length} variant(s)
                              </span>
                            )}
                          </div>
                        </AdminTableCell>
                        <AdminTableCell className="font-medium">
                          ₹{product.price}
                        </AdminTableCell>
                        <AdminTableCell>
                          <AdminBadge variant={product.status === 'ACTIVE' ? 'success' : product.status === 'DRAFT' ? 'warning' : 'default'}>
                            {product.status}
                          </AdminBadge>
                        </AdminTableCell>
                        <AdminTableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              to={`/admin/products/${product.id}/edit`}
                              className="inline-flex items-center justify-center p-2 text-on-secondary-container hover:bg-surface-container rounded-md transition-colors"
                            >
                              <Edit className="h-4 w-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(product.id, product.name)}
                              className="inline-flex items-center justify-center p-2 text-on-secondary-container hover:bg-[#fce8e6] hover:text-[#c5221f] rounded-md transition-colors"
                              title="Archive Product"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </AdminTableCell>
                      </AdminTableRow>
                    ))}
                  </AdminTableBody>
                </AdminTable>
                <AdminPagination
                  currentPage={page}
                  totalPages={paginationData?.totalPages || 1}
                  onPageChange={setPage}
                />
              </>
            );
          })()}

        </div>
      </div>

      {/* Bulk Import Modal */}
      <ProductImportModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['admin-products'] });
          toast.success('Products imported successfully!');
        }}
      />
    </>
  );
};
