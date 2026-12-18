import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, Truck, ShieldCheck, Clock, ArrowRight } from 'lucide-react';
import Navbar from '../components/Navbar';

export default function HomePage() {
  const [trackingInput, setTrackingInput] = useState('');
  const navigate = useNavigate();

  const handleTrack = (e) => {
    e.preventDefault();
    const cleaned = trackingInput.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/track/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="min-h-screen bg-page text-primary flex flex-col">
      <Navbar />

      {/* Hero Section */}
      <section className="bg-brand-navy text-white py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-xs font-semibold uppercase tracking-wider mb-4">
            Fast • Reliable • Tracked End-to-End
          </span>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Ship smarter with <span className="text-brand-orange">Rovexn</span>
          </h1>
          <p className="mt-4 text-slate-300 text-base sm:text-lg max-w-2xl mx-auto">
            Book shipments, print waybills, and follow every parcel scan in real time from intake to delivery.
          </p>

          {/* Instant Tracking Bar */}
          <form
            onSubmit={handleTrack}
            className="mt-8 max-w-xl mx-auto flex flex-col sm:flex-row gap-2 bg-white p-2 rounded-xl shadow-lg"
          >
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={trackingInput}
                onChange={(e) => setTrackingInput(e.target.value)}
                placeholder="Enter tracking number (e.g. RVXN-849201Z)"
                className="w-full pl-10 pr-3 py-3 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 rounded-lg bg-brand-orange hover:bg-brand-orange-hover text-white font-semibold transition flex items-center justify-center gap-2"
            >
              Track Parcel
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </section>

      {/* Value Pillars */}
      <section className="max-w-6xl mx-auto px-4 py-16 grid gap-6 md:grid-cols-3">
        {[
          {
            icon: Truck,
            title: 'Express & Standard',
            desc: 'Clear route-based pricing with upfront estimates for domestic and cross-border lanes.',
          },
          {
            icon: Clock,
            title: 'Live Scan Timeline',
            desc: 'Real-time milestone updates from label creation to final hub and doorstep delivery.',
          },
          {
            icon: ShieldCheck,
            title: 'Crypto-Ready Checkout',
            desc: 'Lock in payment windows, generate printable waybills, and monitor settlement status.',
          },
        ].map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="p-6 rounded-2xl bg-card border border-line shadow-sm"
          >
            <div className="w-11 h-11 rounded-xl bg-surface flex items-center justify-center text-brand-orange mb-4">
              <Icon className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-primary">{title}</h3>
            <p className="mt-2 text-sm text-secondary leading-relaxed">{desc}</p>
          </div>
        ))}
      </section>

      {/* Bottom CTA */}
      <section className="max-w-6xl mx-auto px-4 pb-20 w-full">
        <div className="p-8 rounded-2xl bg-card border border-line flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-bold text-primary">Ready to send a package?</h2>
            <p className="mt-1 text-sm text-secondary">
              Create a free Rovexn account to book shipments and manage all your deliveries.
            </p>
          </div>
          <Link
            to="/auth"
            className="px-6 py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white font-semibold transition whitespace-nowrap"
          >
            Get Started
          </Link>
        </div>
      </section>
    </div>
  );
}
