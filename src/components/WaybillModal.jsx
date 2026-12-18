import { Printer, X, Package } from 'lucide-react';

export default function WaybillModal({ shipment, onClose }) {
  if (!shipment) return null;

  const paymentStatus = (shipment.payment_status || 'unpaid').toUpperCase();

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-2xl bg-card border border-line overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between print:hidden">
          <h2 className="font-bold text-primary">Printable Waybill</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-lg bg-brand-navy text-white text-sm font-medium flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg border border-line text-secondary hover:text-primary"
              aria-label="Close waybill"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5 bg-white text-slate-900">
          <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-[#071B49] text-white">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xl font-extrabold tracking-tight text-[#071B49]">Rovexn</p>
                <p className="text-xs text-slate-500 uppercase">{shipment.service_level} Service</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[11px] uppercase text-slate-500 font-semibold">Tracking #</p>
              <p className="font-mono text-lg font-bold text-[#FF6900]">{shipment.tracking_number}</p>
              <p className="text-[10px] font-semibold uppercase text-slate-500 mt-0.5">
                Payment: {paymentStatus}
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div className="p-3.5 rounded-xl border border-slate-200">
              <p className="text-[11px] font-bold uppercase text-slate-500 mb-1">From (Sender)</p>
              <p className="font-semibold">{shipment.sender_name}</p>
              <p className="text-slate-600">{shipment.sender_phone}</p>
              <p className="text-slate-600 mt-1">{shipment.sender_address}</p>
              <p className="text-xs font-mono text-slate-500 mt-1">Zone: {shipment.origin_zone}</p>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200">
              <p className="text-[11px] font-bold uppercase text-slate-500 mb-1">To (Recipient)</p>
              <p className="font-semibold">{shipment.receiver_name}</p>
              <p className="text-slate-600">{shipment.receiver_phone}</p>
              <p className="text-slate-600 mt-1">{shipment.receiver_address}</p>
              <p className="text-xs font-mono text-slate-500 mt-1">Zone: {shipment.destination_zone}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center border-t border-slate-200 pt-4 text-xs">
            <div className="p-2.5 rounded-lg bg-slate-50">
              <p className="text-slate-500">Weight</p>
              <p className="font-bold text-slate-900 mt-0.5">{shipment.weight_kg} kg</p>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50">
              <p className="text-slate-500">Dimensions</p>
              <p className="font-bold text-slate-900 mt-0.5">{shipment.dimensions_cm || 'N/A'}</p>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50">
              <p className="text-slate-500">Total Fare</p>
              <p className="font-bold text-slate-900 mt-0.5">${Number(shipment.price_amount).toFixed(2)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
