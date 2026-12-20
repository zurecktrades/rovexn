import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  ExternalLink,
  Printer,
  ShieldAlert,
  CheckCircle2,
  MapPin,
  X,
  Loader2,
  Coins,
  Package,
} from 'lucide-react';
import Navbar from '../../components/Navbar';
import WaybillModal from '../../components/WaybillModal';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';

const SCAN_STATUSES = [
  'CREATED',
  'PICKED_UP',
  'IN_TRANSIT',
  'CUSTOMS_HOLD',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'EXCEPTION',
];

const PAYMENT_FILTERS = ['ALL', 'UNPAID', 'CONFIRMING', 'PAID'];

const INITIAL_SCAN_FORM = {
  status: 'IN_TRANSIT',
  transport_mode: 'air',
  package_type: 'Consignment Box',
  origin_port: '',
  destination_port: '',
  estimated_arrival: '',
  from_location: '',
  to_location: '',
  location_label: '',
  lat: '',
  lng: '',
  notes: '',
  customs_status: 'none',
  customs_location: '',
  customs_note: '',
};

export default function ConsolePage() {
  const user = useAuthStore((s) => s.user);
  const [shipments, setShipments] = useState([]);
  const [paymentsByShipment, setPaymentsByShipment] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [customsOnly, setCustomsOnly] = useState(false);

  const [activeShipment, setActiveShipment] = useState(null);
  const [scanForm, setScanForm] = useState(INITIAL_SCAN_FORM);
  const [savingScan, setSavingScan] = useState(false);
  const [verifyingId, setVerifyingId] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [selectedWaybill, setSelectedWaybill] = useState(null);

  const loadConsoleData = useCallback(async () => {
    setLoading(true);
    setError('');

    const [{ data: shipRows, error: shipErr }, { data: payRows }] = await Promise.all([
      supabase.from('shipments').select('*').order('created_at', { ascending: false }),
      supabase.from('shipment_payments').select('*').order('created_at', { ascending: false }),
    ]);

    if (shipErr) {
      setError(shipErr.message || 'Failed to load shipments.');
    } else {
      setShipments(shipRows || []);
    }

    const grouped = {};
    for (const p of payRows || []) {
      if (!grouped[p.shipment_id]) grouped[p.shipment_id] = p;
    }
    setPaymentsByShipment(grouped);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadConsoleData();
  }, [loadConsoleData]);

  const openScanModal = (shipment) => {
    setError('');
    setFeedback('');
    setActiveShipment(shipment);
    setScanForm({
      status: shipment.current_status || 'IN_TRANSIT',
      transport_mode: shipment.transport_mode || 'air',
      package_type: shipment.package_type || 'Consignment Box',
      origin_port: shipment.origin_port || shipment.origin_zone || '',
      destination_port: shipment.destination_port || shipment.destination_zone || '',
      estimated_arrival: shipment.estimated_arrival || '',
      from_location: shipment.origin_port || shipment.origin_zone || '',
      to_location: shipment.destination_port || shipment.destination_zone || '',
      location_label: shipment.customs_location || shipment.destination_zone || '',
      lat: '',
      lng: '',
      notes: '',
      customs_status: shipment.customs_status || 'none',
      customs_location: shipment.customs_location || '',
      customs_note: shipment.customs_note || '',
    });
  };

  const handleSaveScan = async (e) => {
    e.preventDefault();
    if (!activeShipment) return;

    setSavingScan(true);
    setError('');
    setFeedback('');

    try {
      const nextCustomsStatus =
        scanForm.status === 'CUSTOMS_HOLD' ? 'held' : scanForm.customs_status;

      const parsedLat = scanForm.lat !== '' ? Number(scanForm.lat) : null;
      const parsedLng = scanForm.lng !== '' ? Number(scanForm.lng) : null;

      const { error: updErr } = await supabase
        .from('shipments')
        .update({
          current_status: scanForm.status,
          transport_mode: scanForm.transport_mode,
          package_type: scanForm.package_type.trim() || 'Consignment Box',
          origin_port: scanForm.origin_port.trim() || null,
          destination_port: scanForm.destination_port.trim() || null,
          estimated_arrival: scanForm.estimated_arrival || null,
          customs_status: nextCustomsStatus,
          customs_location: scanForm.customs_location.trim() || null,
          customs_note: scanForm.customs_note.trim() || null,
          delivered_at:
            scanForm.status === 'DELIVERED' ? new Date().toISOString() : activeShipment.delivered_at,
        })
        .eq('id', activeShipment.id);

      if (updErr) throw updErr;

      const locationLabel =
        nextCustomsStatus === 'held'
          ? scanForm.customs_location.trim() || scanForm.location_label.trim() || 'Customs facility'
          : scanForm.location_label.trim() || scanForm.to_location.trim() || 'Rovexn Hub';

      const { error: evErr } = await supabase.from('tracking_events').insert({
        shipment_id: activeShipment.id,
        status: scanForm.status,
        location_label: locationLabel,
        from_location: scanForm.from_location.trim() || null,
        to_location: scanForm.to_location.trim() || null,
        lat: Number.isFinite(parsedLat) ? parsedLat : null,
        lng: Number.isFinite(parsedLng) ? parsedLng : null,
        notes:
          scanForm.notes.trim() ||
          (nextCustomsStatus === 'held'
            ? scanForm.customs_note.trim() || 'Held at customs for inspection.'
            : `Updated to ${scanForm.status.replaceAll('_', ' ')}.`),
        created_by: user?.id ?? null,
      });

      if (evErr) throw evErr;

      setFeedback(`Updated ${activeShipment.tracking_number} (${scanForm.status.replaceAll('_', ' ')}).`);
      setActiveShipment(null);
      await loadConsoleData();
    } catch (err) {
      setError(err.message || 'Could not save scan update.');
    } finally {
      setSavingScan(false);
    }
  };

  const handleMarkPaymentPaid = async (shipment) => {
    setVerifyingId(shipment.id);
    setError('');
    setFeedback('');

    try {
      const latestPayment = paymentsByShipment[shipment.id];

      if (latestPayment?.id) {
        const { error: payErr } = await supabase
          .from('shipment_payments')
          .update({ status: 'paid' })
          .eq('id', latestPayment.id);
        if (payErr) throw payErr;
      }

      const { error: shipErr } = await supabase
        .from('shipments')
        .update({ payment_status: 'paid' })
        .eq('id', shipment.id);
      if (shipErr) throw shipErr;

      setFeedback(`Payment verified as PAID for ${shipment.tracking_number}.`);
      await loadConsoleData();
    } catch (err) {
      setError(err.message || 'Could not verify payment.');
    } finally {
      setVerifyingId(null);
    }
  };

  const filtered = useMemo(() => {
    return shipments.filter((s) => {
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        s.tracking_number?.toLowerCase().includes(q) ||
        s.sender_name?.toLowerCase().includes(q) ||
        s.receiver_name?.toLowerCase().includes(q) ||
        s.origin_port?.toLowerCase().includes(q) ||
        s.destination_port?.toLowerCase().includes(q);

      const pay = (s.payment_status || 'unpaid').toUpperCase();
      const matchesPay = paymentFilter === 'ALL' || pay === paymentFilter;

      const isHeld = s.customs_status === 'held' || s.current_status === 'CUSTOMS_HOLD';
      const matchesCustoms = !customsOnly || isHeld;

      return matchesQuery && matchesPay && matchesCustoms;
    });
  }, [shipments, search, paymentFilter, customsOnly]);

  const stats = useMemo(() => {
    const total = shipments.length;
    const held = shipments.filter(
      (s) => s.customs_status === 'held' || s.current_status === 'CUSTOMS_HOLD'
    ).length;
    const confirming = shipments.filter(
      (s) => (s.payment_status || 'unpaid').toLowerCase() !== 'paid'
    ).length;
    return { total, held, confirming };
  }, [shipments]);

  return (
    <div className="min-h-screen bg-page text-primary flex flex-col">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 py-8 w-full flex-1 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary">Rovexn Admin Console</h1>
            <p className="text-sm text-secondary mt-0.5">
              Post freight scans, manage customs holds, verify crypto deposits, and print waybills.
            </p>
          </div>
          <button
            type="button"
            onClick={loadConsoleData}
            className="px-4 py-2 rounded-xl border border-line bg-card text-sm font-semibold text-primary hover:bg-surface"
          >
            Refresh Queue
          </button>
        </div>

        {feedback && (
          <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-sm">
            {feedback}
          </div>
        )}
        {error && (
          <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-700 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-card border border-line flex items-center justify-between">
            <div>
              <p className="text-xs text-secondary font-medium">Total Shipments</p>
              <p className="text-3xl font-bold mt-1">{stats.total}</p>
            </div>
            <Package className="w-6 h-6 text-brand-orange" />
          </div>
          <div className="p-5 rounded-2xl bg-card border border-line flex items-center justify-between">
            <div>
              <p className="text-xs text-secondary font-medium">Held at Customs</p>
              <p className="text-3xl font-bold mt-1 text-amber-600 dark:text-amber-400">{stats.held}</p>
            </div>
            <ShieldAlert className="w-6 h-6 text-amber-500" />
          </div>
          <div className="p-5 rounded-2xl bg-card border border-line flex items-center justify-between">
            <div>
              <p className="text-xs text-secondary font-medium">Pending Crypto Settlement</p>
              <p className="text-3xl font-bold mt-1">{stats.confirming}</p>
            </div>
            <Coins className="w-6 h-6 text-brand-orange" />
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tracking #, shipper, recipient, or port..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-card border border-line text-sm text-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PAYMENT_FILTERS.map((pf) => (
              <button
                key={pf}
                type="button"
                onClick={() => setPaymentFilter(pf)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  paymentFilter === pf
                    ? 'bg-brand-navy text-white'
                    : 'bg-card border border-line text-secondary hover:text-primary'
                }`}
              >
                {pf}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCustomsOnly((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                customsOnly
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-700 dark:text-amber-300'
                  : 'bg-card border-line text-secondary hover:text-primary'
              }`}
            >
              Customs Holds Only
            </button>
          </div>
        </div>

        {/* Queue Table */}
        <div className="rounded-2xl bg-card border border-line overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-sm text-secondary">Loading shipments queue...</div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-secondary">No shipments match your filters.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-surface border-b border-line text-xs uppercase text-secondary">
                  <tr>
                    <th className="py-3 px-4">Tracking #</th>
                    <th className="py-3 px-4">Mode &amp; Ports</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4">Fare</th>
                    <th className="py-3 px-4 text-right">Operations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.map((s) => {
                    const isHeld = s.customs_status === 'held' || s.current_status === 'CUSTOMS_HOLD';
                    const payStatus = (s.payment_status || 'unpaid').toLowerCase();
                    const paymentRow = paymentsByShipment[s.id];

                    return (
                      <tr key={s.id} className="hover:bg-surface/60 transition">
                        <td className="py-3.5 px-4">
                          <p className="font-mono font-semibold text-primary">{s.tracking_number}</p>
                          <p className="text-xs text-secondary">{s.receiver_name}</p>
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
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                              isHeld
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                                : s.current_status === 'DELIVERED'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                : 'bg-brand-orange/15 text-brand-orange'
                            }`}
                          >
                            {isHeld ? 'HELD AT CUSTOMS' : s.current_status.replaceAll('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <span
                            className={`px-2.5 py-1 rounded-full font-semibold uppercase ${
                              payStatus === 'paid'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                : 'bg-surface border border-line text-secondary'
                            }`}
                          >
                            {payStatus}
                          </span>
                          {paymentRow?.tx_hash && (
                            <p className="font-mono text-[11px] text-secondary mt-1 truncate max-w-[140px]">
                              {paymentRow.tx_hash}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-semibold">
                          ${Number(s.price_amount || 0).toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openScanModal(s)}
                              className="px-3 py-1.5 rounded-lg bg-brand-navy text-white text-xs font-semibold hover:opacity-95"
                            >
                              Scan / Customs
                            </button>
                            {payStatus !== 'paid' && (
                              <button
                                type="button"
                                disabled={verifyingId === s.id}
                                onClick={() => handleMarkPaymentPaid(s)}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1"
                              >
                                {verifyingId === s.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                )}
                                Verify Paid
                              </button>
                            )}
                            <Link
                              to={`/track/${s.tracking_number}`}
                              className="p-2 rounded-lg border border-line text-secondary hover:text-primary"
                              title="Open tracking view"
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

      {/* Scan & Customs Drawer/Modal */}
      {activeShipment && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveScan}
            className="w-full max-w-2xl rounded-2xl bg-card border border-line shadow-2xl overflow-hidden my-6"
          >
            <div className="px-6 py-4 border-b border-line flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">
                  Dispatch Scan &amp; Customs Control
                </p>
                <h2 className="text-lg font-bold font-mono text-primary">
                  {activeShipment.tracking_number}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveShipment(null)}
                className="p-2 rounded-lg border border-line text-secondary hover:text-primary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">Scan Status</label>
                  <select
                    value={scanForm.status}
                    onChange={(e) =>
                      setScanForm((p) => ({
                        ...p,
                        status: e.target.value,
                        customs_status: e.target.value === 'CUSTOMS_HOLD' ? 'held' : p.customs_status,
                      }))
                    }
                    className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                  >
                    {SCAN_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replaceAll('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">Transport Mode</label>
                  <select
                    value={scanForm.transport_mode}
                    onChange={(e) => setScanForm((p) => ({ ...p, transport_mode: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                  >
                    <option value="air">Air Freight</option>
                    <option value="sea">Sea Freight</option>
                    <option value="road">Road Freight</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">ETA</label>
                  <input
                    type="date"
                    value={scanForm.estimated_arrival}
                    onChange={(e) => setScanForm((p) => ({ ...p, estimated_arrival: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">Origin Port / Hub</label>
                  <input
                    value={scanForm.origin_port}
                    onChange={(e) => setScanForm((p) => ({ ...p, origin_port: e.target.value }))}
                    placeholder="e.g. LAX Air Cargo Terminal"
                    className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">Destination Port / Hub</label>
                  <input
                    value={scanForm.destination_port}
                    onChange={(e) => setScanForm((p) => ({ ...p, destination_port: e.target.value }))}
                    placeholder="e.g. LOS Cargo / Tin Can Port"
                    className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">Leg From</label>
                  <input
                    value={scanForm.from_location}
                    onChange={(e) => setScanForm((p) => ({ ...p, from_location: e.target.value }))}
                    placeholder="Origin hub or port"
                    className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">Leg To</label>
                  <input
                    value={scanForm.to_location}
                    onChange={(e) => setScanForm((p) => ({ ...p, to_location: e.target.value }))}
                    placeholder="Next hub, customs facility, or destination"
                    className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-semibold text-secondary mb-1">Scan Location Label</label>
                  <input
                    required
                    value={scanForm.location_label}
                    onChange={(e) => setScanForm((p) => ({ ...p, location_label: e.target.value }))}
                    placeholder="Facility / city"
                    className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">Map Lat (optional)</label>
                  <input
                    value={scanForm.lat}
                    onChange={(e) => setScanForm((p) => ({ ...p, lat: e.target.value }))}
                    placeholder="5.5544"
                    className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">Map Lng (optional)</label>
                  <input
                    value={scanForm.lng}
                    onChange={(e) => setScanForm((p) => ({ ...p, lng: e.target.value }))}
                    placeholder="-7.4883"
                    className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                  />
                </div>
              </div>

              {/* Customs Hold Section */}
              <div className="p-4 rounded-xl bg-surface border border-line space-y-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-secondary mb-1">Customs Status</label>
                    <select
                      value={scanForm.customs_status}
                      onChange={(e) => setScanForm((p) => ({ ...p, customs_status: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg bg-card border border-line text-primary"
                    >
                      <option value="none">Not applicable</option>
                      <option value="pending">Pending clearance</option>
                      <option value="held">Held at customs</option>
                      <option value="cleared">Cleared</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-secondary mb-1">Customs Facility / Port</label>
                    <input
                      value={scanForm.customs_location}
                      onChange={(e) => setScanForm((p) => ({ ...p, customs_location: e.target.value }))}
                      placeholder="e.g. Tin Can Island Customs Hold Bay"
                      className="w-full px-3 py-2 rounded-lg bg-card border border-line text-primary"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">Customs / Action Note</label>
                  <input
                    value={scanForm.customs_note}
                    onChange={(e) => setScanForm((p) => ({ ...p, customs_note: e.target.value }))}
                    placeholder="Manifest inspection or duty clearance instruction"
                    className="w-full px-3 py-2 rounded-lg bg-card border border-line text-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-secondary mb-1">Journey Log Note</label>
                <textarea
                  rows={3}
                  value={scanForm.notes}
                  onChange={(e) => setScanForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Describe the handoff, vessel/flight load, or inspection update..."
                  className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-line flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveShipment(null)}
                className="px-4 py-2 rounded-lg border border-line text-sm text-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingScan}
                className="px-5 py-2 rounded-lg bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-50"
              >
                {savingScan && <Loader2 className="w-4 h-4 animate-spin" />}
                <MapPin className="w-4 h-4" />
                Save Scan &amp; Update
              </button>
            </div>
          </form>
        </div>
      )}

      <WaybillModal shipment={selectedWaybill} onClose={() => setSelectedWaybill(null)} />
    </div>
  );
}
