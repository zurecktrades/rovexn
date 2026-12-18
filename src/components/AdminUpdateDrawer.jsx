import { useEffect, useState } from 'react';
import { X, Camera, CheckCircle2, Loader2, Printer } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { compressImageFile } from '../lib/imageCompression';

const STATUSES = [
  'CREATED',
  'PICKED_UP',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'EXCEPTION',
];

export default function AdminUpdateDrawer({ shipment, onClose, onUpdated, onPrintWaybill }) {
  const user = useAuthStore((s) => s.user);

  const [status, setStatus] = useState('IN_TRANSIT');
  const [locationLabel, setLocationLabel] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('unpaid');
  const [recipientName, setRecipientName] = useState('');
  const [podFile, setPodFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!shipment) return;
    setStatus(shipment.current_status);
    setLocationLabel(shipment.destination_zone || '');
    setNotes('');
    setPaymentStatus(shipment.payment_status || 'unpaid');
    setRecipientName(shipment.receiver_name || '');
    setPodFile(null);
    setError('');
  }, [shipment]);

  if (!shipment) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      // 1. Update payment status if changed
      if (paymentStatus !== shipment.payment_status) {
        const { error: payError } = await supabase
          .from('shipments')
          .update({ payment_status: paymentStatus })
          .eq('id', shipment.id);
        if (payError) throw payError;
      }

      // 2. Append tracking event + update current_status atomically
      const { error: statusError } = await supabase.rpc('admin_update_shipment_status', {
        p_shipment_id: shipment.id,
        p_status: status,
        p_location_label: locationLabel.trim() || shipment.destination_zone,
        p_notes: notes.trim() || null,
      });
      if (statusError) throw statusError;

      // 3. Save Proof of Delivery when DELIVERED
      if (status === 'DELIVERED') {
        let photoPath = null;

        if (podFile) {
          const compressed = await compressImageFile(podFile);
          const filePath = `${shipment.id}/${Date.now()}-${compressed.name}`;
          const { error: uploadError } = await supabase.storage
            .from('pod-photos')
            .upload(filePath, compressed, { upsert: true });
          if (uploadError) throw uploadError;
          photoPath = filePath;
        }

        const { error: podError } = await supabase.from('proof_of_delivery').upsert(
          {
            shipment_id: shipment.id,
            recipient_name: recipientName.trim() || shipment.receiver_name,
            photo_url: photoPath,
            delivered_at: new Date().toISOString(),
          },
          { onConflict: 'shipment_id' }
        );
        if (podError) throw podError;
      }

      await onUpdated?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update shipment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex justify-end">
      <div className="w-full max-w-md bg-card border-l border-line h-full overflow-y-auto p-6 flex flex-col">
        <div className="flex items-start justify-between pb-4 border-b border-line">
          <div>
            <p className="text-xs font-semibold uppercase text-brand-orange">Admin Scan & Dispatch</p>
            <h2 className="text-xl font-bold font-mono text-primary">{shipment.tracking_number}</h2>
            <p className="text-xs text-secondary mt-0.5">
              {shipment.origin_zone} → {shipment.destination_zone}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onPrintWaybill?.(shipment)}
              className="p-2 rounded-lg border border-line text-secondary hover:text-primary"
              title="Print waybill"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg border border-line text-secondary hover:text-primary"
              aria-label="Close drawer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="mt-5 space-y-4 flex-1 flex flex-col">
          <div>
            <label className="block text-xs font-semibold text-secondary mb-1">Shipment Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-secondary mb-1">Hub / Scan Location</label>
            <input
              required
              value={locationLabel}
              onChange={(e) => setLocationLabel(e.target.value)}
              placeholder="e.g. Newark Hub, Route 4 Van"
              className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-secondary mb-1">Payment Status</label>
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
            >
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-secondary mb-1">Scan Notes / Exception Reason</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional delivery note, gate code, or exception reason..."
              className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
            />
          </div>

          {status === 'DELIVERED' && (
            <div className="p-4 rounded-xl bg-surface border border-line space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase text-primary">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Proof of Delivery
              </div>
              <input
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Received by (full name)"
                className="w-full px-3 py-2 rounded-lg bg-card border border-line text-sm text-primary"
              />
              <label className="flex items-center justify-center gap-2 p-3 rounded-lg border border-dashed border-line text-xs font-medium text-secondary cursor-pointer hover:text-primary">
                <Camera className="w-4 h-4 text-brand-orange" />
                {podFile ? podFile.name : 'Capture / Upload Delivery Photo'}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => setPodFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          )}

          <div className="mt-auto pt-4 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-line text-sm font-medium text-secondary hover:text-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !user}
              className="flex-1 py-2.5 rounded-lg bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Update
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
