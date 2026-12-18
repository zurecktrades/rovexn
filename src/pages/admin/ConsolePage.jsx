import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, SlidersHorizontal, DollarSign, Package, AlertTriangle, CheckCircle2, Printer } from 'lucide-react';
import Navbar from '../../components/Navbar';
import AdminUpdateDrawer from '../../components/AdminUpdateDrawer';
import AdminCreateShipmentModal from '../../components/AdminCreateShipmentModal';
import AdminRatesTab from '../../components/AdminRatesTab';
import WaybillModal from '../../components/WaybillModal';
import { supabase } from '../../lib/supabase';

export default function AdminConsole() {
  const [tab, setTab] = useState('shipments'); // 'shipments' | 'rates'
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedShipment, setSelectedShipment] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [waybillShipment, setWaybillShipment] = useState(null);

  const loadShipments = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('shipments')
      .select('*')
      .order('created_at', { ascending: false });
    setShipments(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadShipments();
  }, [loadShipments]);

  const filtered = useMemo(() => {
    return shipments.filter((s) => {
      const okStatus = statusFilter === 'ALL' || s.current_status === statusFilter;
      const q = search.trim().toLowerCase();
      const okSearch =
        !q ||
        s.tracking_number.toLowerCase().includes(q) ||
        s.sender_name.toLowerCase().includes(q) ||
        s.receiver_name.toLowerCase().includes(q);
      return okStatus && okSearch;
    });
  }, [shipments, search, statusFilter]);

  const kpis = useMemo(() => {
    const revenue = shipments
      .filter((s) => s.payment_status === 'paid')
      .reduce((sum, s) => sum + Number(s.price_amount || 0), 0);
    const exceptions = shipments.filter((s) => s.current_status === 'EXCEPTION').length;
    const delivered = shipments.filter((s) => s.current_status === 'DELIVERED').length;
    return { total: shipments.length, revenue, exceptions, delivered };
  }, [shipments]);

  return (
    <div className="min-h-screen bg-page text-primary flex flex-col">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 py-8 w-full flex-1 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary">Rovexn Admin Console</h1>
            <p className="text-sm text-secondary">Dispatch, scan updates, proof of delivery, walk-in bookings, and rates.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTab(tab === 'shipments' ? 'rates' : 'shipments')}
              className="px-4 py-2.5 rounded-xl bg-card border border-line text-sm font-semibold text-primary hover:bg-surface"
            >
              {tab === 'shipments' ? 'Manage Rates' : 'Back to Shipments'}
            </button>
            <button
              onClick={() => setCreateOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-semibold flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Walk-In Booking
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Parcels', value: kpis.total, icon: Package },
            { label: 'Paid Revenue', value: `$${kpis.revenue.toFixed(2)}`, icon: DollarSign },
            { label: 'Delivered', value: kpis.delivered, icon: CheckCircle2 },
            { label: 'Exceptions', value: kpis.exceptions, icon: AlertTriangle },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="p-5 rounded-2xl bg-card border border-line flex items-center justify-between">
              <div>
                <p className="text-xs text-secondary">{label}</p>
                <p className="text-2xl font-bold text-primary mt-1">{value}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-surface flex items-center justify-center text-brand-orange">
                <Icon className="w-5 h-5" />
              </div>
            </div>
          ))}
        </div>

        {tab === 'rates' ? (
          <AdminRatesTab />
        ) : (
          <>
            <div className="flex flex-wrap gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="w-4 h-4 text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Scan or search tracking #, sender, receiver..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-card border border-line text-sm text-primary"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2.5 rounded-xl bg-card border border-line text-sm text-primary"
              >
                <option value="ALL">All Statuses</option>
                <option value="CREATED">Created</option>
                <option value="PICKED_UP">Picked Up</option>
                <option value="IN_TRANSIT">In Transit</option>
                <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                <option value="DELIVERED">Delivered</option>
                <option value="EXCEPTION">Exception</option>
              </select>
            </div>

            <div className="rounded-2xl bg-card border border-line overflow-hidden">
              {loading ? (
                <div className="p-10 text-center text-sm text-secondary">Loading shipments...</div>
              ) : filtered.length === 0 ? (
                <div className="p-10 text-center text-sm text-secondary">No shipments found.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-surface border-b border-line text-xs uppercase text-secondary">
                      <tr>
                        <th className="py-3 px-4">Tracking #</th>
                        <th className="py-3 px-4">Lane</th>
                        <th className="py-3 px-4">Recipient</th>
                        <th className="py-3 px-4">Payment</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {filtered.map((s) => (
                        <tr key={s.id} className="hover:bg-surface/60">
                          <td className="py-3.5 px-4 font-mono font-semibold text-primary">{s.tracking_number}</td>
                          <td className="py-3.5 px-4 text-secondary">{s.origin_zone} → {s.destination_zone}</td>
                          <td className="py-3.5 px-4 text-primary">{s.receiver_name}</td>
                          <td className="py-3.5 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${s.payment_status === 'paid' ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'}`}>
                              {s.payment_status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-brand-orange/15 text-brand-orange">
                              {s.current_status.replaceAll('_', ' ')}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                onClick={() => setWaybillShipment(s)}
                                className="p-2 rounded-lg border border-line text-secondary hover:text-primary"
                                title="Print waybill"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setSelectedShipment(s)}
                                className="px-3 py-1.5 rounded-lg bg-brand-navy text-white text-xs font-semibold flex items-center gap-1.5"
                              >
                                <SlidersHorizontal className="w-3.5 h-3.5" /> Update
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
          </>
        )}
      </main>

      <AdminUpdateDrawer
        shipment={selectedShipment}
        onClose={() => setSelectedShipment(null)}
        onUpdated={loadShipments}
        onPrintWaybill={(s) => setWaybillShipment(s)}
      />

      <AdminCreateShipmentModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={loadShipments}
      />

      <WaybillModal
        shipment={waybillShipment}
        onClose={() => setWaybillShipment(null)}
      />
    </div>
  );
}
