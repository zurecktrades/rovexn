import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Printer, ExternalLink, Package, Truck, CheckCircle2 } from 'lucide-react';
import Navbar from '../../components/Navbar';
import BookShipmentModal from '../../components/BookShipmentModal';
import WaybillModal from '../../components/WaybillModal';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';

const FILTERS = [
  'ALL',
  'CREATED',
  'PICKED_UP',
  'IN_TRANSIT',
  'CUSTOMS_HOLD',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'EXCEPTION',
];

const formatStatus = (status) => (status || 'CREATED').replaceAll('_', ' ');

const getPaymentBadge = (status) => {
  const normalized = (status || 'unpaid').toLowerCase();
  if (normalized === 'paid') {
    return {
      label: 'PAID',
      className: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
    };
  }
  if (normalized === 'confirming' || normalized === 'pending') {
    return {
      label: 'CONFIRMING',
      className: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
    };
  }
  return {
    label: normalized.toUpperCase(),
    className: 'bg-surface border border-line text-secondary',
  };
};

export default function CustomerDashboard() {
  const { user, profile } = useAuthStore();
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedWaybill, setSelectedWaybill] = useState(null);

  const loadShipments = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    const { data } = await supabase
      .from('shipments')
      .select('*')
      .eq('customer_id', user.id)
      .order('created_at', { ascending: false });

    setShipments(data || []);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    loadShipments();
  }, [loadShipments]);

  const filteredShipments = useMemo(() => {
    return shipments.filter((s) => {
      const isHeld = s.customs_status === 'held' || s.current_status === 'CUSTOMS_HOLD';
      const matchesStatus =
        filter === 'ALL' ||
        (filter === 'CUSTOMS_HOLD' ? isHeld : s.current_status === filter);

      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        s.tracking_number?.toLowerCase().includes(q) ||
        s.receiver_name?.toLowerCase().includes(q) ||
        s.origin_zone?.toLowerCase().includes(q) ||
        s.destination_zone?.toLowerCase().includes(q) ||
        s.origin_port?.toLowerCase().includes(q) ||
        s.destination_port?.toLowerCase().includes(q) ||
        s.transport_mode?.toLowerCase().includes(q);

      return matchesStatus && matchesQuery;
    });
  }, [shipments, filter, search]);

  const stats = useMemo(() => {
    const total = shipments.length;
    const active = shipments.filter((s) => s.current_status !== 'DELIVERED').length;
    const delivered = shipments.filter((s) => s.current_status === 'DELIVERED').length;
    return { total, active, delivered };
  }, [shipments]);

  return (
    <div className="min-h-screen bg-page text-primary flex flex-col">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 py-8 w-full flex-1 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary">
              Welcome back, {profile?.full_name || 'Customer'}
            </h1>
            <p className="text-sm text-secondary mt-0.5">
              Book new Rovexn shipments, track active parcels, monitor customs holds, and print waybills.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBookingOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-semibold flex items-center gap-2 transition"
          >
            <Plus className="w-4 h-4" />
            Book Shipment
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { label: 'Total Shipments', value: stats.total, icon: Package },
            { label: 'In Progress', value: stats.active, icon: Truck },
            { label: 'Delivered', value: stats.delivered, icon: CheckCircle2 },
          ].map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="p-5 rounded-2xl bg-card border border-line flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-medium text-secondary">{label}</p>
                <p className="text-3xl font-bold text-primary mt-1">{value}</p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-surface flex items-center justify-center text-brand-orange">
                <Icon className="w-5 h-5" />
              </div>
            </div>
          ))}
        </div>

        {/* Search & Status Filters */}
        <div className="space-y-3">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tracking #, recipient, port, or mode..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-card border border-line text-sm text-primary"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  filter === status
                    ? 'bg-brand-navy text-white'
                    : 'bg-card border border-line text-secondary hover:text-primary'
                }`}
              >
                {status === 'CUSTOMS_HOLD' ? 'HELD AT CUSTOMS' : formatStatus(status)}
              </button>
            ))}
          </div>
        </div>

        {/* Shipments Table */}
        <div className="rounded-2xl bg-card border border-line overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-sm text-secondary">Loading your shipments...</div>
          ) : filteredShipments.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-secondary">No shipments match this view yet.</p>
              <button
                type="button"
                onClick={() => setBookingOpen(true)}
                className="px-4 py-2 rounded-lg bg-brand-navy text-white text-sm font-medium"
              >
                Create your first shipment
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-surface border-b border-line text-xs uppercase text-secondary">
                  <tr>
                    <th className="py-3 px-4">Tracking #</th>
                    <th className="py-3 px-4">Mode &amp; Route</th>
                    <th className="py-3 px-4">Recipient</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4">Fare</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredShipments.map((s) => {
                    const isHeld = s.customs_status === 'held' || s.current_status === 'CUSTOMS_HOLD';
                    const isDelivered = s.current_status === 'DELIVERED';
                    const payBadge = getPaymentBadge(s.payment_status);

                    return (
                      <tr key={s.id} className="hover:bg-surface/60 transition">
                        <td className="py-3.5 px-4 font-mono font-semibold text-primary">
                          {s.tracking_number}
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <p className="font-semibold uppercase text-primary">
                            {(s.transport_mode || 'air')} Freight
                          </p>
                          <p className="text-secondary">
                            {s.origin_port || s.origin_zone} → {s.destination_port || s.destination_zone}
                          </p>
                          {isHeld && (
                            <p className="text-amber-600 dark:text-amber-400 font-medium mt-0.5">
                              Hold: {s.customs_location || 'Customs facility'}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-primary">{s.receiver_name}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                              isHeld
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                                : isDelivered
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                : s.current_status === 'EXCEPTION'
                                ? 'bg-red-500/15 text-red-700 dark:text-red-400'
                                : 'bg-brand-orange/15 text-brand-orange'
                            }`}
                          >
                            {isHeld ? 'HELD AT CUSTOMS' : formatStatus(s.current_status)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${payBadge.className}`}
                          >
                            {payBadge.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-primary">
                          ${Number(s.price_amount || 0).toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              to={`/track/${s.tracking_number}`}
                              className="p-2 rounded-lg border border-line text-secondary hover:text-primary"
                              title="Track shipment"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => setSelectedWaybill(s)}
                              className="p-2 rounded-lg border border-line text-secondary hover:text-primary"
                              title="Print waybill"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <BookShipmentModal
        open={bookingOpen}
        onClose={() => setBookingOpen(false)}
        onCreated={loadShipments}
      />

      <WaybillModal
        shipment={selectedWaybill}
        onClose={() => setSelectedWaybill(null)}
      />
    </div>
  );
}
