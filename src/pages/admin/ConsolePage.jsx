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
  Plus,
  Trash2,
} from 'lucide-react';
import Navbar from '../../components/Navbar';
import WaybillModal from '../../components/WaybillModal';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuthStore';
import { resolveLocation } from '../../lib/geocode';
import { generateTrackingNumber } from '../../lib/pricing';

const SCAN_STATUSES = [
  'PICKED_UP',
  'OUT_FOR_DELIVERY',
  'IN_TRANSIT',
  'CUSTOMS_HOLD',
  'DELIVERED',
  'EXCEPTION',
];

const PAYMENT_FILTERS = ['ALL', 'UNPAID', 'CONFIRMING', 'PAID'];

const INITIAL_SCAN_FORM = {
  status: 'PICKED_UP',
  occurred_at_local: '',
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

const INITIAL_MANUAL_FORM = {
  tracking_number: '',
  customer_id: '',
  sender_name: '',
  sender_phone: '',
  sender_address: '',
  receiver_name: '',
  receiver_phone: '',
  receiver_address: '',
  transport_mode: 'air',
  service_level: 'express',
  package_type: 'Consignment Box',
  origin_port: '',
  destination_port: '',
  weight_kg: '5',
  dimensions_cm: '',
  payment_status: 'paid',
  current_status: 'PICKED_UP',
  customs_status: 'none',
  customs_location: '',
  customs_note: '',
  estimated_arrival: '',
  created_at_local: '',
  delivered_at_local: '',
  initial_location_label: '',
  initial_notes: '',
};

const toIsoOrNull = (localValue) => {
  if (!localValue) return null;
  const parsed = new Date(localValue);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
};

export default function ConsolePage() {
  const user = useAuthStore((s) => s.user);
  const [shipments, setShipments] = useState([]);
  const [paymentsByShipment, setPaymentsByShipment] = useState({});
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [customsOnly, setCustomsOnly] = useState(false);

  const [activeShipment, setActiveShipment] = useState(null);
  const [scanForm, setScanForm] = useState(INITIAL_SCAN_FORM);
  const [savingScan, setSavingScan] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [manualForm, setManualForm] = useState(INITIAL_MANUAL_FORM);
  const [creating, setCreating] = useState(false);

  const [shipmentToDelete, setShipmentToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [verifyingId, setVerifyingId] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [selectedWaybill, setSelectedWaybill] = useState(null);

  const loadConsoleData = useCallback(async () => {
    setLoading(true);
    setError('');

    const [{ data: shipRows, error: shipErr }, { data: payRows }, { data: customerRows }] =
      await Promise.all([
        supabase.from('shipments').select('*').order('created_at', { ascending: false }),
        supabase.from('shipment_payments').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('id, full_name, phone, role').order('full_name'),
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
    setCustomers(customerRows || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadConsoleData();
  }, [loadConsoleData]);

  const openCreateModal = () => {
    setError('');
    setFeedback('');
    setManualForm({
      ...INITIAL_MANUAL_FORM,
      tracking_number: generateTrackingNumber('RVXN'),
    });
    setCreateOpen(true);
  };

  const handleCreateShipment = async (e) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    setError('');
    setFeedback('');

    try {
      const userEnteredTracking = manualForm.tracking_number.trim().toUpperCase();
      let trackingNumber = userEnteredTracking || generateTrackingNumber('RVXN');

      const [originGeo, destGeo] = await Promise.all([
        resolveLocation(manualForm.sender_address.trim()),
        resolveLocation(manualForm.receiver_address.trim()),
      ]);

      const backdatedIso = toIsoOrNull(manualForm.created_at_local);
      const deliveredIso =
        manualForm.current_status === 'DELIVERED'
          ? toIsoOrNull(manualForm.delivered_at_local) || backdatedIso || new Date().toISOString()
          : null;

      const nextCustomsStatus =
        manualForm.current_status === 'CUSTOMS_HOLD' ? 'held' : manualForm.customs_status;

      const basePayload = {
        customer_id: manualForm.customer_id || null,
        sender_name: manualForm.sender_name.trim(),
        sender_phone: manualForm.sender_phone.trim(),
        sender_address: manualForm.sender_address.trim(),
        origin_zone: originGeo?.label || manualForm.sender_address.trim(),
        origin_lat: originGeo?.lat ?? null,
        origin_lng: originGeo?.lng ?? null,
        receiver_name: manualForm.receiver_name.trim(),
        receiver_phone: manualForm.receiver_phone.trim(),
        receiver_address: manualForm.receiver_address.trim(),
        destination_zone: destGeo?.label || manualForm.receiver_address.trim(),
        destination_lat: destGeo?.lat ?? null,
        destination_lng: destGeo?.lng ?? null,
        transport_mode: manualForm.transport_mode,
        service_level: manualForm.service_level,
        package_type: manualForm.package_type.trim() || 'Consignment Box',
        origin_port: manualForm.origin_port.trim() || originGeo?.label || null,
        destination_port: manualForm.destination_port.trim() || destGeo?.label || null,
        weight_kg: Number(manualForm.weight_kg || 0),
        dimensions_cm: manualForm.dimensions_cm.trim() || null,
        price_amount: 0,
        payment_status: manualForm.payment_status,
        current_status: manualForm.current_status,
        customs_status: nextCustomsStatus,
        customs_location: manualForm.customs_location.trim() || null,
        customs_note: manualForm.customs_note.trim() || null,
        estimated_arrival: manualForm.estimated_arrival || null,
        delivered_at: deliveredIso,
        ...(backdatedIso ? { created_at: backdatedIso, updated_at: backdatedIso } : {}),
      };

      let created = null;
      let insErr = null;

      for (let attempt = 0; attempt < 4; attempt += 1) {
        const res = await supabase
          .from('shipments')
          .insert({ ...basePayload, tracking_number: trackingNumber })
          .select()
          .single();

        created = res.data;
        insErr = res.error;

        if (!insErr) break;
        if (insErr.code !== '23505') break;

        if (userEnteredTracking && attempt === 0) {
          throw new Error(
            `Tracking number ${trackingNumber} already exists. Click "New" to generate another.`
          );
        }

        trackingNumber = generateTrackingNumber('RVXN');
      }

      if (insErr) throw insErr;

      const locationLabel =
        manualForm.initial_location_label.trim() ||
        manualForm.customs_location.trim() ||
        manualForm.origin_port.trim() ||
        originGeo?.label ||
        manualForm.sender_address.trim();

      const { error: evErr } = await supabase.from('tracking_events').insert({
        shipment_id: created.id,
        status: manualForm.current_status,
        location_label: locationLabel,
        from_location: manualForm.origin_port.trim() || originGeo?.label || null,
        to_location: manualForm.destination_port.trim() || destGeo?.label || null,
        lat: originGeo?.lat ?? null,
        lng: originGeo?.lng ?? null,
        notes:
          manualForm.initial_notes.trim() ||
          (nextCustomsStatus === 'held'
            ? manualForm.customs_note.trim() || 'Manually entered under customs hold.'
            : 'Picked up package.'),
        created_by: user?.id ?? null,
        ...(backdatedIso ? { occurred_at: backdatedIso } : {}),
      });

      if (evErr) throw evErr;

      setFeedback(`Created shipment ${created.tracking_number}.`);
      setCreateOpen(false);
      await loadConsoleData();
    } catch (err) {
      setError(err.message || 'Could not create shipment.');
    } finally {
      setCreating(false);
    }
  };

  const openScanModal = (shipment) => {
    setError('');
    setFeedback('');
    setActiveShipment(shipment);
    const normalizedStatus =
      shipment.current_status === 'CREATED'
        ? 'PICKED_UP'
        : shipment.current_status || 'PICKED_UP';

    setScanForm({
      status: normalizedStatus,
      occurred_at_local: '',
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
      const backdatedScanIso = toIsoOrNull(scanForm.occurred_at_local);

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
            scanForm.status === 'DELIVERED'
              ? backdatedScanIso || new Date().toISOString()
              : activeShipment.delivered_at,
          ...(backdatedScanIso ? { updated_at: backdatedScanIso } : {}),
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
        ...(backdatedScanIso ? { occurred_at: backdatedScanIso } : {}),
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

  const handleConfirmDelete = async () => {
    if (!shipmentToDelete || deleting) return;

    setDeleting(true);
    setError('');
    setFeedback('');

    try {
      const target = shipmentToDelete;

      const { error: evDelErr } = await supabase
        .from('tracking_events')
        .delete()
        .eq('shipment_id', target.id);
      if (evDelErr) throw evDelErr;

      const { error: payDelErr } = await supabase
        .from('shipment_payments')
        .delete()
        .eq('shipment_id', target.id);
      if (payDelErr) throw payDelErr;

      const { error: shipDelErr } = await supabase
        .from('shipments')
        .delete()
        .eq('id', target.id);
      if (shipDelErr) throw shipDelErr;

      setFeedback(`Deleted tracking record ${target.tracking_number}.`);
      setShipmentToDelete(null);
      await loadConsoleData();
    } catch (err) {
      setError(err.message || 'Could not delete shipment.');
    } finally {
      setDeleting(false);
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
              Create shipments, post freight scans, manage customs holds, verify crypto deposits, and print waybills.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadConsoleData}
              className="px-4 py-2 rounded-xl border border-line bg-card text-sm font-semibold text-primary hover:bg-surface"
            >
              Refresh Queue
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Add Shipment
            </button>
          </div>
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
                    <th className="py-3 px-4">Mode</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Operations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.map((s) => {
                    const isHeld = s.customs_status === 'held' || s.current_status === 'CUSTOMS_HOLD';
                    const payStatus = (s.payment_status || 'unpaid').toLowerCase();
                    const displayStatus =
                      s.current_status === 'CREATED' ? 'PICKED_UP' : s.current_status;

                    return (
                      <tr key={s.id} className="hover:bg-surface/60 transition">
                        <td className="py-3.5 px-4">
                          <p className="font-mono font-semibold text-primary">{s.tracking_number}</p>
                          <p className="text-xs text-secondary">{s.receiver_name}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <p className="font-semibold uppercase text-primary">
                            {s.transport_mode || 'air'} Freight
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
                            {isHeld ? 'HELD AT CUSTOMS' : displayStatus.replaceAll('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openScanModal(s)}
                              className="px-3 py-1.5 rounded-lg bg-brand-navy text-white text-xs font-semibold hover:opacity-95"
                            >
                              Update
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
                            <button
                              type="button"
                              onClick={() => {
                                setError('');
                                setFeedback('');
                                setShipmentToDelete(s);
                              }}
                              className="p-2 rounded-lg border border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10"
                              title="Delete tracking record"
                            >
                              <Trash2 className="w-4 h-4" />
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

      {shipmentToDelete && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-card border border-line shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-line flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                  Destructive Action
                </p>
                <h2 className="text-lg font-bold text-primary">Delete Tracking Record?</h2>
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setShipmentToDelete(null)}
                className="p-2 rounded-lg border border-line text-secondary hover:text-primary disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-3 text-sm">
              <p className="text-secondary">
                This permanently removes the shipment, its tracking scan history, and linked payment records.
              </p>
              <div className="p-3.5 rounded-xl bg-surface border border-line space-y-1">
                <p className="font-mono font-semibold text-primary">
                  {shipmentToDelete.tracking_number}
                </p>
                <p className="text-xs text-secondary">
                  Recipient: {shipmentToDelete.receiver_name || 'N/A'}
                </p>
                <p className="text-xs text-secondary">
                  Route: {shipmentToDelete.origin_port || shipmentToDelete.origin_zone} →{' '}
                  {shipmentToDelete.destination_port || shipmentToDelete.destination_zone}
                </p>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-line flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setShipmentToDelete(null)}
                className="px-4 py-2 rounded-lg border border-line text-sm text-secondary hover:text-primary disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-50"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                <Trash2 className="w-4 h-4" />
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}

      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateShipment}
            className="w-full max-w-3xl rounded-2xl bg-card border border-line shadow-2xl overflow-hidden my-6"
          >
            <div className="px-6 py-4 border-b border-line flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">
                  Manual Dispatch Entry
                </p>
                <h2 className="text-lg font-bold text-primary">Add Shipment (Backdate Supported)</h2>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-2 rounded-lg border border-line text-secondary hover:text-primary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm max-h-[75vh] overflow-y-auto">
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">Tracking #</label>
                  <div className="flex gap-1.5">
                    <input
                      required
                      value={manualForm.tracking_number}
                      onChange={(e) =>
                        setManualForm((p) => ({
                          ...p,
                          tracking_number: e.target.value.toUpperCase(),
                        }))
                      }
                      className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line font-mono text-primary"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setManualForm((p) => ({
                          ...p,
                          tracking_number: generateTrackingNumber('RVXN'),
                        }))
                      }
                      className="px-3 py-2 rounded-lg border border-line bg-card text-xs font-semibold text-secondary hover:text-primary shrink-0"
                    >
                      New
                    </button>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-secondary mb-1">
                    Assign Customer (optional)
                  </label>
                  <select
                    value={manualForm.customer_id}
                    onChange={(e) => setManualForm((p) => ({ ...p, customer_id: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                  >
                    <option value="">Unassigned / Guest shipment</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.full_name} {c.phone ? `(${c.phone})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-surface border border-line grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">
                    Backdate Created / Scan At
                  </label>
                  <input
                    type="datetime-local"
                    value={manualForm.created_at_local}
                    onChange={(e) => setManualForm((p) => ({ ...p, created_at_local: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-card border border-line text-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">Initial Status</label>
                  <select
                    value={manualForm.current_status}
                    onChange={(e) =>
                      setManualForm((p) => ({
                        ...p,
                        current_status: e.target.value,
                        customs_status: e.target.value === 'CUSTOMS_HOLD' ? 'held' : p.customs_status,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-card border border-line text-primary"
                  >
                    {SCAN_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replaceAll('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">
                    Delivered At (if Delivered)
                  </label>
                  <input
                    type="datetime-local"
                    disabled={manualForm.current_status !== 'DELIVERED'}
                    value={manualForm.delivered_at_local}
                    onChange={(e) => setManualForm((p) => ({ ...p, delivered_at_local: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-card border border-line text-primary disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Sender name"
                  value={manualForm.sender_name}
                  onChange={(e) => setManualForm((p) => ({ ...p, sender_name: e.target.value }))}
                  className="px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                />
                <input
                  required
                  placeholder="Sender phone"
                  value={manualForm.sender_phone}
                  onChange={(e) => setManualForm((p) => ({ ...p, sender_phone: e.target.value }))}
                  className="px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                />
                <input
                  required
                  placeholder="Sender address"
                  value={manualForm.sender_address}
                  onChange={(e) => setManualForm((p) => ({ ...p, sender_address: e.target.value }))}
                  className="sm:col-span-2 px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                />
                <input
                  required
                  placeholder="Recipient name"
                  value={manualForm.receiver_name}
                  onChange={(e) => setManualForm((p) => ({ ...p, receiver_name: e.target.value }))}
                  className="px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                />
                <input
                  required
                  placeholder="Recipient phone"
                  value={manualForm.receiver_phone}
                  onChange={(e) => setManualForm((p) => ({ ...p, receiver_phone: e.target.value }))}
                  className="px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                />
                <input
                  required
                  placeholder="Recipient address"
                  value={manualForm.receiver_address}
                  onChange={(e) => setManualForm((p) => ({ ...p, receiver_address: e.target.value }))}
                  className="sm:col-span-2 px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <select
                  value={manualForm.transport_mode}
                  onChange={(e) => setManualForm((p) => ({ ...p, transport_mode: e.target.value }))}
                  className="px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                >
                  <option value="air">Air Freight</option>
                  <option value="sea">Sea Freight</option>
                  <option value="road">Road Freight</option>
                </select>
                <select
                  value={manualForm.service_level}
                  onChange={(e) => setManualForm((p) => ({ ...p, service_level: e.target.value }))}
                  className="px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                >
                  <option value="express">Express</option>
                  <option value="standard">Standard</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  placeholder="Weight (kg)"
                  value={manualForm.weight_kg}
                  onChange={(e) => setManualForm((p) => ({ ...p, weight_kg: e.target.value }))}
                  className="px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  placeholder="Origin port / hub"
                  value={manualForm.origin_port}
                  onChange={(e) => setManualForm((p) => ({ ...p, origin_port: e.target.value }))}
                  className="px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                />
                <input
                  placeholder="Destination port / hub"
                  value={manualForm.destination_port}
                  onChange={(e) => setManualForm((p) => ({ ...p, destination_port: e.target.value }))}
                  className="px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                />
                <select
                  value={manualForm.payment_status}
                  onChange={(e) => setManualForm((p) => ({ ...p, payment_status: e.target.value }))}
                  className="px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                >
                  <option value="paid">Paid</option>
                  <option value="confirming">Confirming</option>
                  <option value="unpaid">Unpaid</option>
                </select>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  placeholder="Package type"
                  value={manualForm.package_type}
                  onChange={(e) => setManualForm((p) => ({ ...p, package_type: e.target.value }))}
                  className="px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                />
                <input
                  placeholder="Dimensions (e.g. 40x30x25 cm)"
                  value={manualForm.dimensions_cm}
                  onChange={(e) => setManualForm((p) => ({ ...p, dimensions_cm: e.target.value }))}
                  className="px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                />
                <input
                  type="date"
                  value={manualForm.estimated_arrival}
                  onChange={(e) => setManualForm((p) => ({ ...p, estimated_arrival: e.target.value }))}
                  className="px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                />
              </div>

              <div className="p-4 rounded-xl bg-surface border border-line grid sm:grid-cols-3 gap-3">
                <select
                  value={manualForm.customs_status}
                  onChange={(e) => setManualForm((p) => ({ ...p, customs_status: e.target.value }))}
                  className="px-3 py-2 rounded-lg bg-card border border-line text-primary"
                >
                  <option value="none">Customs: Not applicable</option>
                  <option value="pending">Customs: Pending</option>
                  <option value="held">Customs: Held</option>
                  <option value="cleared">Customs: Cleared</option>
                </select>
                <input
                  placeholder="Customs location"
                  value={manualForm.customs_location}
                  onChange={(e) => setManualForm((p) => ({ ...p, customs_location: e.target.value }))}
                  className="px-3 py-2 rounded-lg bg-card border border-line text-primary"
                />
                <input
                  placeholder="Customs note"
                  value={manualForm.customs_note}
                  onChange={(e) => setManualForm((p) => ({ ...p, customs_note: e.target.value }))}
                  className="px-3 py-2 rounded-lg bg-card border border-line text-primary"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  placeholder="Initial scan location (optional)"
                  value={manualForm.initial_location_label}
                  onChange={(e) =>
                    setManualForm((p) => ({ ...p, initial_location_label: e.target.value }))
                  }
                  className="px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                />
                <input
                  placeholder="Initial tracking note (optional)"
                  value={manualForm.initial_notes}
                  onChange={(e) => setManualForm((p) => ({ ...p, initial_notes: e.target.value }))}
                  className="px-3 py-2.5 rounded-lg bg-surface border border-line text-primary"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-line flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-lg border border-line text-sm text-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2 rounded-lg bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-50"
              >
                {creating && <Loader2 className="w-4 h-4 animate-spin" />}
                Create Shipment
              </button>
            </div>
          </form>
        </div>
      )}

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
              <div className="p-3.5 rounded-xl bg-surface border border-line grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-secondary mb-1">
                    Backdate Scan At (optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={scanForm.occurred_at_local}
                    onChange={(e) =>
                      setScanForm((p) => ({ ...p, occurred_at_local: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-card border border-line text-primary"
                  />
                </div>
                <div className="flex items-end text-xs text-secondary pb-1">
                  Leave blank to record this scan using the current date and time.
                </div>
              </div>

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
                  <label className="block text-xs font-semibold text-secondary mb-1">Expected Arrival Date</label>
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
                Save Update
              </button>
            </div>
          </form>
        </div>
      )}

      <WaybillModal shipment={selectedWaybill} onClose={() => setSelectedWaybill(null)} />
    </div>
  );
}
