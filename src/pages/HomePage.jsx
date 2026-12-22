import { useEffect, useState } from 'react';
import emailjs from '@emailjs/browser';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Globe2,
  Headset,
  Mail,
  Phone,
  Building2,
  Send,
  MapPin,
  Package,
  PackageCheck,
  Plane,
  Search,
  ShieldCheck,
  Ship,
  Truck,
  Warehouse,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';

const SUPPORT_EMAIL = 'helpdesk@rovexn.com';
const SUPPORT_PHONE = '+44 7537179477';
const SUPPORT_PHONE_HREF = 'tel:+447537179477';

const ease = [0.22, 1, 0.36, 1];

const reveal = {
  hidden: { opacity: 0, y: 22 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease } },
};

const services = [
  {
    icon: Plane,
    title: 'Air freight',
    eyebrow: 'For time-sensitive shipments',
    description:
      'Move documents, parcels and commercial cargo across borders with air-freight options built around your delivery requirements.',
    image:
      'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=1200&q=85',
  },
  {
    icon: Ship,
    title: 'Sea freight',
    eyebrow: 'For larger consignments',
    description:
      'Plan the movement of larger and heavier consignments with ocean-freight options and clear shipment milestones.',
    image:
      'https://images.unsplash.com/photo-1494412519320-aa613dfb7738?auto=format&fit=crop&w=1200&q=85',
  },
  {
    icon: Truck,
    title: 'Domestic delivery',
    eyebrow: 'Pickup to final destination',
    description:
      'Arrange local collection and delivery for personal shipments, business orders and goods moving between locations.',
    image:
      'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=1200&q=85',
  },
  {
    icon: Warehouse,
    title: 'Business logistics',
    eyebrow: 'For growing operations',
    description:
      'Keep regular dispatches organised with shipment records, waybills and tracking visibility for your team and customers.',
    image:
      'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=85',
  },
];

const steps = [
  {
    number: '01',
    title: 'Book your shipment',
    description: 'Enter the sender, recipient and package details to start a shipment request.',
    icon: Package,
  },
  {
    number: '02',
    title: 'Arrange collection',
    description: 'Choose the available pickup option and prepare your parcel for handover.',
    icon: Truck,
  },
  {
    number: '03',
    title: 'Follow its progress',
    description: 'Use your tracking number to check recorded shipment milestones and updates.',
    icon: MapPin,
  },
  {
    number: '04',
    title: 'Receive your delivery',
    description: 'The shipment is delivered to the recipient, with delivery confirmation recorded.',
    icon: PackageCheck,
  },
];

const benefits = [
  {
    icon: Globe2,
    title: 'Domestic and international reach',
    description:
      'Shipping options for local deliveries and cross-border consignments, with routing based on the destination and service selected.',
  },
  {
    icon: ShieldCheck,
    title: 'Shipment visibility',
    description:
      'A single tracking reference helps senders and recipients follow shipment progress as updates are recorded.',
  },
  {
    icon: Clock3,
    title: 'Pickup and delivery coordination',
    description:
      'Plan collection and delivery details around the needs of your shipment and receiving location.',
  },
  {
    icon: Headset,
    title: 'Support when it matters',
    description:
      'Get help with booking details, shipment updates and delivery questions through the ROVEXN support channel.',
  },
];

const faqs = [
  {
    q: 'What can I send with ROVEXN?',
    a: 'ROVEXN supports shipment requests for documents, parcels and freight. Acceptance depends on the item, route and applicable carrier or customs restrictions. Please confirm restricted-item requirements before booking.',
  },
  {
    q: 'Can I ship internationally?',
    a: 'Yes. International shipment options depend on the origin, destination, shipment contents, selected service and customs requirements.',
  },
  {
    q: 'Can I arrange a pickup?',
    a: 'Pickup can be requested during the booking process where the service and location support collection. Keep your shipment ready for the agreed handover.',
  },
  {
    q: 'How do I track my shipment?',
    a: 'Enter the tracking number provided after booking in the tracking field on this page. You can use the same reference to return to the shipment timeline.',
  },
  {
    q: 'How long will delivery take?',
    a: 'Transit time varies by route, service, customs processing and local delivery conditions. Any available estimate should be confirmed against your specific shipment.',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [trackingNumber, setTrackingNumber] = useState('');
  const [openFaq, setOpenFaq] = useState(0);
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    subject: 'General enquiry',
    message: '',
    website: '',
  });
  const [contactStatus, setContactStatus] = useState('idle');
  const [contactFeedback, setContactFeedback] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  useEffect(() => {
    if (!showSuccessModal) return undefined;
    const timer = window.setTimeout(() => {
      setShowSuccessModal(false);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [showSuccessModal]);

  const updateContactField = (event) => {
    const { name, value } = event.target;
    setContactForm((current) => ({ ...current, [name]: value }));
  };

  const triggerSuccessState = (message) => {
    setContactStatus('success');
    setContactFeedback(message);
    setShowSuccessModal(true);
  };

  const submitContactForm = async (event) => {
    event.preventDefault();
    setContactFeedback('');

    // Quietly reject automated submissions caught by the hidden honeypot.
    if (contactForm.website.trim()) {
      triggerSuccessState('Thanks for contacting ROVEXN. Your message has been received.');
      return;
    }

    const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
    const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
    const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

    if (!serviceId || !templateId || !publicKey) {
      setContactStatus('error');
      setContactFeedback('The contact form is not configured yet. Please try again later.');
      return;
    }

    setContactStatus('sending');

    try {
      await emailjs.send(
        serviceId,
        templateId,
        {
          from_name: contactForm.name.trim(),
          from_email: contactForm.email.trim(),
          phone: contactForm.phone.trim() || 'Not provided',
          company: contactForm.company.trim() || 'Not provided',
          subject: contactForm.subject,
          message: contactForm.message.trim(),
          to_name: 'ROVEXN Helpdesk',
          to_email: SUPPORT_EMAIL,
          reply_to: contactForm.email.trim(),
          submitted_at: new Date().toLocaleString(),
        },
        { publicKey }
      );

      triggerSuccessState(`Thank you. Your message has been sent to ${SUPPORT_EMAIL}.`);
      setContactForm({
        name: '',
        email: '',
        phone: '',
        company: '',
        subject: 'General enquiry',
        message: '',
        website: '',
      });
    } catch (error) {
      console.error('EmailJS contact form error:', error);
      setContactStatus('error');
      setContactFeedback('We could not send your message right now. Please try again in a moment.');
    }
  };

  const trackShipment = (event) => {
    event.preventDefault();
    const value = trackingNumber.trim().toUpperCase();
    if (!value) return;
    navigate(`/track/${encodeURIComponent(value)}`);
  };

  return (
    <div className="min-h-screen bg-page font-sans text-primary">
      <Navbar />

      <AnimatePresence>
        {showSuccessModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-success-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.25, ease }}
              className="relative w-full max-w-md overflow-hidden rounded-2xl border border-line bg-card p-6 text-center shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setShowSuccessModal(false)}
                aria-label="Close confirmation modal"
                className="absolute right-3.5 top-3.5 rounded-lg p-1.5 text-secondary transition hover:bg-page hover:text-primary"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h3 id="contact-success-title" className="mt-4 text-lg font-bold text-primary">
                Message Sent
              </h3>
              <p className="mt-2 text-sm leading-6 text-secondary">
                Your enquiry has been sent successfully.
              </p>

              <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-page">
                <motion.div
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: 3, ease: 'linear' }}
                  className="h-full origin-left bg-brand-orange"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <main>
        {/* Hero */}
        <section className="relative isolate overflow-hidden bg-brand-navy text-white">
          <div
            className="absolute inset-0 -z-20 bg-cover bg-center"
            style={{
              backgroundImage:
                "url('https://images.unsplash.com/photo-1494412519320-aa613dfb7738?auto=format&fit=crop&w=2000&q=85')",
            }}
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#071B49]/95 via-[#071B49]/85 to-[#071B49]/55" />
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-20 pt-16 sm:px-6 sm:pb-24 sm:pt-20 lg:grid-cols-[1.08fr_0.92fr] lg:px-8 lg:py-28">
            <motion.div initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.1 } } }}>
              <motion.h1 variants={reveal} className="max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                Send with confidence. <span className="text-orange-400">Stay in control.</span>
              </motion.h1>
              <motion.p variants={reveal} className="mt-6 max-w-xl text-base leading-7 text-slate-200 sm:text-lg">
                From everyday parcels to international freight, ROVEXN helps you arrange shipments and follow their progress from collection to delivery.
              </motion.p>
              <motion.div variants={reveal} className="mt-8 flex flex-wrap gap-3">
                <Link to="/auth" className="inline-flex items-center gap-2 rounded-lg bg-brand-orange px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-black/15 transition hover:-translate-y-0.5 hover:bg-brand-orange-hover">
                  Book a shipment <ArrowRight className="h-4 w-4" />
                </Link>
                <a href="#services" className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10">
                  Explore services
                </a>
              </motion.div>
              <motion.div variants={reveal} className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm text-slate-200">
                <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-orange-400" /> Shipment tracking</span>
                <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-orange-400" /> Pickup requests</span>
                <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-orange-400" /> Freight options</span>
              </motion.div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2, ease }}
              className="w-full rounded-xl bg-white p-5 text-slate-900 shadow-2xl shadow-black/20 sm:p-7"
            >
              <div className="flex items-center gap-3 border-b border-slate-200 pb-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-brand-orange"><PackageCheck className="h-5 w-5" /></div>
                <div>
                  <h2 className="text-lg font-bold">Track a shipment</h2>
                  <p className="mt-0.5 text-xs text-slate-500">Enter the tracking number from your booking.</p>
                </div>
              </div>
              <form onSubmit={trackShipment} className="mt-6">
                <label htmlFor="home-tracking" className="mb-2 block text-xs font-semibold text-slate-700">Tracking number</label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="home-tracking"
                    value={trackingNumber}
                    onChange={(event) => setTrackingNumber(event.target.value)}
                    placeholder="Enter your tracking number"
                    autoComplete="off"
                    className="h-12 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-orange focus:ring-4 focus:ring-orange-500/10"
                  />
                </div>
                <button type="submit" disabled={!trackingNumber.trim()} className="mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-navy px-4 text-sm font-semibold text-white transition hover:bg-[#102b64] disabled:cursor-not-allowed disabled:opacity-50">
                  Track shipment <ArrowRight className="h-4 w-4" />
                </button>
              </form>
              <div className="mt-5 rounded-lg bg-slate-50 p-4">
                <p className="text-xs font-semibold text-slate-800">New to ROVEXN?</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">Create an account to book a shipment and manage your delivery details.</p>
                <Link to="/auth" className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-brand-orange hover:underline">Get started <ArrowUpRight className="h-3.5 w-3.5" /></Link>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Services */}
        <section id="services" className="scroll-mt-20 bg-card px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-7xl">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={reveal} className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-orange">Shipping services</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-primary sm:text-4xl">The right way to move what matters.</h2>
              <p className="mt-4 text-sm leading-7 text-secondary sm:text-base">Choose a shipping solution based on your shipment, destination and delivery requirements.</p>
            </motion.div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {services.map((service, index) => {
                const Icon = service.icon;
                return (
                  <motion.article
                    key={service.title}
                    initial={{ opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.5, delay: index * 0.07, ease }}
                    whileHover={{ y: -5 }}
                    className="group overflow-hidden rounded-xl border border-line bg-card shadow-sm transition-shadow hover:shadow-lg"
                  >
                    <div className="relative h-44 overflow-hidden bg-slate-100">
                      <img src={service.image} alt={service.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" />
                      <div className="absolute bottom-4 left-4 flex h-10 w-10 items-center justify-center rounded-lg bg-white text-brand-navy shadow"><Icon className="h-5 w-5" /></div>
                    </div>
                    <div className="p-5">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand-orange">{service.eyebrow}</p>
                      <h3 className="mt-2 text-lg font-bold text-primary">{service.title}</h3>
                      <p className="mt-2 min-h-[84px] text-sm leading-6 text-secondary">{service.description}</p>
                      <Link to="/auth" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-navy transition hover:gap-3 hover:text-brand-orange">Book this service <ArrowRight className="h-4 w-4" /></Link>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Practical value proposition */}
        <section className="border-y border-line bg-page px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <motion.div initial={{ opacity: 0, x: -18 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.55, ease }}>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-orange">A clearer shipping experience</p>
              <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-primary sm:text-4xl">More visibility at every stage of the journey.</h2>
              <p className="mt-5 text-sm leading-7 text-secondary sm:text-base">Shipping should be straightforward. ROVEXN brings booking, shipment information and tracking into one place, so you can spend less time chasing updates and more time getting on with business.</p>
              <Link to="/auth" className="mt-7 inline-flex items-center gap-2 rounded-lg bg-brand-navy px-5 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#102b64]">Manage your shipments <ArrowRight className="h-4 w-4" /></Link>
            </motion.div>
            <div className="grid gap-4 sm:grid-cols-2">
              {benefits.map((benefit, index) => {
                const Icon = benefit.icon;
                return (
                  <motion.div key={benefit.title} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.45, delay: index * 0.06, ease }} className="rounded-xl border border-line bg-card p-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-brand-orange"><Icon className="h-5 w-5" /></div>
                    <h3 className="mt-4 text-base font-bold text-primary">{benefit.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-secondary">{benefit.description}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-20 bg-card px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-orange">Simple from the start</p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-primary sm:text-4xl">How shipping with ROVEXN works.</h2>
              </div>
              <Link to="/auth" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-navy transition hover:gap-3 hover:text-brand-orange">Start a shipment <ArrowRight className="h-4 w-4" /></Link>
            </div>
            <div className="mt-12 grid gap-8 md:grid-cols-2 xl:grid-cols-4">
              {steps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <motion.div key={step.number} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5, delay: index * 0.08, ease }} className="relative border-t-2 border-line pt-6">
                    <span className="absolute -top-[2px] left-0 h-0.5 w-12 bg-brand-orange" />
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold tracking-widest text-brand-orange">{step.number}</span>
                      <Icon className="h-5 w-5 text-slate-400" />
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-primary">{step.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-secondary">{step.description}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Shipping guidance */}
        <section className="border-y border-line bg-page px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={reveal}
              className="max-w-2xl"
            >
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-orange">Built around your shipment</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-primary sm:text-4xl">
                Practical shipping support for different needs.
              </h2>
              <p className="mt-4 text-sm leading-7 text-secondary sm:text-base">
                Whether you are sending a single parcel or coordinating regular business consignments,
                start with the details that matter: what you are sending, where it is going and when it needs to arrive.
              </p>
            </motion.div>

            <div className="mt-10 grid gap-5 lg:grid-cols-3">
              {[
                {
                  title: 'For individuals',
                  text: 'Send personal parcels and important documents with booking details and a tracking reference you can share with the recipient.',
                  points: ['Personal parcels and documents', 'Pickup requests where available', 'Shipment progress updates'],
                  icon: Package,
                },
                {
                  title: 'For growing businesses',
                  text: 'Coordinate customer orders and recurring dispatches with shipment records that help your team stay organised.',
                  points: ['Regular order dispatches', 'Waybills and shipment records', 'Delivery visibility for customers'],
                  icon: Building2,
                },
                {
                  title: 'For freight requirements',
                  text: 'Discuss larger consignments and international movement with the ROVEXN team before arranging the shipment.',
                  points: ['Air and sea freight enquiries', 'Route and service assessment', 'Documentation guidance'],
                  icon: Ship,
                },
              ].map((item, index) => {
                const Icon = item.icon;
                return (
                  <motion.article
                    key={item.title}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.45, delay: index * 0.07, ease }}
                    className="rounded-xl border border-line bg-card p-6 shadow-sm"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-orange-50 text-brand-orange">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-primary">{item.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-secondary">{item.text}</p>
                    <ul className="mt-5 space-y-2.5">
                      {item.points.map((point) => (
                        <li key={point} className="flex items-start gap-2 text-sm text-secondary">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </motion.article>
                );
              })}
            </div>

            <div className="mt-8 rounded-xl border border-line bg-card p-5 sm:p-6">
              <div className="grid gap-5 md:grid-cols-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">Before booking</p>
                  <h3 className="mt-2 font-bold text-primary">Prepare your shipment details</h3>
                  <p className="mt-2 text-sm leading-6 text-secondary">Have the sender and recipient details, package dimensions, approximate weight and item description ready.</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">For international items</p>
                  <h3 className="mt-2 font-bold text-primary">Check destination requirements</h3>
                  <p className="mt-2 text-sm leading-6 text-secondary">Customs forms, duties, taxes and restricted-item rules vary by country and shipment contents.</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">After dispatch</p>
                  <h3 className="mt-2 font-bold text-primary">Keep your tracking reference</h3>
                  <p className="mt-2 text-sm leading-6 text-secondary">Use your tracking number when checking progress or contacting support about a shipment.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="scroll-mt-20 bg-card px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
            <motion.div
              initial={{ opacity: 0, x: -18 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, ease }}
              className="lg:sticky lg:top-28"
            >
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-orange">Contact ROVEXN</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-primary sm:text-4xl">
                Talk to our shipping team.
              </h2>
              <p className="mt-4 text-sm leading-7 text-secondary sm:text-base">
                Have a question about a service, a planned shipment or a business logistics requirement?
                Send us the details and our team can follow up using the contact information you provide.
              </p>
              <div className="mt-8 space-y-4">
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="flex items-start gap-3 rounded-xl border border-line bg-page p-4 transition hover:border-brand-orange"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-brand-orange">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-primary">Support email</p>
                    <p className="mt-0.5 text-xs font-semibold text-brand-orange">{SUPPORT_EMAIL}</p>
                    <p className="mt-1 text-xs leading-5 text-secondary">Use the form to route your message directly to our helpdesk.</p>
                  </div>
                </a>
                <a
                  href={SUPPORT_PHONE_HREF}
                  className="flex items-start gap-3 rounded-xl border border-line bg-page p-4 transition hover:border-brand-orange"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-brand-orange">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-primary">Dispatch call line</p>
                    <p className="mt-0.5 text-xs font-semibold text-brand-orange">{SUPPORT_PHONE}</p>
                    <p className="mt-1 text-xs leading-5 text-secondary">For an existing delivery, include your tracking number in the message.</p>
                  </div>
                </a>
              </div>
              <p className="mt-5 text-xs leading-5 text-secondary">
                Please do not include payment card details, passwords or other sensitive information in this form.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, ease }}
              className="rounded-2xl border border-line bg-page p-5 shadow-sm sm:p-8"
            >
              <div className="mb-7">
                <h3 className="text-xl font-bold text-primary">Send us a message</h3>
                <p className="mt-1 text-sm text-secondary">Fields marked with * are required.</p>
              </div>

              <form onSubmit={submitContactForm} className="space-y-5">
                <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
                  <label htmlFor="contact-website">Website</label>
                  <input
                    id="contact-website"
                    name="website"
                    type="text"
                    tabIndex="-1"
                    autoComplete="off"
                    value={contactForm.website}
                    onChange={updateContactField}
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="mb-2 block text-sm font-semibold text-primary">Full name *</label>
                    <input id="contact-name" name="name" required maxLength={100} value={contactForm.name} onChange={updateContactField} placeholder="Your full name" className="h-12 w-full rounded-lg border border-line bg-card px-3.5 text-sm text-primary outline-none transition placeholder:text-secondary/70 focus:border-brand-orange focus:ring-4 focus:ring-orange-500/10" />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="mb-2 block text-sm font-semibold text-primary">Email address *</label>
                    <input id="contact-email" name="email" type="email" required maxLength={160} value={contactForm.email} onChange={updateContactField} placeholder="you@example.com" className="h-12 w-full rounded-lg border border-line bg-card px-3.5 text-sm text-primary outline-none transition placeholder:text-secondary/70 focus:border-brand-orange focus:ring-4 focus:ring-orange-500/10" />
                  </div>
                  <div>
                    <label htmlFor="contact-phone" className="mb-2 block text-sm font-semibold text-primary">Phone number</label>
                    <input id="contact-phone" name="phone" type="tel" maxLength={40} value={contactForm.phone} onChange={updateContactField} placeholder="Include country code if possible" className="h-12 w-full rounded-lg border border-line bg-card px-3.5 text-sm text-primary outline-none transition placeholder:text-secondary/70 focus:border-brand-orange focus:ring-4 focus:ring-orange-500/10" />
                  </div>
                  <div>
                    <label htmlFor="contact-company" className="mb-2 block text-sm font-semibold text-primary">Company (optional)</label>
                    <input id="contact-company" name="company" maxLength={120} value={contactForm.company} onChange={updateContactField} placeholder="Company or organisation" className="h-12 w-full rounded-lg border border-line bg-card px-3.5 text-sm text-primary outline-none transition placeholder:text-secondary/70 focus:border-brand-orange focus:ring-4 focus:ring-orange-500/10" />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-subject" className="mb-2 block text-sm font-semibold text-primary">What can we help with? *</label>
                  <select id="contact-subject" name="subject" required value={contactForm.subject} onChange={updateContactField} className="h-12 w-full rounded-lg border border-line bg-card px-3.5 text-sm text-primary outline-none transition focus:border-brand-orange focus:ring-4 focus:ring-orange-500/10">
                    <option>General enquiry</option>
                    <option>Domestic shipping</option>
                    <option>International shipping</option>
                    <option>Freight enquiry</option>
                    <option>Business logistics</option>
                    <option>Existing shipment support</option>
                    <option>Pickup request</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="contact-message" className="mb-2 block text-sm font-semibold text-primary">Message *</label>
                  <textarea id="contact-message" name="message" required minLength={10} maxLength={3000} rows={6} value={contactForm.message} onChange={updateContactField} placeholder="Tell us a little about your question or shipping requirement..." className="w-full resize-y rounded-lg border border-line bg-card px-3.5 py-3 text-sm leading-6 text-primary outline-none transition placeholder:text-secondary/70 focus:border-brand-orange focus:ring-4 focus:ring-orange-500/10" />
                  <p className="mt-1 text-right text-[11px] text-secondary">{contactForm.message.length}/3000</p>
                </div>

                <div aria-live="polite" className="min-h-5">
                  {contactFeedback && (
                    <p className={`text-sm ${contactStatus === 'success' ? 'text-emerald-700' : 'text-red-600'}`}>
                      {contactFeedback}
                    </p>
                  )}
                </div>

                <button type="submit" disabled={contactStatus === 'sending'} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-orange px-5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-brand-orange-hover disabled:cursor-wait disabled:opacity-60 sm:w-auto">
                  {contactStatus === 'sending' ? 'Sending message...' : 'Send message'}
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </motion.div>
          </div>
        </section>

        {/* CTA band */}
        <section className="bg-brand-navy px-4 py-16 text-white sm:px-6 lg:px-8">
          <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.55, ease }} className="mx-auto flex max-w-7xl flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-300">Ready when you are</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Let&apos;s get your shipment moving.</h2>
              <p className="mt-3 text-sm leading-6 text-slate-200">Create an account to arrange a shipment and keep its details close at hand.</p>
            </div>
            <Link to="/auth" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-orange px-6 py-3.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-brand-orange-hover">Book with ROVEXN <ArrowUpRight className="h-4 w-4" /></Link>
          </motion.div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 bg-page px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.75fr_1.25fr]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-orange">Helpful information</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-primary sm:text-4xl">Frequently asked questions.</h2>
              <p className="mt-4 text-sm leading-7 text-secondary">A few useful details before you send. For shipment-specific questions, sign in to access your booking information.</p>
              <Link to="/auth" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-navy hover:text-brand-orange">Go to your account <ArrowUpRight className="h-4 w-4" /></Link>
            </div>
            <div className="divide-y divide-line border-y border-line">
              {faqs.map((item, index) => {
                const isOpen = openFaq === index;
                return (
                  <div key={item.q} className="py-5">
                    <button type="button" aria-expanded={isOpen} onClick={() => setOpenFaq(isOpen ? -1 : index)} className="flex w-full items-center justify-between gap-5 text-left text-sm font-semibold text-primary transition hover:text-brand-orange sm:text-base">
                      {item.q}
                      <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }} className="shrink-0"><ChevronDown className="h-4 w-4" /></motion.span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease }} className="overflow-hidden">
                          <p className="max-w-3xl pt-3 text-sm leading-7 text-secondary">{item.a}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-card px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-8 border-b border-line pb-8 sm:flex-row">
            <div className="max-w-sm">
              <Link to="/" className="inline-flex items-center gap-2 text-xl font-extrabold tracking-tight text-brand-navy">ROVEX<span className="text-brand-orange">N</span></Link>
              <p className="mt-3 text-sm leading-6 text-secondary">Shipping support for documents, parcels and freight, from local delivery to international movement.</p>
              <div className="mt-4 space-y-2 text-xs text-secondary">
                <a href={`mailto:${SUPPORT_EMAIL}`} className="flex items-center gap-2 font-medium text-primary transition hover:text-brand-orange">
                  <Mail className="h-3.5 w-3.5 text-brand-orange" />
                  Support: {SUPPORT_EMAIL}
                </a>
                <a href={SUPPORT_PHONE_HREF} className="flex items-center gap-2 font-medium text-primary transition hover:text-brand-orange">
                  <Phone className="h-3.5 w-3.5 text-brand-orange" />
                  Call: {SUPPORT_PHONE}
                </a>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-12 gap-y-3 text-sm sm:gap-x-16">
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-primary">Explore</p>
                <a href="#services" className="block text-secondary transition hover:text-brand-orange">Services</a>
                <a href="#how-it-works" className="block text-secondary transition hover:text-brand-orange">How it works</a>
                <a href="#faq" className="block text-secondary transition hover:text-brand-orange">FAQs</a>
                <a href="#contact" className="block text-secondary transition hover:text-brand-orange">Contact</a>
              </div>
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-primary">Your shipment</p>
                <Link to="/track" className="block text-secondary transition hover:text-brand-orange">Track shipment</Link>
                <Link to="/auth" className="block text-secondary transition hover:text-brand-orange">Book a shipment</Link>
                <Link to="/auth" className="block text-secondary transition hover:text-brand-orange">Sign in</Link>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-2 pt-5 text-xs text-secondary sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getFullYear()} ROVEXN. All rights reserved.</span>
            <span>Moving what matters, with care.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
