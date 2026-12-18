import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Printer, ExternalLink, Package, Truck, CheckCircle2 } from 'lucide-react';
import Navbar from '../../components/Navbar';
import BookShipmentModal from '../../components/BookShipmentModal';
import WaybillModal from '../../components/WaybillModal';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';

const FILTERS = ['ALL', 'CREATED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'EXCEPTION'];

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
      const matchesStatus = filter === 'ALL' || s.current_status === filter;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        s.tracking_number.toLowerCase().includes(q) ||
        s.receiver_name.toLowerCase().includes(q) ||
        s.destination_zone.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [shipments, filter, search]);

  const stats = useMemo(() => {
    const total = shipments.length;
    const active = shipments.filter((s) => !['DELIVERED'].includes(s.current_status)).length;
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
              Book new Rovexn shipments, track active parcels, and print waybills.
            </p>
          </div>
          <button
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
            <div key={label} className="p-5 rounded-2xl bg-card border border-line flex items-center justify-between">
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
              placeholder="Search tracking #, recipient, or zone..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-card border border-line text-sm text-primary"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {FILTERS.map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  filter === status
                    ? 'bg-brand-navy text-white'
                    : 'bg-card border border-line text-secondary hover:text-primary'
                }`}
              >
                {status.replaceAll('_', ' ')}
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
                    <th className="py-3 px-4">Route</th>
                    <th className="py-3 px-4">Recipient</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Fare</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredShipments.map((s) => (
                    <tr key={s.id} className="hover:bg-surface/60 transition">
                      <td className="py-3.5 px-4 font-mono font-semibold text-primary">
                        {s.tracking_number}
                      </td>
                      <td className="py-3.5 px-4 text-secondary">
                        {s.origin_zone} → {s.destination_zone}
                      </td>
                      <td className="py-3.5 px-4 text-primary">{s.receiver_name}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-brand-orange/15 text-brand-orange">
                          {s.current_status.replaceAll('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-primary">
                        ${Number(s.price_amount).toFixed(2)}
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
                            onClick={() => setSelectedWaybill(s)}
                            className="p-2 rounded-lg border border-line text-secondary hover:text-primary"
                            title="Print waybill"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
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
