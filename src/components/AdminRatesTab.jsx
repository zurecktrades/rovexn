import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function AdminRatesTab() {
  const [rates, setRates] = useState([]);
  const [form, setForm] = useState({
    origin_zone: 'US-EAST',
    destination_zone: 'US-WEST',
    service_level: 'express',
    base_price: '18',
    price_per_kg: '4.5',
    volumetric_divisor: '5000',
    eta_days: '2',
  });

  const loadRates = async () => {
    const { data } = await supabase.from('rates').select('*').order('origin_zone');
    setRates(data || []);
  };

  useEffect(() => {
    loadRates();
  }, []);

  const addRate = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('rates').insert({
      origin_zone: form.origin_zone.trim().toUpperCase(),
      destination_zone: form.destination_zone.trim().toUpperCase(),
      service_level: form.service_level,
      base_price: Number(form.base_price),
      price_per_kg: Number(form.price_per_kg),
      volumetric_divisor: Number(form.volumetric_divisor),
      eta_days: Number(form.eta_days),
      is_active: true,
    });
    if (!error) loadRates();
  };

  const toggleActive = async (rate) => {
    await supabase.from('rates').update({ is_active: !rate.is_active }).eq('id', rate.id);
    loadRates();
  };

  const removeRate = async (id) => {
    await supabase.from('rates').delete().eq('id', id);
    loadRates();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={addRate} className="p-5 rounded-2xl bg-card border border-line grid sm:grid-cols-4 gap-3">
        <input value={form.origin_zone} onChange={(e) => setForm({ ...form, origin_zone: e.target.value })} placeholder="Origin (US-EAST)" className="px-3 py-2 rounded-lg bg-surface border border-line text-sm" required />
        <input value={form.destination_zone} onChange={(e) => setForm({ ...form, destination_zone: e.target.value })} placeholder="Dest (US-WEST)" className="px-3 py-2 rounded-lg bg-surface border border-line text-sm" required />
        <select value={form.service_level} onChange={(e) => setForm({ ...form, service_level: e.target.value })} className="px-3 py-2 rounded-lg bg-surface border border-line text-sm">
          <option value="standard">Standard</option>
          <option value="express">Express</option>
        </select>
        <input type="number" step="0.01" value={form.base_price} onChange={(e) => setForm({ ...form, base_price: e.target.value })} placeholder="Base $" className="px-3 py-2 rounded-lg bg-surface border border-line text-sm" required />
        <input type="number" step="0.01" value={form.price_per_kg} onChange={(e) => setForm({ ...form, price_per_kg: e.target.value })} placeholder="Per kg $" className="px-3 py-2 rounded-lg bg-surface border border-line text-sm" required />
        <input type="number" value={form.eta_days} onChange={(e) => setForm({ ...form, eta_days: e.target.value })} placeholder="ETA days" className="px-3 py-2 rounded-lg bg-surface border border-line text-sm" required />
        <button type="submit" className="sm:col-span-2 px-4 py-2 rounded-lg bg-brand-navy text-white text-sm font-semibold flex items-center justify-center gap-2">
          <Plus className="w-4 h-4" /> Add Rate Rule
        </button>
      </form>

      <div className="rounded-2xl bg-card border border-line overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-surface border-b border-line text-xs uppercase text-secondary">
            <tr>
              <th className="py-3 px-4">Lane</th>
              <th className="py-3 px-4">Service</th>
              <th className="py-3 px-4">Base</th>
              <th className="py-3 px-4">Per kg</th>
              <th className="py-3 px-4">ETA</th>
              <th className="py-3 px-4">Active</th>
              <th className="py-3 px-4 text-right">Remove</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rates.map((r) => (
              <tr key={r.id}>
                <td className="py-3 px-4 font-mono">{r.origin_zone} → {r.destination_zone}</td>
                <td className="py-3 px-4 capitalize">{r.service_level}</td>
                <td className="py-3 px-4">${Number(r.base_price).toFixed(2)}</td>
                <td className="py-3 px-4">${Number(r.price_per_kg).toFixed(2)}</td>
                <td className="py-3 px-4">{r.eta_days}d</td>
                <td className="py-3 px-4">
                  <button onClick={() => toggleActive(r)} className={`px-2.5 py-1 rounded-full text-xs font-semibold ${r.is_active ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-surface text-secondary'}`}>
                    {r.is_active ? 'Active' : 'Paused'}
                  </button>
                </td>
                <td className="py-3 px-4 text-right">
                  <button onClick={() => removeRate(r.id)} className="p-1.5 text-secondary hover:text-red-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
