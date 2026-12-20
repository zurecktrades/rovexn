import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  Package,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Copy,
  Check,
  Plane,
  Ship,
  Truck,
  ShieldAlert,
  Navigation,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import Navbar from '../components/Navbar';
import ShipmentMap from '../components/ShipmentMap';

const STATUS_STEPS = ['CREATED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED'];

const formatStatus = (s) => (s || 'CREATED').replaceAll('_', ' ');

const formatEventTime = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString([], {
    month: 'numeric',
    day: 'numeric',
    year: '2-digit',
    hour: 'numeric',
    minute: '2-digit',
  });
};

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
    className: 'bg-surface text-secondary border border-line',
  };
};

const getModeMeta = (mode) => {
  const m = (mode || 'air').toLowerCase();
  if (m === 'sea') return { label: 'Sea Freight', Icon: Ship };
  if (m === 'road') return { label: 'Road Freight', Icon: Truck };
  return { label: 'Air Freight', Icon: Plane };
};

const normalizeShipment = (raw) => {
  if (!raw) return null;

  const originCoords =
    raw.origin_coords ||
    (typeof raw.origin_lat === 'number' && typeof raw.origin_lng === 'number'
      ? { lat: raw.origin_lat, lng: raw.origin_lng }
      : null);

  const destinationCoords =
    raw.destination_coords ||
    (typeof raw.destination_lat === 'number' && typeof raw.destination_lng === 'number'
      ? { lat: raw.destination_lat, lng: raw.destination_lng }
      : null);

  return {
    ...raw,
    origin_coords: originCoords,
    destination_coords: destinationCoords,
    events: Array.isArray(raw.events) ? raw.events : [],
  };
};

export default function TrackPage() {
  const { trackingNumber } = useParams();
  const navigate = useNavigate();

  const [query, setQuery] = useState(trackingNumber || '');
  const [shipment, setShipment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!trackingNumber) return;
    setQuery(trackingNumber);

    let active = true;
    const fetchTracking = async () => {
      setLoading(true);
      setNotFound(false);
      setShipment(null);

      const { data, error } = await supabase.rpc('track_shipment', {
        p_tracking_number: trackingNumber,
      });

      if (!active) return;

      if (error || !data) {
        setNotFound(true);
      } else {
        setShipment(normalizeShipment(data));
      }
      setLoading(false);
    };

    fetchTracking();
    return () => {
      active = false;
    };
  }, [trackingNumber]);

  const handleSearch = (e) => {
    e.preventDefault();
    const cleaned = query.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/track/${encodeURIComponent(cleaned)}`);
  };

  const handleCopyTracking = async () => {
    if (!shipment?.tracking_number) return;
    try {
      await navigator.clipboard.writeText(shipment.tracking_number);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const events = shipment?.events || [];
  const latestEvent = events[0] || null;
  const isDelivered = shipment?.current_status === 'DELIVERED';
  const isCustomsHeld =
    shipment?.customs_status === 'held' || shipment?.current_status === 'CUSTOMS_HOLD';
  const isException = shipment?.current_status === 'EXCEPTION';
  const currentStepIndex = shipment
    ? isCustomsHeld
      ? 2
      : STATUS_STEPS.indexOf(shipment.current_status)
    : -1;
  const paymentBadge = getPaymentBadge(shipment?.payment_status);
  const { label: modeLabel, Icon: ModeIcon } = getModeMeta(shipment?.transport_mode);

  const headline = isCustomsHeld
    ? 'Your package is temporarily held.'
    : isDelivered
    ? formatEventTime(shipment?.delivered_at || latestEvent?.occurred_at)
    : shipment?.tracking_number;

  return (
    <div className="min-h-screen bg-page text-primary flex flex-col">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 py-10 w-full flex-1">
        <h1 className="text-3xl font-bold text-primary">Track your shipment</h1>
        <p className="mt-1 text-sm text-secondary">
          Enter your Rovexn tracking number to view live scan history and delivery status.
        </p>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="mt-6 flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="RVXN-849201Z"
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-card border border-line text-primary placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-brand-orange/40"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-semibold transition"
          >
            Track
          </button>
        </form>

        {/* Loading */}
        {loading && (
          <div className="mt-12 flex items-center justify-center gap-2 text-secondary">
            <Loader2 className="w-5 h-5 animate-spin text-brand-orange" />
            Looking up parcel...
          </div>
        )}

        {/* Not Found */}
        {notFound && !loading && (
          <div className="mt-8 p-6 rounded-2xl bg-card border border-line text-center">
            <AlertTriangle className="w-8 h-8 text-brand-orange mx-auto mb-2" />
            <h2 className="font-semibold text-primary">Tracking number not found</h2>
            <p className="mt-1 text-sm text-secondary">
              Double-check{' '}
              <span className="font-mono font-medium text-primary">{trackingNumber}</span> and try again.
            </p>
          </div>
        )}

        {/* Shipment Details */}
        {shipment && !loading && (
          <div className="mt-8 space-y-6">
            {/* Hero Status Card */}
            <div className="p-6 rounded-2xl bg-card border border-line">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                    Rovexn / Shipment {shipment.tracking_number}
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-navy dark:text-white">
                      {headline}
                    </h2>
                    <button
                      type="button"
                      onClick={handleCopyTracking}
                      className="p-1.5 rounded-lg border border-line bg-surface text-secondary hover:text-primary"
                      title="Copy tracking number"
                    >
                      {copied ? (
                        <Check className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  <p className="mt-1.5 text-sm text-secondary">
                    {shipment.origin_port || shipment.origin_zone} →{' '}
                    {shipment.destination_port || shipment.destination_zone} •{' '}
                    <span className="capitalize">{shipment.service_level}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${paymentBadge.className}`}>
                    {paymentBadge.label}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      isDelivered
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                        : isCustomsHeld
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                        : isException
                        ? 'bg-red-500/15 text-red-700 dark:text-red-400'
                        : 'bg-brand-orange/15 text-brand-orange'
                    }`}
                  >
                    {isCustomsHeld ? 'Held at customs' : formatStatus(shipment.current_status)}
                  </span>
                </div>
              </div>

              {/* Progress Stepper */}
              <div className="mt-8 grid grid-cols-5 gap-2">
                {STATUS_STEPS.map((step, idx) => {
                  const completed = currentStepIndex >= idx && !isException;
                  return (
                    <div key={step} className="flex flex-col items-center text-center">
                      <div
                        className={`w-full h-2 rounded-full transition ${
                          isCustomsHeld && idx === 2
                            ? 'bg-amber-500'
                            : completed
                            ? 'bg-brand-orange'
                            : 'bg-surface'
                        }`}
                      />
                      <span
                        className={`mt-2 text-[11px] font-medium leading-tight ${
                          completed ? 'text-primary' : 'text-secondary'
                        }`}
                      >
                        {isCustomsHeld && idx === 2 ? 'HELD AT CUSTOMS' : formatStatus(step)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ETA + Action Required Bar */}
            <div className="rounded-2xl bg-brand-navy text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-300">
                  Estimated arrival
                </p>
                <p className="text-base font-bold mt-0.5">
                  {shipment.estimated_arrival || 'Pending schedule'}
                </p>
              </div>
              {isCustomsHeld && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-orange text-white text-xs font-semibold">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Action required
                </span>
              )}
            </div>

            {/* 3 Summary Info Cards */}
            <div className="grid md:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-card border border-line space-y-2">
                <div className="w-9 h-9 rounded-xl bg-surface flex items-center justify-center text-brand-orange">
                  <MapPin className="w-4 h-4" />
                </div>
                <p className="text-xs font-semibold text-secondary">Current location</p>
                <p className="font-bold text-primary text-sm">
                  {isCustomsHeld
                    ? shipment.customs_location || latestEvent?.location_label || 'Customs facility'
                    : latestEvent?.location_label || shipment.origin_port || shipment.origin_zone}
                </p>
                <p className="text-xs text-secondary leading-relaxed">
                  {isCustomsHeld
                    ? shipment.customs_note ||
                      latestEvent?.notes ||
                      'Temporarily held pending customs verification and manifest inspection.'
                    : latestEvent?.notes || 'Label created — awaiting next facility scan.'}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-card border border-line space-y-2">
                <div className="w-9 h-9 rounded-xl bg-surface flex items-center justify-center text-brand-orange">
                  <ModeIcon className="w-4 h-4" />
                </div>
                <p className="text-xs font-semibold text-secondary">Package</p>
                <p className="font-bold text-primary text-sm">{modeLabel}</p>
                <p className="text-xs text-secondary">
                  {shipment.package_type || 'Consignment Box'}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-card border border-line space-y-2">
                <div className="w-9 h-9 rounded-xl bg-surface flex items-center justify-center text-brand-orange">
                  <Navigation className="w-4 h-4" />
                </div>
                <p className="text-xs font-semibold text-secondary">Route</p>
                <p className="font-bold text-primary text-sm">
                  {shipment.destination_port || shipment.destination_zone}
                </p>
                <p className="text-xs text-secondary">
                  From {shipment.origin_port || shipment.origin_zone}
                </p>
              </div>
            </div>

            {/* Latest Shipment Update Strip */}
            {latestEvent?.notes && (
              <div className="p-5 rounded-2xl bg-card border border-line flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-brand-orange/15 text-brand-orange flex items-center justify-center shrink-0">
                  {isCustomsHeld ? (
                    <ShieldAlert className="w-4 h-4" />
                  ) : (
                    <Package className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
                    Latest shipment update
                  </p>
                  <p className="text-sm font-medium text-primary mt-0.5 leading-relaxed">
                    {latestEvent.notes}
                  </p>
                  {latestEvent.location_label && (
                    <p className="text-xs text-secondary mt-1">{latestEvent.location_label}</p>
                  )}
                </div>
              </div>
            )}

            {/* Hub-to-Hub Route Map */}
            <ShipmentMap shipment={shipment} />

            {/* Journey Log / Vertical Event Timeline */}
            <div className="p-6 rounded-2xl bg-card border border-line">
              <div className="flex items-baseline justify-between gap-2 mb-5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                    Journey Log
                  </p>
                  <h3 className="text-lg font-semibold text-primary">
                    Every handoff, accounted for.
                  </h3>
                </div>
                <span className="text-xs text-secondary">
                  {events.length} {events.length === 1 ? 'update' : 'updates'}
                </span>
              </div>

              {events.length === 0 ? (
                <div className="flex items-center gap-3 text-sm text-secondary">
                  <Package className="w-4 h-4 text-brand-orange shrink-0" />
                  Label created — awaiting first scan.
                </div>
              ) : (
                <ol className="relative ml-2.5 border-l-2 border-emerald-500/70 space-y-6">
                  {events.map((ev, i) => {
                    const isLatest = i === 0;
                    const evHeld = ev.status === 'CUSTOMS_HOLD';
                    return (
                      <li key={ev.id || `${ev.status}-${ev.occurred_at}-${i}`} className="pl-6 relative">
                        <span
                          className={`absolute -left-[11px] top-0.5 flex items-center justify-center w-5 h-5 rounded-full border-2 border-card ${
                            evHeld
                              ? 'bg-amber-500 text-white'
                              : isLatest
                              ? 'bg-brand-orange text-white'
                              : 'bg-emerald-500 text-white'
                          }`}
                        >
                          {ev.status === 'DELIVERED' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : evHeld ? (
                            <ShieldAlert className="w-3 h-3" />
                          ) : (
                            <MapPin className="w-3 h-3" />
                          )}
                        </span>

                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="text-xs font-bold uppercase tracking-wider text-primary">
                            {evHeld ? 'Held at customs' : formatStatus(ev.status)}
                          </p>
                          <time className="text-xs text-secondary">
                            {formatEventTime(ev.occurred_at || ev.created_at)}
                          </time>
                        </div>

                        {(ev.from_location || ev.to_location) ? (
                          <p className="text-xs font-semibold text-brand-orange mt-1">
                            {ev.from_location || 'Origin'} →{' '}
                            {ev.to_location || ev.location_label || 'Destination'}
                          </p>
                        ) : (
                          ev.location_label && (
                            <p className="text-sm text-secondary mt-0.5">{ev.location_label}</p>
                          )
                        )}

                        {ev.notes && (
                          <p className="mt-1.5 text-xs text-secondary/90 leading-relaxed">
                            {ev.notes}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
