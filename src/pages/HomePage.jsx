import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Globe2,
  MapPin,
  Package,
  PackageCheck,
  Plane,
  Search,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import Navbar from '../components/Navbar';

const reveal = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
  },
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } },
};

const services = [
  {
    icon: Package,
    title: 'Documents & parcels',
    description:
      'Send important documents and everyday packages with convenient pickup and dependable delivery.',
    link: 'Explore parcel shipping',
    href: '/auth',
  },
  {
    icon: Truck,
    title: 'Freight shipping',
    description:
      'Move larger, heavier shipments with flexible transport options for your business or personal needs.',
    link: 'Explore freight options',
    href: '/auth',
  },
  {
    icon: Globe2,
    title: 'International shipping',
    description:
      'Send shipments across borders with support for the journey, documentation and customs process.',
    link: 'Explore international',
    href: '/auth',
  },
];

const steps = [
  {
    number: '01',
    icon: Box,
    title: 'Create your shipment',
    description:
      'Enter your pickup and delivery details, add package information and choose a shipping option.',
  },
  {
    number: '02',
    icon: Truck,
    title: 'We collect and move it',
    description:
      'Arrange a pickup and let our operations team coordinate the shipment through its journey.',
  },
  {
    number: '03',
    icon: PackageCheck,
    title: 'Follow it to delivery',
    description:
      'Use your tracking number to follow shipment updates through to its delivery destination.',
  },
];

const benefits = [
  {
    icon: MapPin,
    title: 'Convenient pickup',
    description: 'Arrange collection from your home, office or business location.',
  },
  {
    icon: Clock3,
    title: 'Shipment visibility',
    description: 'Follow important shipment milestones with a clear tracking timeline.',
  },
  {
    icon: ShieldCheck,
    title: 'Care at every step',
    description: 'A coordinated process helps keep shipments accounted for along the way.',
  },
];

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
    <div className="min-h-screen overflow-hidden bg-page text-primary">
      <Navbar />

      <main>
        {/* Hero */}
        <section className="relative isolate overflow-hidden bg-brand-navy text-white">
          <div className="pointer-events-none absolute -right-32 -top-40 h-[520px] w-[520px] rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-12 -top-20 h-[360px] w-[360px] rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-56 left-[38%] h-[440px] w-[440px] rounded-full bg-brand-orange/10 blur-3xl" />

          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 pb-20 pt-16 sm:px-6 sm:pb-24 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:px-8 lg:py-28">
            <motion.div
              variants={stagger}
              initial="hidden"
              animate="visible"
              className="max-w-2xl"
            >
              <motion.div
                variants={reveal}
                className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-2 text-xs font-semibold tracking-wide text-slate-200"
              >
                <span className="h-2 w-2 rounded-full bg-brand-orange" />
                SHIPPING MADE SIMPLE
              </motion.div>

              <motion.h1
                variants={reveal}
                className="max-w-xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl"
              >
                Every delivery has a{' '}
                <span className="text-brand-orange">destination.</span>
              </motion.h1>

              <motion.p
                variants={reveal}
                className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg"
              >
                From important documents to business freight, ROVEXN helps you
                send with confidence and stay informed from pickup to delivery.
              </motion.p>

              <motion.div variants={reveal} className="mt-9 flex flex-wrap gap-3">
                <Link
                  to="/auth"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-orange px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-orange-950/20 transition hover:-translate-y-0.5 hover:bg-brand-orange-hover"
                >
                  Ship with ROVEXN
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#services"
                  className="inline-flex items-center justify-center rounded-xl border border-white/20 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Explore services
                </a>
              </motion.div>

              <motion.div
                variants={reveal}
                className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-300"
              >
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-brand-orange" />
                  Domestic shipping
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-brand-orange" />
                  International shipping
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-brand-orange" />
                  Pickup available
                </span>
              </motion.div>
            </motion.div>

            {/* Tracking panel */}
            <motion.div
              initial={{ opacity: 0, x: 36, scale: 0.97 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative mx-auto w-full max-w-xl"
            >
              <div className="absolute -inset-4 rounded-[2rem] bg-brand-orange/10 blur-2xl" />
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-white p-6 text-slate-900 shadow-2xl shadow-slate-950/30 sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-orange">
                      Shipment tracking
                    </p>
                    <h2 className="mt-2 text-2xl font-bold tracking-tight">
                      Where is your package?
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      Enter your tracking number to view the latest shipment
                      information.
                    </p>
                  </div>
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-brand-navy">
                    <PackageCheck className="h-6 w-6" />
                  </div>
                </div>

                <form onSubmit={handleTrack} className="mt-7">
                  <label
                    htmlFor="tracking-number"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Tracking number
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative min-w-0 flex-1">
                      <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                      <input
                        id="tracking-number"
                        type="text"
                        value={trackingInput}
                        onChange={(e) => setTrackingInput(e.target.value)}
                        placeholder="Enter your tracking number"
                        autoComplete="off"
                        className="h-13 w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-12 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-orange focus:bg-white focus:ring-4 focus:ring-orange-500/10"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={!trackingInput.trim()}
                      className="inline-flex h-13 items-center justify-center gap-2 rounded-xl bg-brand-navy px-5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Track
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>

                <div className="mt-6 flex items-center gap-3 rounded-2xl bg-slate-50 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-brand-orange">
                    <Truck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800">
                      Sending something?
                    </p>
                    <p className="mt-0.5 text-xs leading-5 text-slate-500">
                      Create an account to book and manage your shipments.
                    </p>
                  </div>
                  <Link
                    to="/auth"
                    aria-label="Create an account"
                    className="ml-auto shrink-0 rounded-lg p-2 text-brand-navy transition hover:bg-white"
                  >
                    <ArrowUpRight className="h-5 w-5" />
                  </Link>
                </div>
              </div>

              <div className="absolute -bottom-6 -left-6 hidden items-center gap-3 rounded-2xl border border-white/10 bg-[#102954] px-4 py-3 text-white shadow-xl sm:flex">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-brand-orange">
                  <Globe2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Across borders</p>
                  <p className="text-xs text-slate-300">Local and global delivery</p>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Service overview */}
        <section id="services" className="scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-7xl">
            <motion.div
              variants={reveal}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              className="mx-auto max-w-2xl text-center"
            >
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-orange">
                What we move
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-primary sm:text-4xl">
                Shipping solutions for every need
              </h2>
              <p className="mt-4 text-base leading-7 text-secondary">
                Whether it is one envelope or a larger commercial shipment,
                choose a service that fits what you need to send.
              </p>
            </motion.div>

            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              className="mt-12 grid gap-5 md:grid-cols-3"
            >
              {services.map(({ icon: Icon, title, description, link, href }) => (
                <motion.article
                  key={title}
                  variants={reveal}
                  whileHover={{ y: -7 }}
                  transition={{ duration: 0.25 }}
                  className="group flex h-full flex-col rounded-2xl border border-line bg-card p-7 shadow-sm transition-shadow hover:shadow-xl hover:shadow-slate-900/5"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange transition group-hover:bg-brand-orange group-hover:text-white">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-6 text-xl font-bold text-primary">{title}</h3>
                  <p className="mt-3 flex-1 text-sm leading-7 text-secondary">
                    {description}
                  </p>
                  <Link
                    to={href}
                    className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-navy transition group-hover:gap-3"
                  >
                    {link}
                    <ArrowRight className="h-4 w-4 text-brand-orange" />
                  </Link>
                </motion.article>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Process */}
        <section className="bg-surface px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <motion.div
              variants={reveal}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
            >
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-orange">
                How it works
              </p>
              <h2 className="mt-3 max-w-lg text-3xl font-bold tracking-tight text-primary sm:text-4xl">
                From your door to their destination.
              </h2>
              <p className="mt-5 max-w-lg text-base leading-8 text-secondary">
                Sending with ROVEXN is designed to be straightforward. Start
                online, arrange collection and keep an eye on your shipment as
                it moves through the delivery process.
              </p>
              <Link
                to="/auth"
                className="mt-8 inline-flex items-center gap-2 rounded-xl bg-brand-navy px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Start a shipment
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>

            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              className="space-y-4"
            >
              {steps.map(({ number, icon: Icon, title, description }) => (
                <motion.div
                  key={number}
                  variants={reveal}
                  className="flex gap-5 rounded-2xl border border-line bg-card p-5 sm:p-6"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-navy text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-xs font-bold tracking-widest text-brand-orange">
                        STEP {number}
                      </span>
                      <h3 className="text-base font-bold text-primary sm:text-lg">
                        {title}
                      </h3>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-secondary">
                      {description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Why ROVEXN */}
        <section className="px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-7xl">
            <motion.div
              variants={reveal}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              className="max-w-2xl"
            >
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-orange">
                The ROVEXN experience
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-primary sm:text-4xl">
                More clarity at every step.
              </h2>
              <p className="mt-4 text-base leading-7 text-secondary">
                Useful shipping tools and a coordinated delivery process help
                you stay informed, whether you are sending occasionally or
                managing shipments for a business.
              </p>
            </motion.div>

            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              className="mt-10 grid gap-8 border-t border-line pt-9 md:grid-cols-3"
            >
              {benefits.map(({ icon: Icon, title, description }) => (
                <motion.div key={title} variants={reveal} className="flex gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-brand-orange">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-primary">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-secondary">
                      {description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Business shipping CTA */}
        <section className="px-4 pb-20 sm:px-6 lg:px-8 lg:pb-24">
          <motion.div
            variants={reveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-brand-navy px-6 py-12 text-white sm:px-10 sm:py-14 lg:px-16"
          >
            <div className="pointer-events-none absolute -right-16 -top-28 h-80 w-80 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -right-4 -top-16 h-56 w-56 rounded-full border border-white/10" />
            <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-slate-200">
                  <BriefcaseBusiness className="h-4 w-4 text-brand-orange" />
                  FOR BUSINESSES
                </div>
                <h2 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">
                  Shipping more for your business?
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
                  Manage your deliveries with a dedicated account. Keep
                  shipment activity organised and make it easier for your team
                  to send and track packages.
                </p>
              </div>
              <Link
                to="/auth"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-orange px-6 py-3.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-brand-orange-hover"
              >
                Create a business account
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        </section>

        {/* Footer */}
        <footer className="border-t border-line bg-card px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Link to="/" className="inline-flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-navy text-white">
                  <Plane className="h-5 w-5" />
                </span>
                <span className="text-xl font-extrabold tracking-tight text-brand-navy">
                  ROVEX<span className="text-brand-orange">N</span>
                </span>
              </Link>
              <p className="mt-3 max-w-sm text-sm leading-6 text-secondary">
                Moving what matters, with shipment visibility from pickup to
                delivery.
              </p>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-secondary">
              <a href="#services" className="transition hover:text-brand-orange">
                Services
              </a>
              <Link to="/auth" className="transition hover:text-brand-orange">
                Sign in
              </Link>
              <Link to="/auth" className="transition hover:text-brand-orange">
                Create account
              </Link>
            </div>
          </div>
          <div className="mx-auto mt-9 max-w-7xl border-t border-line pt-6 text-xs text-secondary">
            © {new Date().getFullYear()} ROVEXN. All rights reserved.
          </div>
        </footer>
      </main>
    </div>
  );
}
