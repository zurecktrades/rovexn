import { useEffect, useState } from 'react';
import { X, CheckCircle2, Loader2, Lock } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import AddressAutocomplete from './AddressAutocomplete';
import CryptoPaymentStep from './CryptoPaymentStep';
import { resolveLocation } from '../lib/geocode';
import { generateTrackingNumber } from '../lib/pricing';

const PACKAGING_PRESETS = [
  { id: 'your_packaging', label: 'Your Packaging', dims: '' },
  { id: 'envelope', label: 'Rovexn Envelope', dims: '12 x 9.5 in' },
  { id: 'pak', label: 'Rovexn Pak', dims: '12.75 x 10.25 in' },
  { id: 'box_10kg', label: 'Rovexn 10kg Box', dims: '15.81 x 12.94 x 10.19 in' },
  { id: 'box_25kg', label: 'Rovexn 25kg Box', dims: '21.56 x 15.56 x 13.19 in' },
  { id: 'tube', label: 'Rovexn Tube', dims: '38 x 6 x 6 in' },
];

const STEPS = ['Addresses', 'Package', 'Contents', 'Service', 'Drop-Off', 'Payment'];

const INITIAL_FORM = {
  sender_name: '',
  sender_phone: '',
  sender_address: '',
  sender_coords: null,
  receiver_name: '',
  receiver_phone: '',
  receiver_address: '',
  receiver_coords: null,
  packaging: 'your_packaging',
  packages_count: 1,
  weight_value: '5',
  weight_unit: 'lb',
  dim_l: '',
  dim_w: '',
  dim_h: '',
  dim_unit: 'in',
  content_type: 'items',
  doc_type: 'Business document (e.g. contract)',
  customs_value: '0',
  customs_currency: 'USD',
  invoice_mode: 'create_commercial',
  ship_date: new Date().toISOString().slice(0, 10),
  service_level: 'express',
  drop_off_mode: 'drop_off',
  drop_off_hub: 'Nearest Rovexn Hub (Cutoff 3:00 PM)',
  payment_method: 'usdc_base',
  pending_crypto_meta: null,
  accepted_terms: false,
};

export default function BookShipmentModal({ open, onClose, onCreated }) {
  const user = useAuthStore((s) => s.user);
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [draftTracking, setDraftTracking] = useState(() => generateTrackingNumber('RVXN'));
  const [form, setForm] = useState(INITIAL_FORM);

  useEffect(() => {
    const preset = PACKAGING_PRESETS.find((p) => p.id === form.packaging);
    if (!preset || preset.id === 'your_packaging') return;
    const parts = preset.dims.replace(' in', '').split(' x ');
    if (parts.length === 3) {
      setForm((prev) => ({
        ...prev,
        dim_l: parts[0],
        dim_w: parts[1],
        dim_h: parts[2],
        dim_unit: 'in',
      }));
    }
  }, [form.packaging]);

  useEffect(() => {
    if (!open) {
      setStep(0);
      setError('');
      setSubmitting(false);
    }
  }, [open]);

  if (!open) return null;

  const isStepComplete = (idx) => {
    if (idx === 0) {
      return Boolean(
        form.sender_name.trim() &&
          form.sender_phone.trim() &&
          form.sender_address.trim() &&
          form.receiver_name.trim() &&
          form.receiver_phone.trim() &&
          form.receiver_address.trim()
      );
    }
    if (idx === 1) {
      return Number(form.packages_count) >= 1 && Number(form.weight_value) > 0;
    }
    if (idx === 2) {
      if (form.content_type === 'documents') return Boolean(form.doc_type.trim());
      return form.customs_value !== '' && Number(form.customs_value) >= 0;
    }
    if (idx === 3) {
      return Boolean(form.ship_date && form.service_level);
    }
    if (idx === 4) {
      return Boolean(form.drop_off_mode);
    }
    return false;
  };

  const getStepError = (idx) => {
    if (idx === 0) return 'Complete all sender and recipient fields (name, phone, address).';
    if (idx === 1) return 'Enter at least 1 package and a weight greater than 0.';
    if (idx === 2) return 'Complete the contents details before continuing.';
    if (idx === 3) return 'Select a ship date and service level.';
    if (idx === 4) return 'Select a drop-off or pickup option.';
    return '';
  };

  const canReachStep = (targetIdx) => {
    for (let i = 0; i < targetIdx; i += 1) {
      if (!isStepComplete(i)) return false;
    }
    return true;
  };

  const weightKg =
    form.weight_unit === 'lb'
      ? Number(form.weight_value || 0) * 0.453592
      : Number(form.weight_value || 0);

  const estimatedTotal = Number(
    (
      (form.service_level === 'express' ? 42 : 24) +
      Math.max(weightKg, 0.5) * (form.service_level === 'express' ? 6.5 : 3.2) +
      (form.content_type === 'items' ? Number(form.customs_value || 0) * 0.015 : 0)
    ).toFixed(2)
  );

  const handleNext = () => {
    if (!isStepComplete(step)) {
      setError(getStepError(step));
      return;
    }
    setError('');
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const finalizeBooking = async (cryptoMetaOverride = null) => {
    const cryptoMeta = cryptoMetaOverride || form.pending_crypto_meta;

    for (let i = 0; i < 5; i += 1) {
      if (!isStepComplete(i)) {
        setError(getStepError(i));
        setStep(i);
        return;
      }
    }
    if (!cryptoMeta?.address) {
      setError('Please confirm your crypto network to unlock the deposit address first.');
      return;
    }
    if (cryptoMeta.expiresAt && new Date(cryptoMeta.expiresAt).getTime() <= Date.now()) {
      setError('Your 30-minute crypto payment window has expired. Please refresh the timer.');
      return;
    }
    if (!form.accepted_terms) {
      setError('Please accept the Rovexn Terms of Use to finalize.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const originGeo = form.sender_coords || (await resolveLocation(form.sender_address));
      const destGeo = form.receiver_coords || (await resolveLocation(form.receiver_address));
      const trackingNumber = draftTracking || generateTrackingNumber('RVXN');

      const dimsString =
        form.dim_l && form.dim_w && form.dim_h
          ? `${form.dim_l}x${form.dim_w}x${form.dim_h} ${form.dim_unit}`
          : null;

      const { data: shipment, error: insError } = await supabase
        .from('shipments')
        .insert({
          tracking_number: trackingNumber,
          customer_id: user?.id ?? null,
          sender_name: form.sender_name.trim(),
          sender_phone: form.sender_phone.trim(),
          sender_address: form.sender_address.trim(),
          origin_zone: originGeo?.label || form.sender_address.trim(),
          origin_lat: originGeo?.lat ?? null,
          origin_lng: originGeo?.lng ?? null,
          receiver_name: form.receiver_name.trim(),
          receiver_phone: form.receiver_phone.trim(),
          receiver_address: form.receiver_address.trim(),
          destination_zone: destGeo?.label || form.receiver_address.trim(),
          destination_lat: destGeo?.lat ?? null,
          destination_lng: destGeo?.lng ?? null,
          service_level: form.service_level,
          weight_kg: Number(weightKg.toFixed(2)),
          dimensions_cm: dimsString,
          price_amount: estimatedTotal,
          payment_status: 'unpaid',
          current_status: 'CREATED',
        })
        .select()
        .single();

      if (insError) throw insError;

      const invoiceRef = `MANUAL-${shipment.id}-${Date.now()}`;
      const { error: payErr } = await supabase.from('shipment_payments').insert({
        shipment_id: shipment.id,
        provider: 'manual_default',
        provider_invoice_id: invoiceRef,
        tx_hash: cryptoMeta.txHash || null,
        chain: cryptoMeta.network || null,
        currency: (cryptoMeta.label || form.payment_method).toUpperCase(),
        expected_amount: estimatedTotal,
        status: 'confirming',
        expires_at: cryptoMeta.expiresAt || null,
      });
      if (payErr) throw payErr;

      await supabase.from('tracking_events').insert({
        shipment_id: shipment.id,
        status: 'CREATED',
        location_label: originGeo?.label || form.sender_address.trim(),
        lat: originGeo?.lat ?? null,
        lng: originGeo?.lng ?? null,
        notes: `Booked via Rovexn (${form.packaging}, ${form.content_type}, ${form.drop_off_mode}; ${cryptoMeta.label} ${cryptoMeta.network} pending verification).`,
        created_by: user?.id ?? null,
      });

      await onCreated?.(shipment);
      setForm(INITIAL_FORM);
      setDraftTracking(generateTrackingNumber('RVXN'));
      onClose();
    } catch (err) {
      setError(err.message || 'Could not finalize shipment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    await finalizeBooking();
  };

  const currentComplete = isStepComplete(step);
  const paymentReady =
    Boolean(form.pending_crypto_meta?.address) &&
    form.accepted_terms &&
    (!form.pending_crypto_meta?.expiresAt ||
      new Date(form.pending_crypto_meta.expiresAt).getTime() > Date.now());

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          className="w-full max-w-5xl rounded-2xl bg-card border border-line shadow-2xl overflow-hidden my-6"
        >
          {/* Header + Strictly Gated Stepper */}
          <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">Rovexn Ship</p>
              <div className="flex flex-wrap gap-2 mt-1.5">
                {STEPS.map((label, idx) => {
                  const unlocked = canReachStep(idx);
                  return (
                    <button
                      key={label}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        setError('');
                        setStep(idx);
                      }}
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold transition flex items-center gap-1 ${
                        step === idx
                          ? 'bg-brand-orange text-white'
                          : isStepComplete(idx)
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : unlocked
                          ? 'bg-surface text-primary'
                          : 'bg-surface/60 text-secondary/50 cursor-not-allowed'
                      }`}
                    >
                      {!unlocked && <Lock className="w-3 h-3" />}
                      {idx + 1}. {label}
                    </button>
                  );
                })}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg border border-line text-secondary hover:text-primary"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid lg:grid-cols-3">
            {/* Left Form */}
            <form onSubmit={handleFormSubmit} className="lg:col-span-2 p-6 space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-sm">
                  {error}
                </div>
              )}

              {step === 0 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-primary">Ship from &amp; Deliver to</h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      required
                      placeholder="Sender full name"
                      value={form.sender_name}
                      onChange={(e) => setForm({ ...form, sender_name: e.target.value })}
                      className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
                    />
                    <input
                      required
                      placeholder="Sender phone"
                      value={form.sender_phone}
                      onChange={(e) => setForm({ ...form, sender_phone: e.target.value })}
                      className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
                    />
                    <div className="sm:col-span-2">
                      <AddressAutocomplete
                        required
                        value={form.sender_address}
                        onChange={(v) => setForm({ ...form, sender_address: v, sender_coords: null })}
                        onSelect={(item) =>
                          setForm((p) => ({
                            ...p,
                            sender_address: item.label,
                            sender_coords: { lat: item.lat, lng: item.lng },
                          }))
                        }
                        placeholder="Origin street address, city, state/country"
                      />
                    </div>
                    <input
                      required
                      placeholder="Recipient full name"
                      value={form.receiver_name}
                      onChange={(e) => setForm({ ...form, receiver_name: e.target.value })}
                      className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
                    />
                    <input
                      required
                      placeholder="Recipient phone"
                      value={form.receiver_phone}
                      onChange={(e) => setForm({ ...form, receiver_phone: e.target.value })}
                      className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
                    />
                    <div className="sm:col-span-2">
                      <AddressAutocomplete
                        required
                        value={form.receiver_address}
                        onChange={(v) => setForm({ ...form, receiver_address: v, receiver_coords: null })}
                        onSelect={(item) =>
                          setForm((p) => ({
                            ...p,
                            receiver_address: item.label,
                            receiver_coords: { lat: item.lat, lng: item.lng },
                          }))
                        }
                        placeholder="Destination address, city, country"
                      />
                    </div>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-primary">Package details</h3>
                  <select
                    value={form.packaging}
                    onChange={(e) => setForm({ ...form, packaging: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
                  >
                    {PACKAGING_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label} {p.dims ? `(${p.dims})` : ''}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                    <input
                      type="number"
                      min={1}
                      value={form.packages_count}
                      onChange={(e) => setForm({ ...form, packages_count: e.target.value })}
                      className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
                      placeholder="Pkgs"
                    />
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={form.weight_value}
                      onChange={(e) => setForm({ ...form, weight_value: e.target.value })}
                      className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
                      placeholder="Weight"
                    />
                    <select
                      value={form.weight_unit}
                      onChange={(e) => setForm({ ...form, weight_unit: e.target.value })}
                      className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
                    >
                      <option value="lb">lb</option>
                      <option value="kg">kg</option>
                    </select>
                    <input
                      value={form.dim_l}
                      onChange={(e) => setForm({ ...form, dim_l: e.target.value })}
                      className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
                      placeholder="L"
                    />
                    <input
                      value={form.dim_w}
                      onChange={(e) => setForm({ ...form, dim_w: e.target.value })}
                      className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
                      placeholder="W"
                    />
                    <input
                      value={form.dim_h}
                      onChange={(e) => setForm({ ...form, dim_h: e.target.value })}
                      className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
                      placeholder="H"
                    />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-primary">Package contents &amp; customs</h3>
                  <div className="flex gap-4 text-sm text-primary">
                    {['items', 'documents'].map((type) => (
                      <label key={type} className="flex items-center gap-2 cursor-pointer capitalize">
                        <input
                          type="radio"
                          checked={form.content_type === type}
                          onChange={() => setForm({ ...form, content_type: type })}
                        />
                        {type}
                      </label>
                    ))}
                  </div>
                  {form.content_type === 'documents' ? (
                    <select
                      value={form.doc_type}
                      onChange={(e) => setForm({ ...form, doc_type: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
                    >
                      <option>Personal document (e.g. letter)</option>
                      <option>Interoffice document (e.g. memo)</option>
                      <option>Business document (e.g. contract)</option>
                      <option>Other</option>
                    </select>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-3">
                      <input
                        type="number"
                        min="0"
                        value={form.customs_value}
                        onChange={(e) => setForm({ ...form, customs_value: e.target.value })}
                        placeholder="Customs value (USD)"
                        className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
                      />
                      <select
                        value={form.invoice_mode}
                        onChange={(e) => setForm({ ...form, invoice_mode: e.target.value })}
                        className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
                      >
                        <option value="create_commercial">Create commercial invoice</option>
                        <option value="attach_own">Attach my own invoice</option>
                        <option value="create_proforma">Create pro-forma invoice</option>
                      </select>
                    </div>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-primary">Service &amp; ship date</h3>
                  <input
                    type="date"
                    value={form.ship_date}
                    onChange={(e) => setForm({ ...form, ship_date: e.target.value })}
                    className="px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
                  />
                  <div className="grid sm:grid-cols-2 gap-3">
                    {[
                      { id: 'express', name: 'International Priority', desc: 'Fastest transit' },
                      { id: 'standard', name: 'International Economy', desc: 'Cost-effective' },
                    ].map((srv) => (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => setForm({ ...form, service_level: srv.id })}
                        className={`p-4 rounded-xl border text-left ${
                          form.service_level === srv.id
                            ? 'border-brand-orange bg-brand-orange/5'
                            : 'border-line bg-surface'
                        }`}
                      >
                        <p className="font-semibold text-sm text-primary">{srv.name}</p>
                        <p className="text-xs text-secondary mt-0.5">{srv.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-primary">Delivery &amp; drop-off options</h3>
                  <select
                    value={form.drop_off_mode}
                    onChange={(e) => setForm({ ...form, drop_off_mode: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
                  >
                    <option value="drop_off">I&apos;ll drop off my shipment at a Rovexn location</option>
                    <option value="pickup">Schedule a courier pickup</option>
                  </select>
                  <div className="p-4 rounded-xl bg-surface border border-line text-xs space-y-1 text-secondary">
                    <p className="font-semibold text-sm text-primary">{form.drop_off_hub}</p>
                    <p>Max weight per parcel: 55 lb (25 kg) • Check hub size limits before drop-off.</p>
                  </div>
                </div>
              )}

              {step === 5 && (
                <CryptoPaymentStep
                  amountUsd={estimatedTotal}
                  trackingNumber={draftTracking}
                  selectedMethod={form.payment_method}
                  onSelectMethod={(methodKey) =>
                    setForm((p) => ({ ...p, payment_method: methodKey, pending_crypto_meta: null }))
                  }
                  acceptedTerms={form.accepted_terms}
                  onToggleTerms={(checked) => setForm((p) => ({ ...p, accepted_terms: checked }))}
                  submitting={submitting}
                  error={error}
                  onSubmittedPending={async (meta) => {
                    setForm((p) => ({ ...p, pending_crypto_meta: meta }));
                    await finalizeBooking(meta);
                  }}
                />
              )}

              {/* Footer Nav */}
              <div className="pt-4 border-t border-line flex items-center justify-between">
                <button
                  type="button"
                  disabled={step === 0 || submitting}
                  onClick={() => {
                    setError('');
                    setStep((s) => Math.max(0, s - 1));
                  }}
                  className="px-4 py-2 rounded-lg border border-line text-sm text-secondary disabled:opacity-40"
                >
                  Previous
                </button>
                {step < STEPS.length - 1 ? (
                  <button
                    type="button"
                    disabled={!currentComplete}
                    onClick={handleNext}
                    className="px-5 py-2 rounded-lg bg-brand-navy text-white text-sm font-semibold disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting || !paymentReady}
                    className="px-6 py-2.5 rounded-lg bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Finalize Booking
                  </button>
                )}
              </div>
            </form>

            {/* Right Sticky Summary */}
            <aside className="p-6 bg-surface border-t lg:border-t-0 lg:border-l border-line space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-primary">Your shipment</h4>
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="text-xs font-semibold text-brand-orange underline"
                >
                  EDIT
                </button>
              </div>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-secondary">Origin</dt>
                  <dd className="text-right font-medium text-primary truncate">{form.sender_address || '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-secondary">Destination</dt>
                  <dd className="text-right font-medium text-primary truncate">{form.receiver_address || '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-secondary">Packaging</dt>
                  <dd className="text-right font-medium text-primary">{form.packaging.replaceAll('_', ' ')}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-secondary">Service</dt>
                  <dd className="text-right font-medium text-primary capitalize">{form.service_level}</dd>
                </div>
              </dl>

              <div className="pt-4 border-t border-line">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold text-secondary">Estimated total cost</span>
                  <span className="text-xl font-bold text-primary">${estimatedTotal.toFixed(2)}</span>
                </div>
                <p className="mt-1.5 text-[11px] text-secondary">
                  Final rate is determined by actual weight and dimensions measured at Rovexn intake.
                </p>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" /> Step {step + 1} of {STEPS.length}
              </div>
            </aside>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
