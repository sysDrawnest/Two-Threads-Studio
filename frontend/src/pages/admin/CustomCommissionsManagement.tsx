import React, { useState, useEffect, useCallback } from 'react';
import { Eye, Palette, ExternalLink, Save, MapPin, PackageCheck, Scissors } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import {
  ALL_SERVICE_TYPES,
  COMMISSION_STATUS_META,
  CustomCommission,
  CustomCommissionStatus,
  FULFILMENT_METHODS,
  GARMENT_SOURCING_STATUSES,
  GARMENT_TYPES,
  TEXTILE_ITEM_TYPES,
  getFulfilmentLabel,
  getServiceTypeLabel,
} from '../../services/customCommissionService';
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
  AdminEmptyState,
  AdminDrawer,
} from '../../components/admin/ui';

const STATUS_FILTER_OPTIONS = [
  { label: 'All', value: '' },
  { label: 'Submitted', value: 'SUBMITTED' },
  { label: 'Under Review', value: 'UNDER_REVIEW' },
  { label: 'Needs Info', value: 'NEEDS_INFORMATION' },
  { label: 'Quoted', value: 'QUOTED' },
  { label: 'Accepted', value: 'ACCEPTED' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Declined', value: 'DECLINED' },
];

function summarizeCommission(item: CustomCommission): string {
  if (item.serviceType === 'PERSONALISED_GARMENT') {
    const parts = [item.garmentType, item.garmentSize, item.garmentColor].filter(Boolean);
    return parts.length > 0 ? parts.join(' · ') : 'Personalised Garment';
  }
  if (item.serviceType === 'DIY_KIT') {
    const parts = [item.diyKitSpecs?.preferredDesign, item.diyKitSpecs?.hoopSize].filter(Boolean);
    return parts.length > 0 ? parts.join(' · ') : 'DIY Embroidery Kit';
  }
  if (item.serviceType === 'TEXTILE_GIFT_ACCESSORY') {
    const parts = [item.textileItemType, item.personalisationText].filter(Boolean);
    return parts.length > 0 ? parts.join(' · ') : item.categoryLabel || 'Textile Gift';
  }
  const parts = [item.garmentSize, item.colorPalette, item.dimensions].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : getServiceTypeLabel(item.serviceType);
}

export const CustomCommissionsManagement: React.FC = () => {
  const [commissions, setCommissions] = useState<CustomCommission[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  // Filters
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [serviceTypeFilter, setServiceTypeFilter] = useState('');
  const [fulfilmentFilter, setFulfilmentFilter] = useState('');
  const [garmentTypeFilter, setGarmentTypeFilter] = useState('');
  const [textileItemFilter, setTextileItemFilter] = useState('');

  // Drawer detail & edit state
  const [selectedCommission, setSelectedCommission] = useState<CustomCommission | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editStatus, setEditStatus] = useState<CustomCommissionStatus>('SUBMITTED');
  const [editAdminNotes, setEditAdminNotes] = useState('');
  const [editSourcingStatus, setEditSourcingStatus] = useState('');
  const [editSourcingNotes, setEditSourcingNotes] = useState('');
  const [editSupplierDetails, setEditSupplierDetails] = useState('');
  const [editEstimatedCost, setEditEstimatedCost] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchCommissions = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await adminService.listCustomCommissions({
        page,
        limit: 15,
        status: statusFilter || undefined,
        serviceType: serviceTypeFilter || undefined,
        fulfilmentMethod: fulfilmentFilter || undefined,
        garmentType: garmentTypeFilter || undefined,
        textileItemType: textileItemFilter || undefined,
        search: search || undefined,
      });
      const data = res?.data || res;
      setCommissions(data?.commissions || []);
      if (data?.pagination) {
        setPagination(data.pagination);
      }
    } catch {
      toast.error('Failed to load custom commission requests');
    } finally {
      setLoading(false);
    }
  }, [
    page,
    search,
    statusFilter,
    serviceTypeFilter,
    fulfilmentFilter,
    garmentTypeFilter,
    textileItemFilter,
  ]);

  useEffect(() => {
    fetchCommissions();
  }, [fetchCommissions]);

  const populateDrawerFields = (commission: CustomCommission) => {
    setSelectedCommission(commission);
    setEditStatus(commission.status);
    setEditAdminNotes(commission.adminNotes || '');
    setEditSourcingStatus(commission.garmentSourcingStatus || '');
    setEditSourcingNotes(commission.sourcingNotes || '');
    setEditSupplierDetails(commission.supplierDetails || '');
    setEditEstimatedCost(
      commission.estimatedGarmentCost !== null && commission.estimatedGarmentCost !== undefined
        ? String(commission.estimatedGarmentCost)
        : ''
    );
  };

  const openDetail = async (id: string) => {
    setDetailLoading(true);
    try {
      const res: any = await adminService.getCustomCommission(id);
      const commission: CustomCommission = res?.data?.commission || res?.commission;
      if (commission) {
        populateDrawerFields(commission);
      }
    } catch {
      toast.error('Failed to load commission details');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSaveUpdate = async () => {
    if (!selectedCommission) return;

    if (editEstimatedCost !== '' && (Number.isNaN(Number(editEstimatedCost)) || Number(editEstimatedCost) < 0)) {
      toast.error('Estimated garment cost must be a valid non-negative amount.');
      return;
    }

    setSaving(true);
    try {
      const res: any = await adminService.updateCustomCommission(selectedCommission.id, {
        status: editStatus,
        adminNotes: editAdminNotes,
        garmentSourcingStatus: editSourcingStatus || null,
        sourcingNotes: editSourcingNotes || null,
        supplierDetails: editSupplierDetails || null,
        estimatedGarmentCost: editEstimatedCost === '' ? null : Number(editEstimatedCost),
      });
      const updated: CustomCommission = res?.data?.commission || res?.commission;
      if (updated) {
        populateDrawerFields(updated);
        setCommissions((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      }
      toast.success('Commission request updated');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update commission request');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-primary-container">
            Custom Commissions
          </h1>
          <p className="text-sm text-on-secondary-container mt-1">
            Review personalised garments, textile gifts, DIY kit enquiries, garment sourcing, and internal studio notes
          </p>
        </div>
        <div className="text-xs font-mono text-on-secondary-container">
          Total Requests: <span className="font-semibold text-primary-container">{pagination.total}</span>
        </div>
      </div>

      {/* Filters & Table Card */}
      <div className="rounded-xl border border-outline-variant bg-background overflow-hidden">
        <div className="flex flex-col gap-4 p-4 border-b border-outline-variant bg-surface-container/30">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <AdminSearchBar
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Search by reference, name, email or phone..."
              className="w-full xl:w-80"
            />

            <div className="flex flex-wrap items-center gap-3">
              {/* Service Type Filter */}
              <select
                aria-label="Filter by service type"
                value={serviceTypeFilter}
                onChange={(e) => {
                  setServiceTypeFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-outline-variant bg-background px-3 py-1.5 text-xs font-medium text-primary-container focus:outline-none focus:ring-1 focus:ring-primary-container"
              >
                <option value="">All Services</option>
                {ALL_SERVICE_TYPES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>

              {/* Fulfilment Method Filter */}
              <select
                aria-label="Filter by fulfilment method"
                value={fulfilmentFilter}
                onChange={(e) => {
                  setFulfilmentFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-outline-variant bg-background px-3 py-1.5 text-xs font-medium text-primary-container focus:outline-none focus:ring-1 focus:ring-primary-container"
              >
                <option value="">All Fulfilment Methods</option>
                {FULFILMENT_METHODS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>

              {/* Garment Type Filter */}
              <select
                aria-label="Filter by garment type"
                value={garmentTypeFilter}
                onChange={(e) => {
                  setGarmentTypeFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-outline-variant bg-background px-3 py-1.5 text-xs font-medium text-primary-container focus:outline-none focus:ring-1 focus:ring-primary-container"
              >
                <option value="">All Garment Types</option>
                {GARMENT_TYPES.filter((g) => g !== 'Other').map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>

              {/* Textile Item Type Filter */}
              <select
                aria-label="Filter by textile item type"
                value={textileItemFilter}
                onChange={(e) => {
                  setTextileItemFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-outline-variant bg-background px-3 py-1.5 text-xs font-medium text-primary-container focus:outline-none focus:ring-1 focus:ring-primary-container"
              >
                <option value="">All Textile Items</option>
                {TEXTILE_ITEM_TYPES.filter((t) => t !== 'Other Textile Keepsake').map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <AdminFilterBar
            label="Status"
            options={STATUS_FILTER_OPTIONS}
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
          />
        </div>

        {loading ? (
          <div className="p-4">
            <AdminSkeleton className="h-80 w-full" />
          </div>
        ) : commissions.length === 0 ? (
          <AdminEmptyState
            icon={Palette}
            title="No custom commissions found"
            description={
              search ||
              statusFilter ||
              serviceTypeFilter ||
              fulfilmentFilter ||
              garmentTypeFilter ||
              textileItemFilter
                ? 'Try adjusting your search or filter selections.'
                : 'Bespoke commission requests submitted by customers will appear here.'
            }
          />
        ) : (
          <>
            <AdminTable>
              <AdminTableHeader>
                <AdminTableRow>
                  <AdminTableHead>Reference</AdminTableHead>
                  <AdminTableHead>Customer</AdminTableHead>
                  <AdminTableHead>Service &amp; Summary</AdminTableHead>
                  <AdminTableHead>Fulfilment</AdminTableHead>
                  <AdminTableHead>Submitted</AdminTableHead>
                  <AdminTableHead>Status</AdminTableHead>
                  <AdminTableHead className="text-right">Action</AdminTableHead>
                </AdminTableRow>
              </AdminTableHeader>
              <AdminTableBody>
                {commissions.map((item) => {
                  const statusMeta = COMMISSION_STATUS_META[item.status] || {
                    label: item.status,
                    badgeVariant: 'default' as const,
                  };
                  return (
                    <AdminTableRow key={item.id}>
                      <AdminTableCell className="font-mono font-semibold text-primary-container">
                        {item.referenceNumber}
                      </AdminTableCell>
                      <AdminTableCell>
                        <div className="font-medium text-primary-container">{item.fullName}</div>
                        <div className="text-xs text-on-secondary-container">{item.email}</div>
                      </AdminTableCell>
                      <AdminTableCell>
                        <div className="text-xs font-semibold text-primary-container">
                          {item.serviceTypeLabel || getServiceTypeLabel(item.serviceType)}
                        </div>
                        <div className="text-[11px] text-on-secondary-container truncate max-w-[240px]">
                          {summarizeCommission(item)} · Qty {item.quantity}
                        </div>
                      </AdminTableCell>
                      <AdminTableCell>
                        <AdminBadge
                          variant={
                            item.fulfilmentMethod === 'STUDIO_VISIT'
                              ? 'terracotta'
                              : item.fulfilmentMethod === 'DIY_KIT'
                                ? 'sage'
                                : 'stone'
                          }
                        >
                          {item.fulfilmentMethodLabel || getFulfilmentLabel(item.fulfilmentMethod)}
                        </AdminBadge>
                      </AdminTableCell>
                      <AdminTableCell>
                        {new Date(item.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </AdminTableCell>
                      <AdminTableCell>
                        <AdminBadge variant={statusMeta.badgeVariant}>{statusMeta.label}</AdminBadge>
                      </AdminTableCell>
                      <AdminTableCell className="text-right">
                        <button
                          type="button"
                          onClick={() => openDetail(item.id)}
                          disabled={detailLoading}
                          className="inline-flex items-center gap-1.5 rounded-md border border-outline-variant px-3 py-1.5 text-xs font-medium text-primary-container hover:bg-surface-container transition-colors cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Review
                        </button>
                      </AdminTableCell>
                    </AdminTableRow>
                  );
                })}
              </AdminTableBody>
            </AdminTable>

            <AdminPagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          </>
        )}
      </div>

      {/* Detail Drawer */}
      <AdminDrawer
        isOpen={Boolean(selectedCommission)}
        onClose={() => setSelectedCommission(null)}
        title={
          selectedCommission
            ? `Commission ${selectedCommission.referenceNumber}`
            : 'Commission Details'
        }
        size="lg"
        footer={
          selectedCommission && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSelectedCommission(null)}
                className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-medium text-on-secondary-container hover:bg-surface-container cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleSaveUpdate}
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#ab5a46] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#83382a] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )
        }
      >
        {selectedCommission && (
          <div className="space-y-6 text-sm">
            {/* Status & Dates */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-outline-variant">
              <div className="flex flex-wrap items-center gap-2">
                <AdminBadge
                  variant={
                    COMMISSION_STATUS_META[selectedCommission.status]?.badgeVariant || 'default'
                  }
                >
                  {COMMISSION_STATUS_META[selectedCommission.status]?.label ||
                    selectedCommission.status}
                </AdminBadge>
                <AdminBadge variant="stone">
                  {selectedCommission.serviceTypeLabel ||
                    getServiceTypeLabel(selectedCommission.serviceType)}
                </AdminBadge>
                {selectedCommission.userId && <AdminBadge variant="sage">Registered Account</AdminBadge>}
              </div>
              <span className="text-xs text-on-secondary-container">
                Submitted{' '}
                {new Date(selectedCommission.createdAt).toLocaleString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>

            {/* Customer Contact Info */}
            <div className="rounded-lg border border-outline-variant bg-surface-container/30 p-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-on-secondary-container">
                Customer Contact
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="block text-on-secondary-container">Name</span>
                  <span className="font-medium text-primary-container">
                    {selectedCommission.fullName}
                  </span>
                </div>
                <div>
                  <span className="block text-on-secondary-container">Email</span>
                  <span className="font-medium text-primary-container break-all">
                    {selectedCommission.email}
                  </span>
                </div>
                <div>
                  <span className="block text-on-secondary-container">Phone</span>
                  <span className="font-medium text-primary-container">
                    {selectedCommission.phone}
                  </span>
                </div>
              </div>
            </div>

            {/* 1. Customer Requirements */}
            <div className="rounded-lg border border-outline-variant bg-surface-container/20 p-4 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-on-secondary-container">
                Customer Requirements
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="block text-on-secondary-container">Selected Service</span>
                  <span className="font-medium text-primary-container">
                    {selectedCommission.serviceTypeLabel ||
                      getServiceTypeLabel(selectedCommission.serviceType)}
                  </span>
                </div>
                <div>
                  <span className="block text-on-secondary-container">Quantity</span>
                  <span className="font-medium text-primary-container">
                    {selectedCommission.quantity}
                  </span>
                </div>

                {selectedCommission.serviceType === 'PERSONALISED_GARMENT' && (
                  <>
                    <div>
                      <span className="block text-on-secondary-container">Garment Type</span>
                      <span className="font-medium text-primary-container">
                        {selectedCommission.garmentType || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-on-secondary-container">Size &amp; Colour</span>
                      <span className="font-medium text-primary-container">
                        {selectedCommission.garmentSize || 'TBD'} ·{' '}
                        {selectedCommission.garmentColor || 'TBD'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-on-secondary-container">Fabric &amp; Fit</span>
                      <span className="font-medium text-primary-container">
                        {selectedCommission.fabricPreference || 'No preference'} ·{' '}
                        {selectedCommission.fitPreference || 'Standard'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-on-secondary-container">Embroidery Style</span>
                      <span className="font-medium text-primary-container">
                        {selectedCommission.embroideryStyle || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-on-secondary-container">Placement &amp; Size</span>
                      <span className="font-medium text-primary-container">
                        {selectedCommission.embroideryPlacement || 'TBD'} ·{' '}
                        {selectedCommission.embroideryDimensions ||
                          selectedCommission.dimensions ||
                          'TBD'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-on-secondary-container">Thread Colours</span>
                      <span className="font-medium text-primary-container">
                        {selectedCommission.threadColors || selectedCommission.colorPalette || 'TBD'}
                      </span>
                    </div>
                  </>
                )}

                {selectedCommission.serviceType === 'TEXTILE_GIFT_ACCESSORY' && (
                  <>
                    <div>
                      <span className="block text-on-secondary-container">Textile Item Type</span>
                      <span className="font-medium text-primary-container">
                        {selectedCommission.textileItemType || selectedCommission.categoryLabel || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-on-secondary-container">Gift Occasion</span>
                      <span className="font-medium text-primary-container">
                        {selectedCommission.giftOccasion || 'Not specified'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-on-secondary-container">Embroidery Style</span>
                      <span className="font-medium text-primary-container">
                        {selectedCommission.embroideryStyle || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-on-secondary-container">Preferred Colours</span>
                      <span className="font-medium text-primary-container">
                        {selectedCommission.colorPalette || selectedCommission.threadColors || 'TBD'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-on-secondary-container">Dimensions</span>
                      <span className="font-medium text-primary-container">
                        {selectedCommission.dimensions || 'Standard'}
                      </span>
                    </div>
                  </>
                )}

                {selectedCommission.serviceType === 'DIY_KIT' && (
                  <>
                    <div>
                      <span className="block text-on-secondary-container">Preferred Design</span>
                      <span className="font-medium text-primary-container">
                        {selectedCommission.diyKitSpecs?.preferredDesign || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-on-secondary-container">Hoop Size</span>
                      <span className="font-medium text-primary-container">
                        {selectedCommission.diyKitSpecs?.hoopSize ||
                          selectedCommission.dimensions ||
                          '—'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-on-secondary-container">Colour Palette</span>
                      <span className="font-medium text-primary-container">
                        {selectedCommission.diyKitSpecs?.colorPalette ||
                          selectedCommission.colorPalette ||
                          '—'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-on-secondary-container">Skill Level</span>
                      <span className="font-medium text-primary-container">
                        {selectedCommission.diyKitSpecs?.skillLevel || 'Not specified'}
                      </span>
                    </div>
                    {selectedCommission.diyKitSpecs?.additionalRequirements && (
                      <div className="sm:col-span-2">
                        <span className="block text-on-secondary-container">
                          Additional Kit Requirements
                        </span>
                        <span className="font-medium text-primary-container">
                          {selectedCommission.diyKitSpecs.additionalRequirements}
                        </span>
                      </div>
                    )}
                  </>
                )}

                {selectedCommission.serviceType !== 'PERSONALISED_GARMENT' &&
                  selectedCommission.serviceType !== 'TEXTILE_GIFT_ACCESSORY' &&
                  selectedCommission.serviceType !== 'DIY_KIT' && (
                    <>
                      {selectedCommission.garmentSize && (
                        <div>
                          <span className="block text-on-secondary-container">Size / Age</span>
                          <span className="font-medium text-primary-container">
                            {selectedCommission.garmentSize}
                          </span>
                        </div>
                      )}
                      {selectedCommission.colorPalette && (
                        <div>
                          <span className="block text-on-secondary-container">Preferred Colours</span>
                          <span className="font-medium text-primary-container">
                            {selectedCommission.colorPalette}
                          </span>
                        </div>
                      )}
                      {selectedCommission.dimensions && (
                        <div>
                          <span className="block text-on-secondary-container">Dimensions</span>
                          <span className="font-medium text-primary-container">
                            {selectedCommission.dimensions}
                          </span>
                        </div>
                      )}
                    </>
                  )}

                {selectedCommission.personalisationText && (
                  <div className="sm:col-span-2">
                    <span className="block text-on-secondary-container">
                      Personalisation Text / Initials
                    </span>
                    <span className="font-medium text-primary-container">
                      “{selectedCommission.personalisationText}”
                    </span>
                  </div>
                )}

                {selectedCommission.budgetRange && (
                  <div>
                    <span className="block text-on-secondary-container">Budget Range</span>
                    <span className="font-medium text-primary-container">
                      {selectedCommission.budgetRange}
                    </span>
                  </div>
                )}
                {selectedCommission.desiredCompletionDate && (
                  <div>
                    <span className="block text-on-secondary-container">
                      Desired Completion Date
                    </span>
                    <span className="font-medium text-primary-container">
                      {new Date(selectedCommission.desiredCompletionDate).toLocaleDateString(
                        'en-IN',
                        { day: 'numeric', month: 'short', year: 'numeric' }
                      )}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Customer Brief */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-on-secondary-container">
                Customer Brief
              </h3>
              <div className="rounded-lg border border-outline-variant bg-surface-container/10 p-4 text-xs sm:text-sm text-primary-container leading-relaxed whitespace-pre-line">
                {selectedCommission.description}
              </div>
            </div>

            {/* 2. Fulfilment Details */}
            <div className="rounded-lg border border-outline-variant bg-surface-container/20 p-4 space-y-2.5 text-xs">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-on-secondary-container flex items-center gap-1.5">
                {selectedCommission.fulfilmentMethod === 'STUDIO_VISIT' ? (
                  <MapPin className="w-3.5 h-3.5 text-[#ab5a46]" />
                ) : selectedCommission.fulfilmentMethod === 'DIY_KIT' ? (
                  <Scissors className="w-3.5 h-3.5 text-[#55695d]" />
                ) : (
                  <PackageCheck className="w-3.5 h-3.5 text-[#ab5a46]" />
                )}
                <span>Fulfilment Details</span>
              </h3>

              <p className="font-medium text-primary-container">
                {selectedCommission.fulfilmentMethodLabel ||
                  getFulfilmentLabel(selectedCommission.fulfilmentMethod)}
              </p>

              {selectedCommission.fulfilmentMethod === 'STUDIO_VISIT' &&
                (selectedCommission.preferredVisitDate ||
                  selectedCommission.preferredVisitTime ||
                  selectedCommission.visitNotes) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {selectedCommission.preferredVisitDate && (
                      <div>
                        <span className="block text-on-secondary-container">Preferred Visit Date</span>
                        <span className="text-primary-container">
                          {new Date(selectedCommission.preferredVisitDate).toLocaleDateString(
                            'en-IN',
                            { day: 'numeric', month: 'short', year: 'numeric' }
                          )}
                        </span>
                      </div>
                    )}
                    {selectedCommission.preferredVisitTime && (
                      <div>
                        <span className="block text-on-secondary-container">Preferred Visit Time</span>
                        <span className="text-primary-container">
                          {selectedCommission.preferredVisitTime}
                        </span>
                      </div>
                    )}
                    {selectedCommission.visitNotes && (
                      <div className="sm:col-span-2">
                        <span className="block text-on-secondary-container">Visit Notes</span>
                        <span className="text-primary-container">{selectedCommission.visitNotes}</span>
                      </div>
                    )}
                  </div>
                )}

              {selectedCommission.fulfilmentMethod === 'STUDIO_SOURCED_ONLINE' && (
                <p className="text-on-secondary-container">
                  Online request — studio to verify garment/item availability and supplier stock before issuing a quotation.
                </p>
              )}
            </div>

            {/* Reference Images */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-on-secondary-container">
                Reference Images ({selectedCommission.referenceImages?.length || 0})
              </h3>
              {!selectedCommission.referenceImages ||
              selectedCommission.referenceImages.length === 0 ? (
                <p className="text-xs text-on-secondary-container italic">
                  No reference images attached.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {selectedCommission.referenceImages.map((img, idx) => (
                    <a
                      key={`${img.filename}-${idx}`}
                      href={img.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group relative aspect-square rounded-lg overflow-hidden border border-outline-variant bg-surface-container"
                    >
                      <img
                        src={img.url}
                        alt={`Reference ${idx + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs gap-1">
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* 3. Admin-Only Studio & Garment Sourcing Controls */}
            <div className="rounded-lg border border-[#ab5a46]/40 bg-[#fef8f3] dark:bg-[#1e1610] p-4 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#ab5a46]">
                Admin-Only Studio &amp; Sourcing Controls (Hidden from Customer)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="admin-cc-status"
                    className="block text-xs font-medium text-primary-container mb-1.5"
                  >
                    Commission Status
                  </label>
                  <select
                    id="admin-cc-status"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as CustomCommissionStatus)}
                    className="w-full rounded-lg border border-outline-variant bg-background px-3 py-2 text-xs sm:text-sm text-primary-container focus:outline-none focus:ring-1 focus:ring-[#ab5a46]"
                  >
                    <option value="SUBMITTED">Submitted</option>
                    <option value="UNDER_REVIEW">Under Review</option>
                    <option value="NEEDS_INFORMATION">Needs Information</option>
                    <option value="QUOTED">Quoted</option>
                    <option value="ACCEPTED">Accepted</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="DECLINED">Declined</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="admin-cc-sourcing-status"
                    className="block text-xs font-medium text-primary-container mb-1.5"
                  >
                    Garment / Material Sourcing Status
                  </label>
                  <select
                    id="admin-cc-sourcing-status"
                    value={editSourcingStatus}
                    onChange={(e) => setEditSourcingStatus(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant bg-background px-3 py-2 text-xs sm:text-sm text-primary-container focus:outline-none focus:ring-1 focus:ring-[#ab5a46]"
                  >
                    <option value="">-- Select Sourcing Status --</option>
                    {GARMENT_SOURCING_STATUSES.map((st) => (
                      <option key={st.value} value={st.value}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="admin-cc-supplier"
                    className="block text-xs font-medium text-primary-container mb-1.5"
                  >
                    Supplier Details (Internal)
                  </label>
                  <input
                    id="admin-cc-supplier"
                    type="text"
                    value={editSupplierDetails}
                    onChange={(e) => setEditSupplierDetails(e.target.value)}
                    placeholder="Supplier name, SKU or contact"
                    className="w-full rounded-lg border border-outline-variant bg-background px-3 py-2 text-xs sm:text-sm text-primary-container focus:outline-none focus:ring-1 focus:ring-[#ab5a46]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-cc-cost"
                    className="block text-xs font-medium text-primary-container mb-1.5"
                  >
                    Estimated Garment Purchase Cost (₹, Internal)
                  </label>
                  <input
                    id="admin-cc-cost"
                    type="number"
                    min="0"
                    step="0.01"
                    value={editEstimatedCost}
                    onChange={(e) => setEditEstimatedCost(e.target.value)}
                    placeholder="e.g. 950"
                    className="w-full rounded-lg border border-outline-variant bg-background px-3 py-2 text-xs sm:text-sm text-primary-container focus:outline-none focus:ring-1 focus:ring-[#ab5a46]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-cc-sourcing-notes"
                  className="block text-xs font-medium text-primary-container mb-1.5"
                >
                  Garment Sourcing Notes (Internal)
                </label>
                <textarea
                  id="admin-cc-sourcing-notes"
                  rows={2}
                  value={editSourcingNotes}
                  onChange={(e) => setEditSourcingNotes(e.target.value)}
                  placeholder="Availability confirmation, fabric swatch notes, or alternative options..."
                  className="w-full rounded-lg border border-outline-variant bg-background px-3 py-2 text-xs sm:text-sm text-primary-container focus:outline-none focus:ring-1 focus:ring-[#ab5a46]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-cc-notes"
                  className="block text-xs font-medium text-primary-container mb-1.5"
                >
                  Internal Studio Notes
                </label>
                <textarea
                  id="admin-cc-notes"
                  rows={3}
                  value={editAdminNotes}
                  onChange={(e) => setEditAdminNotes(e.target.value)}
                  placeholder="General review notes, stitch feasibility, follow-up details..."
                  className="w-full rounded-lg border border-outline-variant bg-background px-3 py-2 text-xs sm:text-sm text-primary-container focus:outline-none focus:ring-1 focus:ring-[#ab5a46]"
                />
              </div>
            </div>
          </div>
        )}
      </AdminDrawer>
    </div>
  );
};

export default CustomCommissionsManagement;
