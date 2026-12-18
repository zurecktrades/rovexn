import { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { generateTrackingNumber } from '../lib/pricing';

export default function AdminCreateShipmentModal({ open, onClose, onCreated }) {
  const user = useAuthStore((s) => s.user);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    sender_name: '',
    sender_phone: '',
    sender_address: '',
    receiver_name: '',
    receiver_phone: '',
    receiver_address: '',
    origin_zone: 'US-EAST',
    destination_zone: 'US-WEST',
    service_level: 'express',
    weight_kg: '3',
    dimensions_cm: '35x25x20',
    price_amount: '45',
    payment_status: 'paid',
  });

  if (!open) return null;

  const update = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const trackingNumber = generateTrackingNumber('RVX');
      const { data: shipment, error: insError } = await supabase
        .from('shipments')
        .insert({
          tracking_number: trackingNumber,
          customer_id: null,
          sender_name: form.sender_name.trim(),
          sender_phone: form.sender_phone.trim(),
          sender_address: form.sender_address.trim(),
          receiver_name: form.receiver_name.trim(),
          receiver_phone: form.receiver_phone.trim(),
          receiver_address: form.receiver_address.trim(),
          origin_zone: form.origin_zone,
          destination_zone: form.destination_zone,
          service_level: form.service_level,
          weight_kg: Number(form.weight_kg),
          dimensions_cm: form.dimensions_cm.trim() || null,
          price_amount: Number(form.price_amount),
          payment_status: form.payment_status,
          current_status: 'CREATED',
        })
        .select()
        .single();

      if (insError) throw insError;

      const { error: evError } = await supabase.from('tracking_events').insert({
        shipment_id: shipment.id,
        status: 'CREATED',
        location_label: form.origin_zone,
        notes: 'Walk-in shipment created at Rovexn desk.',
        created_by: user?.id ?? null,
      });
      if (evError) throw evError;

      onCreated?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not create shipment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-card border border-line p-6 shadow-xl my-8">
        <div className="flex items-center justify-between pb-4 border-b border-line">
          <h2 className="text-xl font-bold text-primary">New Walk-In Shipment</h2>
          <button onClick={onClose} className="p-2 rounded-lg border border-line text-secondary hover:text-primary">
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <input required placeholder="Sender name" value={form.sender_name} onChange={update('sender_name')} className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary" />
            <input required placeholder="Sender phone" value={form.sender_phone} onChange={update('sender_phone')} className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary" />
            <input required placeholder="Sender address" value={form.sender_address} onChange={update('sender_address')} className="sm:col-span-2 px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary" />
            <input required placeholder="Receiver name" value={form.receiver_name} onChange={update('receiver_name')} className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary" />
            <input required placeholder="Receiver phone" value={form.receiver_phone} onChange={update('receiver_phone')} className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary" />
            <input required placeholder="Receiver address" value={form.receiver_address} onChange={update('receiver_address')} className="sm:col-span-2 px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <input value={form.origin_zone} onChange={update('origin_zone')} placeholder="Origin" className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary" />
            <input value={form.destination_zone} onChange={update('destination_zone')} placeholder="Destination" className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary" />
            <input type="number" step="0.1" value={form.weight_kg} onChange={update('weight_kg')} placeholder="kg" className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary" />
            <input type="number" step="0.01" value={form.price_amount} onChange={update('price_amount')} placeholder="Fare $" className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary" />
            <select value={form.payment_status} onChange={update('payment_status')} className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary">
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-line text-sm text-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="px-5 py-2 rounded-lg bg-brand-orange text-white text-sm font-semibold flex items-center gap-2">
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Create Shipment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
