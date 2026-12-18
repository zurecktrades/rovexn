import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Search, MapPin, Package, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import Navbar from '../components/Navbar';
import ShipmentMap from '../components/ShipmentMap';

const STATUS_STEPS = ['CREATED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED'];

const formatStatus = (s) => s.replaceAll('_', ' ');

export default function TrackPage() {
  const { trackingNumber } = useParams();
  const navigate = useNavigate();

  const [query, setQuery] = useState(trackingNumber || '');
  const [shipment, setShipment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!trackingNumber) return;
    setQuery(trackingNumber);

    const fetchTracking = async () => {
      setLoading(true);
      setNotFound(false);
      setShipment(null);

      const { data, error } = await supabase.rpc('track_shipment', {
        p_tracking_number: trackingNumber,
      });

      if (error || !data) {
        setNotFound(true);
      } else {
        setShipment(data);
      }
      setLoading(false);
    };

    fetchTracking();
  }, [trackingNumber]);

  const handleSearch = (e) => {
    e.preventDefault();
    const cleaned = query.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/track/${encodeURIComponent(cleaned)}`);
  };

  const currentStepIndex = shipment ? STATUS_STEPS.indexOf(shipment.current_status) : -1;

  return (
    <div className="min-h-screen bg-page text-primary flex flex-col">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 py-10 w-full flex-1">
        <h1 className="text-3xl font-bold text-primary">Track your shipment</h1>
        <p className="mt-1 text-sm text-secondary">
          Enter your Rovexnn tracking number to view live scan history and delivery status.
        </p>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="mt-6 flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="RVX-849201"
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
              Double-check <span className="font-mono font-medium text-primary">{trackingNumber}</span> and try again.
            </p>
          </div>
        )}

        {/* Shipment Details */}
        {shipment && !loading && (
          <div className="mt-8 space-y-6">
            {/* Summary Card */}
            <div className="p-6 rounded-2xl bg-card border border-line">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                    Tracking Number
                  </span>
                  <h2 className="text-2xl font-bold font-mono text-primary">
                    {shipment.tracking_number}
                  </h2>
                  <p className="mt-1 text-sm text-secondary">
                    {shipment.origin_zone} → {shipment.destination_zone} •{' '}
                    <span className="capitalize">{shipment.service_level}</span>
                  </p>
                </div>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    shipment.current_status === 'DELIVERED'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      : shipment.current_status === 'EXCEPTION'
                      ? 'bg-red-500/15 text-red-700 dark:text-red-400'
                      : 'bg-brand-orange/15 text-brand-orange'
                  }`}
                >
                  {formatStatus(shipment.current_status)}
                </span>
              </div>

              {/* Progress Stepper */}
              <div className="mt-8 grid grid-cols-5 gap-2">
                {STATUS_STEPS.map((step, idx) => {
                  const completed = currentStepIndex >= idx && shipment.current_status !== 'EXCEPTION';
                  return (
                    <div key={step} className="flex flex-col items-center text-center">
                      <div
                        className={`w-full h-2 rounded-full transition ${
                          completed ? 'bg-brand-orange' : 'bg-surface'
                        }`}
                      />
                      <span
                        className={`mt-2 text-[11px] font-medium leading-tight ${
                          completed ? 'text-primary' : 'text-secondary'
                        }`}
                      >
                        {formatStatus(step)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Hub-to-Hub Route Map */}
            <ShipmentMap shipment={shipment} />

            {/* Event Timeline */}
            <div className="p-6 rounded-2xl bg-card border border-line">
              <h3 className="text-lg font-semibold text-primary mb-4">Tracking History</h3>

              {shipment.events.length === 0 ? (
                <div className="flex items-center gap-3 text-sm text-secondary">
                  <Package className="w-4 h-4 text-brand-orange" />
                  Label created — awaiting first scan.
                </div>
              ) : (
                <ol className="relative border-l border-line ml-2 space-y-6">
                  {shipment.events.map((ev, i) => (
                    <li key={i} className="ml-6">
                      <span
                        className={`absolute -left-2.5 flex items-center justify-center w-5 h-5 rounded-full ${
                          i === 0 ? 'bg-brand-orange text-white' : 'bg-surface text-secondary border border-line'
                        }`}
                      >
                        {ev.status === 'DELIVERED' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <MapPin className="w-3 h-3" />
                        )}
                      </span>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="font-semibold text-sm text-primary">
                          {formatStatus(ev.status)} — {ev.location_label}
                        </p>
                        <time className="text-xs text-secondary">
                          {new Date(ev.occurred_at).toLocaleString()}
                        </time>
                      </div>
                      {ev.notes && <p className="mt-1 text-sm text-secondary">{ev.notes}</p>}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
