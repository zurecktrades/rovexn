import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Search,
  Printer,
  ExternalLink,
  Package,
  Truck,
  CheckCircle2,
  RefreshCw,
  ArrowUpRight,
  ArrowRight,
  PackageOpen,
  Clock3,
  AlertTriangle,
  X,
} from 'lucide-react';
import Navbar from '../../components/Navbar';
import BookShipmentModal from '../../components/BookShipmentModal';
import WaybillModal from '../../components/WaybillModal';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';

const FILTERS = [
  'ALL',
  'PICKED_UP',
  'OUT_FOR_DELIVERY',
  'IN_TRANSIT',
  'CUSTOMS_HOLD',
  'DELIVERED',
  'EXCEPTION',
];

const formatStatus = (status) =>
  (status || 'PICKED_UP')
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (character) => character.toUpperCase());

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const getPaymentBadge = (status) => {
  const normalized = (status || 'unpaid').toLowerCase();

  if (normalized === 'paid') {
    return {
      label: 'Paid',
      className: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    };
  }

  if (normalized === 'confirming' || normalized === 'pending') {
    return {
      label: 'Confirming',
      className: 'bg-amber-50 text-amber-700 ring-amber-200',
    };
  }

  return {
    label: formatStatus(normalized),
    className: 'bg-slate-100 text-slate-600 ring-slate-200',
  };
};

const getShipmentStatus = (shipment) => {
  if (shipment.customs_status === 'held' || shipment.current_status === 'CUSTOMS_HOLD') {
    return {
      label: 'Held at customs',
      className: 'bg-amber-50 text-amber-700 ring-amber-200',
      dot: 'bg-amber-500',
    };
  }

  if (shipment.current_status === 'DELIVERED') {
    return {
      label: 'Delivered',
      className: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
      dot: 'bg-emerald-500',
    };
  }

  if (shipment.current_status === 'EXCEPTION') {
    return {
      label: 'Exception',
      className: 'bg-red-50 text-red-700 ring-red-200',
      dot: 'bg-red-500',
    };
  }

  const normalized = shipment.current_status === 'CREATED' ? 'PICKED_UP' : shipment.current_status;

  return {
    label: formatStatus(normalized),
    className: 'bg-blue-50 text-blue-700 ring-blue-200',
    dot: 'bg-blue-500',
  };
};

const containerMotion = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemMotion = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function CustomerDashboard() {
  const { user, profile } = useAuthStore();
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedWaybill, setSelectedWaybill] = useState(null);

  const loadShipments = useCallback(async (isRefresh = false) => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setLoadError('');

    try {
      const { data, error } = await supabase
        .from('shipments')
        .select('*')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setShipments(data || []);
    } catch (error) {
      console.error('Unable to load shipments:', error);
      setLoadError('We could not load your shipments. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadShipments();
  }, [loadShipments]);

  const filteredShipments = useMemo(() => {
    const q = search.trim().toLowerCase();

    return shipments.filter((shipment) => {
      const isHeld =
        shipment.customs_status === 'held' ||
        shipment.current_status === 'CUSTOMS_HOLD';
      const effectiveStatus =
        shipment.current_status === 'CREATED' ? 'PICKED_UP' : shipment.current_status;

      const matchesStatus =
        filter === 'ALL' ||
        (filter === 'CUSTOMS_HOLD'
          ? isHeld
          : effectiveStatus === filter);

      const matchesQuery =
        !q ||
        shipment.tracking_number?.toLowerCase().includes(q) ||
        shipment.receiver_name?.toLowerCase().includes(q) ||
        shipment.origin_zone?.toLowerCase().includes(q) ||
        shipment.destination_zone?.toLowerCase().includes(q) ||
        shipment.origin_port?.toLowerCase().includes(q) ||
        shipment.destination_port?.toLowerCase().includes(q) ||
        shipment.transport_mode?.toLowerCase().includes(q);

      return matchesStatus && matchesQuery;
    });
  }, [shipments, filter, search]);

  const stats = useMemo(() => {
    const total = shipments.length;
    const delivered = shipments.filter(
      (shipment) => shipment.current_status === 'DELIVERED'
    ).length;
    const attention = shipments.filter(
      (shipment) =>
        shipment.current_status === 'EXCEPTION' ||
        shipment.current_status === 'CUSTOMS_HOLD' ||
        shipment.customs_status === 'held'
    ).length;
    const active = total - delivered;

    return { total, active, delivered, attention };
  }, [shipments]);

  const firstName = profile?.full_name?.trim()?.split(/\s+/)[0] || 'there';

  return (
    <div className="flex min-h-screen flex-col bg-page text-primary">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <motion.section
          initial="hidden"
          animate="visible"
          variants={containerMotion}
          className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"
        >
          <motion.div variants={itemMotion}>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-primary sm:text-3xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-secondary">
              Manage your shipments, follow delivery progress and access your shipping documents.
            </p>
          </motion.div>

          <motion.div variants={itemMotion} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadShipments(true)}
              disabled={loading || refreshing}
              title="Refresh shipments"
              aria-label="Refresh shipments"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-card text-secondary transition hover:border-brand-orange hover:text-brand-orange disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setBookingOpen(true)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-orange px-4 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-brand-orange-hover"
            >
              <Plus className="h-4 w-4" />
              Book shipment
            </button>
          </motion.div>
        </motion.section>

        <motion.section
          variants={containerMotion}
          initial="hidden"
          animate="visible"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {[
            {
              label: 'Total shipments',
              value: stats.total,
              icon: Package,
              note: 'All shipments booked',
              iconStyle: 'bg-blue-50 text-blue-700',
            },
            {
              label: 'In progress',
              value: stats.active,
              icon: Truck,
              note: 'Not yet delivered',
              iconStyle: 'bg-orange-50 text-brand-orange',
            },
            {
              label: 'Delivered',
              value: stats.delivered,
              icon: CheckCircle2,
              note: 'Successfully completed',
              iconStyle: 'bg-emerald-50 text-emerald-700',
            },
            {
              label: 'Needs attention',
              value: stats.attention,
              icon: AlertTriangle,
              note: 'Customs or delivery issues',
              iconStyle: 'bg-amber-50 text-amber-700',
            },
          ].map(({ label, value, icon: Icon, note, iconStyle }) => (
            <motion.article
              key={label}
              variants={itemMotion}
              whileHover={{ y: -3 }}
              className="rounded-2xl border border-line bg-card p-5 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-secondary">{label}</p>
                  <p className="mt-2 text-3xl font-bold tracking-tight text-primary">
                    {loading ? '—' : value}
                  </p>
                </div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconStyle}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-4 text-xs text-secondary">{note}</p>
            </motion.article>
          ))}
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm"
        >
          <div className="flex flex-col gap-4 border-b border-line p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-bold text-primary">Your shipments</h2>
                <p className="mt-1 text-sm text-secondary">
                  Search and manage all your booked deliveries.
                </p>
              </div>
              <span className="w-fit rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-secondary">
                {filteredShipments.length} {filteredShipments.length === 1 ? 'shipment' : 'shipments'}
              </span>
            </div>

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:max-w-sm">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search tracking number, recipient or route"
                  aria-label="Search shipments"
                  className="h-11 w-full rounded-xl border border-line bg-page pl-10 pr-10 text-sm text-primary outline-none transition placeholder:text-secondary/70 focus:border-brand-orange focus:ring-4 focus:ring-orange-500/10"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-secondary transition hover:bg-surface hover:text-primary"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                {FILTERS.map((status) => {
                  const active = filter === status;
                  const label = status === 'CUSTOMS_HOLD' ? 'Customs hold' : formatStatus(status);

                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setFilter(status)}
                      className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition ${
                        active
                          ? 'bg-brand-navy text-white shadow-sm'
                          : 'border border-line bg-card text-secondary hover:border-slate-300 hover:text-primary'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex min-h-64 flex-col items-center justify-center px-6 py-14 text-center"
              >
                <RefreshCw className="h-6 w-6 animate-spin text-brand-orange" />
                <p className="mt-4 text-sm font-semibold text-primary">Loading your shipments</p>
                <p className="mt-1 text-xs text-secondary">This will only take a moment.</p>
              </motion.div>
            ) : loadError ? (
              <motion.div
                key="error"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex min-h-64 flex-col items-center justify-center px-6 py-14 text-center"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <p className="mt-4 text-sm font-semibold text-primary">{loadError}</p>
                <button
                  type="button"
                  onClick={() => loadShipments()}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-navy px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Try again
                </button>
              </motion.div>
            ) : filteredShipments.length === 0 ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex min-h-72 flex-col items-center justify-center px-6 py-14 text-center"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface text-brand-navy">
                  {search || filter !== 'ALL' ? (
                    <Search className="h-6 w-6" />
                  ) : (
                    <PackageOpen className="h-6 w-6" />
                  )}
                </div>
                <h3 className="mt-4 text-base font-bold text-primary">
                  {search || filter !== 'ALL' ? 'No matching shipments' : 'No shipments yet'}
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-secondary">
                  {search || filter !== 'ALL'
                    ? 'Try another search term or choose a different status filter.'
                    : 'Your booked shipments will appear here. Create your first shipment to get started.'}
                </p>
                {search || filter !== 'ALL' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setFilter('ALL');
                    }}
                    className="mt-4 text-sm font-semibold text-brand-orange hover:underline"
                  >
                    Clear filters
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setBookingOpen(true)}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-orange px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-orange-hover"
                  >
                    <Plus className="h-4 w-4" />
                    Book your first shipment
                  </button>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="table"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="overflow-x-auto"
              >
                <table className="w-full min-w-[780px] text-left text-sm">
                  <thead className="bg-surface text-[11px] font-bold uppercase tracking-wider text-secondary">
                    <tr>
                      <th className="px-5 py-4">Shipment</th>
                      <th className="px-5 py-4">Route</th>
                      <th className="px-5 py-4">Recipient</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Payment</th>
                      <th className="px-5 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredShipments.map((shipment) => {
                      const status = getShipmentStatus(shipment);
                      const payment = getPaymentBadge(shipment.payment_status);

                      return (
                        <motion.tr
                          key={shipment.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                          className="transition hover:bg-surface/70"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-brand-orange">
                                <Package className="h-4 w-4" />
                              </div>
                              <div>
                                <p className="font-mono text-xs font-bold text-primary">
                                  {shipment.tracking_number}
                                </p>
                                <p className="mt-1 text-xs text-secondary">
                                  {formatDate(shipment.created_at)}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <p className="font-semibold capitalize text-primary">
                              {shipment.transport_mode || 'Air'} freight
                            </p>
                            <p className="mt-1 flex items-center gap-1.5 text-xs text-secondary">
                              <span className="max-w-28 truncate">
                                {shipment.origin_port || shipment.origin_zone || 'Origin pending'}
                              </span>
                              <ArrowRight className="h-3 w-3 shrink-0 text-brand-orange" />
                              <span className="max-w-28 truncate">
                                {shipment.destination_port || shipment.destination_zone || 'Destination pending'}
                              </span>
                            </p>
                            {(shipment.customs_status === 'held' ||
                              shipment.current_status === 'CUSTOMS_HOLD') && (
                              <p className="mt-1 text-[11px] font-medium text-amber-700">
                                {shipment.customs_location || 'At customs facility'}
                              </p>
                            )}
                          </td>

                          <td className="px-5 py-4">
                            <p className="max-w-36 truncate font-medium text-primary">
                              {shipment.receiver_name || '—'}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold ring-1 ring-inset ${status.className}`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                              {status.label}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <span className={`inline-flex rounded-full px-2.5 py-1.5 text-[11px] font-semibold ring-1 ring-inset ${payment.className}`}>
                              {payment.label}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-2">
                              <Link
                                to={`/track/${encodeURIComponent(shipment.tracking_number)}`}
                                title="Track shipment"
                                aria-label={`Track shipment ${shipment.tracking_number}`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-card text-secondary transition hover:border-brand-orange hover:text-brand-orange"
                              >
                                <ExternalLink className="h-4 w-4" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => setSelectedWaybill(shipment)}
                                title="Print waybill"
                                aria-label={`Print waybill ${shipment.tracking_number}`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-card text-secondary transition hover:border-brand-orange hover:text-brand-orange"
                              >
                                <Printer className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25 }}
          className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-line bg-card px-5 py-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-brand-navy">
              <Clock3 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-primary">Need help with a shipment?</p>
              <p className="mt-0.5 text-xs text-secondary">
                Keep your tracking number handy when contacting support.
              </p>
            </div>
          </div>
          <Link
            to="/track"
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand-orange transition hover:gap-3"
          >
            Open tracking
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </motion.div>
      </main>

      <footer className="border-t border-line bg-card">
        <div className="mx-auto max-w-7xl px-4 py-6 text-xs text-secondary sm:px-6 lg:px-8">
          © {new Date().getFullYear()} ROVEXN. All rights reserved.
        </div>
      </footer>

      <BookShipmentModal
        open={bookingOpen}
        onClose={() => setBookingOpen(false)}
        onCreated={() => loadShipments(true)}
      />

      <WaybillModal
        shipment={selectedWaybill}
        onClose={() => setSelectedWaybill(null)}
      />
    </div>
  );
}