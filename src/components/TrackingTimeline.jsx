import { CheckCircle2, MapPin, Package } from 'lucide-react';

function formatEventTime(iso) {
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
}

export default function TrackingTimeline({ shipment, events = [] }) {
  const isDelivered = shipment?.current_status === 'DELIVERED';

  return (
    <div className="space-y-4">
      {/* Delivery Summary Header */}
      <div className="p-5 sm:p-6 rounded-2xl bg-card border border-line space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-secondary">
              {isDelivered ? 'Delivered' : 'Current Status'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-navy dark:text-white mt-0.5">
              {isDelivered
                ? formatEventTime(shipment.delivered_at || events[0]?.created_at)
                : shipment?.current_status?.replaceAll('_', ' ') || 'CREATED'}
            </h2>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
              isDelivered
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                : 'bg-brand-orange/15 text-brand-orange'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {shipment?.current_status?.replaceAll('_', ' ') || 'CREATED'}
          </span>
        </div>
      </div>

      {/* Vertical Scan Rail */}
      <div className="p-5 sm:p-6 rounded-2xl bg-card border border-line">
        <h3 className="text-base font-bold text-primary mb-5">Tracking History</h3>

        {events.length === 0 ? (
          <div className="flex items-center gap-2.5 text-sm text-secondary">
            <Package className="w-4 h-4 text-brand-orange shrink-0" />
            <span>Label created — awaiting first scan.</span>
          </div>
        ) : (
          <ol className="relative ml-2.5 border-l-2 border-emerald-500/70 space-y-6">
            {events.map((ev, idx) => {
              const isLatest = idx === 0;
              return (
                <li key={ev.id || `${ev.status}-${idx}`} className="pl-6 relative">
                  <span
                    className={`absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 border-card flex items-center justify-center ${
                      isLatest ? 'bg-brand-orange' : 'bg-emerald-500'
                    }`}
                  />
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">
                    {ev.status.replaceAll('_', ' ')}
                  </p>
                  {ev.location_label && (
                    <p className="text-sm text-secondary flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-secondary" />
                      {ev.location_label}
                    </p>
                  )}
                  <p className="text-xs text-secondary mt-0.5">{formatEventTime(ev.created_at)}</p>
                  {ev.notes && <p className="text-xs text-secondary/90 mt-1">{ev.notes}</p>}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
