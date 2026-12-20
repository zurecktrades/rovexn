import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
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
  Clock3,
  CalendarDays,
  ArrowRight,
  RefreshCw,
  User,
  Phone,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import Navbar from '../components/Navbar';
import ShipmentMap from '../components/ShipmentMap';

const STATUS_STEPS = [
  'PICKED_UP',
  'OUT_FOR_DELIVERY',
  'IN_TRANSIT',
  'DELIVERED',
];

const formatStatus = (status) =>
  (status || 'PICKED_UP')
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

const formatEventTime = (iso) => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const formatDate = (value) => {
  if (!value) return 'Pending schedule';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString([], {
    weekday: 'short',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
};

const getPaymentBadge = (status) => {
  const normalized = (status || 'unpaid').toLowerCase();
  if (normalized === 'paid') {
    return { label: 'Paid', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' };
  }
  if (normalized === 'confirming' || normalized === 'pending') {
    return { label: 'Payment pending', className: 'bg-amber-50 text-amber-700 ring-amber-200' };
  }
  return {
    label: formatStatus(normalized),
    className: 'bg-slate-100 text-slate-600 ring-slate-200',
  };
};

const getModeMeta = (mode) => {
  const normalized = (mode || 'air').toLowerCase();
  if (normalized === 'sea') return { label: 'Sea freight', Icon: Ship };
  if (normalized === 'road') return { label: 'Road transport', Icon: Truck };
  return { label: 'Air freight', Icon: Plane };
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

  const normalizedStatus =
    raw.current_status === 'CREATED' ? 'PICKED_UP' : raw.current_status;

  return {
    ...raw,
    current_status: normalizedStatus,
    origin_coords: originCoords,
    destination_coords: destinationCoords,
    events: Array.isArray(raw.events) ? raw.events : [],
  };
};

const pageMotion = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
};

const listMotion = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

export default function TrackPage() {
  const { trackingNumber } = useParams();
  const navigate = useNavigate();

  const [query, setQuery] = useState(trackingNumber || '');
  const [shipment, setShipment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [fetchError, setFetchError] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!trackingNumber) {
      setShipment(null);
      setNotFound(false);
      setFetchError(false);
      return undefined;
    }

    setQuery(trackingNumber);
    let active = true;

    const fetchTracking = async () => {
      setLoading(true);
      setNotFound(false);
      setFetchError(false);
      setShipment(null);

      try {
        const { data, error } = await supabase.rpc('track_shipment', {
          p_tracking_number: trackingNumber,
        });

        if (!active) return;

        if (error) {
          console.error('Tracking lookup failed:', error);
          setFetchError(true);
          setNotFound(false);
        } else if (!data) {
          setNotFound(true);
        } else {
          setShipment(normalizeShipment(data));
        }
      } catch (error) {
        if (!active) return;
        console.error('Tracking lookup failed:', error);
        setFetchError(true);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchTracking();

    return () => {
      active = false;
    };
  }, [trackingNumber]);

  const handleSearch = (event) => {
    event.preventDefault();
    const cleaned = query.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/track/${encodeURIComponent(cleaned)}`);
  };

  const handleCopyTracking = async () => {
    if (!shipment?.tracking_number) return;
    try {
      await navigator.clipboard.writeText(shipment.tracking_number);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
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
  const currentLocation = isCustomsHeld
    ? shipment?.customs_location || latestEvent?.location_label || 'Customs facility'
    : latestEvent?.location_label || shipment?.origin_port || shipment?.origin_zone || 'Awaiting first scan';

  const statusLabel = isCustomsHeld
    ? 'Held at customs'
    : isException
      ? 'Delivery exception'
      : formatStatus(shipment?.current_status);

  const statusColor = isDelivered
    ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
    : isCustomsHeld
      ? 'bg-amber-50 text-amber-700 ring-amber-200'
      : isException
        ? 'bg-red-50 text-red-700 ring-red-200'
        : 'bg-blue-50 text-blue-700 ring-blue-200';

  return (
    <div className="min-h-screen bg-page text-primary">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-9 sm:px-6 sm:pt-12 lg:px-8">
        <motion.section
          initial="hidden"
          animate="visible"
          variants={pageMotion}
          className="mx-auto max-w-3xl text-center"
        >
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-primary sm:text-4xl">
            Track your shipment
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-secondary sm:text-base">
            Get the latest available updates on your shipment, from collection through to delivery.
          </p>

          <form
            onSubmit={handleSearch}
            className="mt-8 flex flex-col gap-2 rounded-2xl border border-line bg-card p-2 shadow-sm sm:flex-row"
          >
            <div className="relative min-w-0 flex-1">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Enter your tracking number"
                aria-label="Tracking number"
                autoComplete="off"
                className="h-12 w-full rounded-xl bg-transparent pl-12 pr-4 text-sm text-primary outline-none placeholder:text-secondary/70 focus:bg-surface"
              />
            </div>
            <button
              type="submit"
              disabled={!query.trim()}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-orange px-7 text-sm font-semibold text-white transition hover:bg-brand-orange-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              Track shipment
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </motion.section>

        <AnimatePresence mode="wait">
          {loading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mx-auto mt-10 max-w-3xl rounded-2xl border border-line bg-card p-10 text-center"
            >
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-brand-orange" />
              <p className="mt-4 font-semibold text-primary">Finding your shipment</p>
              <p className="mt-1 text-sm text-secondary">
                Please wait while we retrieve the latest tracking information.
              </p>
            </motion.div>
          )}

          {notFound && !loading && (
            <motion.div
              key="not-found"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mx-auto mt-10 max-w-3xl rounded-2xl border border-line bg-card p-8 text-center shadow-sm"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                <AlertTriangle className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-primary">Tracking number not found</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-secondary">
                We could not find a shipment matching{' '}
                <span className="font-semibold text-primary">{trackingNumber}</span>. Check the
                number and try again.
              </p>
            </motion.div>
          )}

          {fetchError && !loading && (
            <motion.div
              key="fetch-error"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mx-auto mt-10 max-w-3xl rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
            >
              <AlertTriangle className="mx-auto h-7 w-7 text-red-600" />
              <h2 className="mt-3 font-bold text-red-800">Unable to retrieve tracking details</h2>
              <p className="mt-1 text-sm text-red-700">
                There was a problem connecting to the tracking service. Please try again.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-800"
              >
                <RefreshCw className="h-4 w-4" />
                Try again
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {shipment && !loading && (
          <motion.div
            initial="hidden"
            animate="visible"
            variants={listMotion}
            className="mt-10 space-y-6"
          >
            <motion.section
              variants={pageMotion}
              className="overflow-hidden rounded-3xl border border-line bg-card shadow-sm"
            >
              <div className="border-b border-line p-5 sm:p-7">
                <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-[0.15em] text-secondary">
                      Shipment overview
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <h2 className="break-all text-xl font-extrabold tracking-tight text-primary sm:text-2xl">
                        {shipment.tracking_number}
                      </h2>
                      <button
                        type="button"
                        onClick={handleCopyTracking}
                        title="Copy tracking number"
                        aria-label="Copy tracking number"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-secondary transition hover:border-brand-orange hover:text-brand-orange"
                      >
                        {copied ? (
                          <Check className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                      {copied && (
                        <span className="text-xs font-medium text-emerald-600">Copied</span>
                      )}
                    </div>
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-secondary">
                      <span>{shipment.origin_port || shipment.origin_zone || 'Origin pending'}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-brand-orange" />
                      <span>
                        {shipment.destination_port || shipment.destination_zone || 'Destination pending'}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <span className={`inline-flex items-center rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${statusColor}`}>
                      {statusLabel}
                    </span>
                    <span className={`inline-flex items-center rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${paymentBadge.className}`}>
                      {paymentBadge.label}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-7">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-sm font-medium text-secondary">Current shipment status</p>
                    <h3 className="mt-1 text-2xl font-bold tracking-tight text-primary sm:text-3xl">
                      {isDelivered
                        ? 'Shipment delivered'
                        : isCustomsHeld
                          ? 'Held at customs'
                          : isException
                            ? 'Delivery needs attention'
                            : statusLabel}
                    </h3>
                    <p className="mt-2 text-sm text-secondary">
                      {latestEvent?.occurred_at || latestEvent?.created_at
                        ? `Last update: ${formatEventTime(latestEvent.occurred_at || latestEvent.created_at)}`
                        : 'Shipment information is being prepared.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-sm font-medium text-secondary">
                    <MapPin className="h-4 w-4 text-brand-orange" />
                    <span>{currentLocation}</span>
                  </div>
                </div>

                <div className="mt-8">
                  <div className="grid grid-cols-4 gap-2 sm:gap-3">
                    {STATUS_STEPS.map((step, index) => {
                      const complete = currentStepIndex >= index && !isException;
                      const active = currentStepIndex === index && !isDelivered;
                      const heldStep = isCustomsHeld && index === 2;

                      return (
                        <div key={step} className="min-w-0">
                          <div
                            className={`h-1.5 rounded-full ${
                              heldStep
                                ? 'bg-amber-500'
                                : complete
                                  ? 'bg-brand-orange'
                                  : 'bg-slate-100'
                            }`}
                          />
                          <p
                            className={`mt-2 text-[10px] font-semibold leading-4 sm:text-xs ${
                              complete || active ? 'text-primary' : 'text-secondary'
                            }`}
                          >
                            {heldStep ? 'Customs hold' : formatStatus(step)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                  {isException && (
                    <p className="mt-4 flex items-center gap-2 text-sm font-medium text-red-600">
                      <AlertTriangle className="h-4 w-4" />
                      Please contact support for assistance with this shipment.
                    </p>
                  )}
                </div>
              </div>
            </motion.section>

            <motion.section variants={pageMotion} className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-4 rounded-2xl bg-brand-navy p-5 text-white sm:p-6">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-brand-orange">
                  <CalendarDays className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    {isDelivered ? 'Delivered on' : 'Estimated arrival'}
                  </p>
                  <p className="mt-1 text-base font-bold">
                    {formatDate(isDelivered ? shipment.delivered_at || latestEvent?.occurred_at : shipment.estimated_arrival)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-2xl border border-line bg-card p-5 sm:p-6">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-brand-orange">
                  <ModeIcon className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
                    Transport method
                  </p>
                  <p className="mt-1 text-base font-bold text-primary">{modeLabel}</p>
                  <p className="mt-0.5 text-xs text-secondary">
                    {shipment.service_level || 'Standard service'}
                    {shipment.package_type ? ` · ${shipment.package_type}` : ''}
                  </p>
                </div>
              </div>
            </motion.section>

            <motion.section variants={pageMotion} className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-line bg-card p-5 sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-brand-orange">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
                      Sender details
                    </p>
                    <h3 className="mt-0.5 font-bold text-primary">
                      {shipment.sender_name || '—'}
                    </h3>
                  </div>
                </div>
                <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm text-secondary">
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                    <span>{shipment.sender_phone || '—'}</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <span>{shipment.sender_address || '—'}</span>
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-card p-5 sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-brand-orange">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
                      Receiver details
                    </p>
                    <h3 className="mt-0.5 font-bold text-primary">
                      {shipment.receiver_name || '—'}
                    </h3>
                  </div>
                </div>
                <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm text-secondary">
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                    <span>{shipment.receiver_phone || '—'}</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <span>{shipment.receiver_address || '—'}</span>
                  </p>
                </div>
              </div>
            </motion.section>

            {isCustomsHeld && (
              <motion.div
                variants={pageMotion}
                className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5"
              >
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <h3 className="font-bold text-amber-900">Customs action may be required</h3>
                  <p className="mt-1 text-sm leading-6 text-amber-800">
                    {shipment.customs_note ||
                      latestEvent?.notes ||
                      'Your shipment is temporarily held for customs processing. Please contact ROVEXN support for further information.'}
                  </p>
                </div>
              </motion.div>
            )}

            <motion.section variants={pageMotion} className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-line bg-card p-5 sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-brand-orange">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
                      Latest known location
                    </p>
                    <h3 className="mt-0.5 font-bold text-primary">{currentLocation}</h3>
                  </div>
                </div>
                {latestEvent?.notes && (
                  <p className="mt-4 border-t border-line pt-4 text-sm leading-6 text-secondary">
                    {latestEvent.notes}
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-line bg-card p-5 sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-brand-orange">
                    <Navigation className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
                      Shipment route
                    </p>
                    <h3 className="mt-0.5 font-bold text-primary">
                      {shipment.origin_port || shipment.origin_zone || 'Origin pending'}
                      <span className="mx-2 text-brand-orange">→</span>
                      {shipment.destination_port || shipment.destination_zone || 'Destination pending'}
                    </h3>
                  </div>
                </div>
                <p className="mt-4 border-t border-line pt-4 text-sm text-secondary">
                  Follow the shipment journey and recorded facility updates below.
                </p>
              </div>
            </motion.section>

            <motion.section variants={pageMotion}>
              <div className="mb-3">
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-brand-orange">
                  Shipment route
                </p>
                <h3 className="mt-1 text-xl font-bold text-primary">Route overview</h3>
              </div>
              <div className="overflow-hidden rounded-2xl border border-line bg-card">
                <ShipmentMap shipment={shipment} />
              </div>
            </motion.section>

            <motion.section
              variants={pageMotion}
              className="rounded-2xl border border-line bg-card p-5 sm:p-7"
            >
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.15em] text-brand-orange">
                    Tracking history
                  </p>
                  <h3 className="mt-1 text-xl font-bold text-primary">Shipment journey</h3>
                  <p className="mt-1 text-sm text-secondary">
                    Recorded scans and shipment milestones.
                  </p>
                </div>
                <span className="rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-secondary">
                  {events.length} {events.length === 1 ? 'update' : 'updates'}
                </span>
              </div>

              {events.length === 0 ? (
                <div className="flex items-start gap-3 py-6">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-brand-orange">
                    <Clock3 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-primary">Picked up</p>
                    <p className="mt-1 text-sm leading-6 text-secondary">
                      Your shipment has been picked up. Tracking updates will appear here as it moves through the delivery process.
                    </p>
                  </div>
                </div>
              ) : (
                <ol className="relative ml-2 mt-6 space-y-7 border-l border-slate-200">
                  {events.map((event, index) => {
                    const isLatest = index === 0;
                    const eventHeld = event.status === 'CUSTOMS_HOLD';
                    const eventDelivered = event.status === 'DELIVERED';
                    const displayStatus =
                      event.status === 'CREATED' ? 'PICKED_UP' : event.status;

                    return (
                      <motion.li
                        key={event.id || `${displayStatus}-${event.occurred_at}-${index}`}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.35, delay: Math.min(index * 0.06, 0.3) }}
                        className="relative pl-8"
                      >
                        <span
                          className={`absolute -left-[11px] top-0 flex h-5 w-5 items-center justify-center rounded-full border-[3px] border-card ${
                            eventHeld
                              ? 'bg-amber-500'
                              : eventDelivered
                                ? 'bg-emerald-500'
                                : isLatest
                                  ? 'bg-brand-orange'
                                  : 'bg-slate-300'
                          }`}
                        >
                          {eventDelivered ? (
                            <CheckCircle2 className="h-3 w-3 text-white" />
                          ) : eventHeld ? (
                            <ShieldAlert className="h-3 w-3 text-white" />
                          ) : (
                            <span className="h-1.5 w-1.5 rounded-full bg-white" />
                          )}
                        </span>

                        <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-start">
                          <div>
                            <p className="text-sm font-bold text-primary">
                              {eventHeld ? 'Held at customs' : formatStatus(displayStatus)}
                              {isLatest && (
                                <span className="ml-2 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-orange">
                                  Latest
                                </span>
                              )}
                            </p>
                          
                          </div>
                          <time className="shrink-0 text-xs text-secondary">
                            {formatEventTime(event.occurred_at || event.created_at)}
                          </time>
                        </div>

                        {event.notes && (
                          <p className="mt-2 max-w-2xl text-sm leading-6 text-secondary">
                            {event.notes}
                          </p>
                        )}
                      </motion.li>
                    );
                  })}
                </ol>
              )}
            </motion.section>
          </motion.div>
        )}

        {!trackingNumber && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.5 }}
            className="mx-auto mt-10 max-w-3xl rounded-2xl border border-dashed border-line bg-card/60 px-6 py-10 text-center"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-surface text-brand-navy">
              <Package className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-primary">
              Your shipment updates, all in one place
            </h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-secondary">
              Enter the tracking number provided when your shipment was booked to see its latest status and journey history.
            </p>
          </motion.div>
        )}
      </main>

      <footer className="border-t border-line bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-secondary sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} ROVEXN. All rights reserved.</span>
          <span>Shipment tracking and delivery updates.</span>
        </div>
      </footer>
    </div>
  );
}
