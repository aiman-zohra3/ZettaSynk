'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import {
  Zap, Bot, BarChart3, ShieldCheck, ArrowRight,
  Database, TrendingUp, Users, Package, DollarSign, Brain,
  CheckCircle2, Star, Menu, X, Play, Sparkles, Globe,
  Layers, Lock, Clock, Cpu, Workflow,
  MessageSquare, Settings, ArrowUpRight,
  ChevronDown,
} from 'lucide-react';

/* ─── animation variants ─── */
const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] },
  }),
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: (i = 0) => ({
    opacity: 1,
    scale: 1,
    transition: { duration: 0.5, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] },
  }),
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

/* ─── reusable Section wrapper ─── */
function Section({ children, className = '', id }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });
  return (
    <motion.section
      ref={ref}
      id={id}
      initial="hidden"
      animate={isInView ? 'visible' : 'hidden'}
      variants={staggerContainer}
      className={className}
    >
      {children}
    </motion.section>
  );
}

/* ─── animated counter ─── */
function Counter({ target, suffix = '' }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView) return;
    let cur = 0;
    const inc = target / 120;
    const id = setInterval(() => {
      cur += inc;
      if (cur >= target) {
        setCount(target);
        clearInterval(id);
      } else setCount(Math.floor(cur));
    }, 16);
    return () => clearInterval(id);
  }, [inView, target]);
  return (
    <span ref={ref}>
      {count.toLocaleString()}
      {suffix}
    </span>
  );
}

/* ─── particle field ─── */
function Particles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {Array.from({ length: 24 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1 h-1 rounded-full bg-blue-400/20"
          style={{ left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%` }}
          animate={{ y: [0, -30, 0], opacity: [0.2, 0.5, 0.2], scale: [1, 1.4, 1] }}
          transition={{
            duration: 3 + Math.random() * 4,
            repeat: Infinity,
            delay: Math.random() * 3,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}

/* ─── FAQ accordion item ─── */
function FAQItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white hover:border-blue-200 transition-colors">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-6 py-4 text-left"
      >
        <span className="text-sm font-semibold text-slate-900 pr-4">{q}</span>
        <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown className="w-5 h-5 text-slate-400 flex-shrink-0" />
        </motion.div>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <p className="px-6 pb-4 text-sm text-slate-500 leading-relaxed">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   LANDING PAGE
   ══════════════════════════════════════════════════════════════ */
export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeTab, setActiveTab] = useState(0);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', fn);
    return () => window.removeEventListener('scroll', fn);
  }, []);

  

  const nav = [
    { label: 'Features', href: '#features' },
    { label: 'Modules', href: '#modules' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'FAQ', href: '#faq' },
  ];

  /* ──────── RENDER ──────── */
  return (
    <div className="min-h-screen bg-white text-slate-900 overflow-x-hidden">
      {/* ═══════════ NAVBAR ═══════════ */}
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-white/80 backdrop-blur-xl border-b border-slate-200/60 shadow-sm'
            : 'bg-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-8 flex items-center justify-between h-16 lg:h-20">
          {/* logo */}
          <Image
              src={'/logos/logo-light.svg'}
              alt="ZettaSynk"
              width={220}
              height={86}
              priority
              className="object-contain"
            />

          {/* desktop links */}
          <div className="hidden lg:flex items-center gap-8">
            {nav.map(({ label, href }) => (
              <a
                key={label}
                href={href}
                className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors relative group"
              >
                {label}
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-blue-600 group-hover:w-full transition-all duration-300" />
              </a>
            ))}
          </div>

          {/* desktop cta */}
          <div className="hidden lg:flex items-center gap-3">
            <Link href="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900 px-4 py-2">
              Sign In
            </Link>
            <Link
              href="/signup"
              className="text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 px-5 py-2.5 rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 transition-all"
            >
              Get Started Free
            </Link>
          </div>

          {/* hamburger */}
          <button className="lg:hidden p-2 text-slate-600" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* mobile menu */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="lg:hidden bg-white/95 backdrop-blur-xl border-b border-slate-200 overflow-hidden"
            >
              <div className="px-6 py-4 space-y-3">
                {nav.map(({ label, href }) => (
                  <a key={label} href={href} onClick={() => setMenuOpen(false)} className="block text-sm font-medium text-slate-600 py-2">
                    {label}
                  </a>
                ))}
                <div className="pt-3 border-t border-slate-200 flex flex-col gap-2">
                  <Link href="/login" className="text-sm font-medium text-slate-600 py-2">Sign In</Link>
                  <Link href="/signup" className="text-sm font-semibold text-white bg-blue-600 px-4 py-2.5 rounded-xl text-center">
                    Get Started Free
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>

      {/* ═══════════ HERO ═══════════ */}
      <section className="relative min-h-screen flex items-center pt-20 lg:pt-0">
        <Particles />
        {/* grid bg */}
        <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(59,130,246,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.03)_1px,transparent_1px)] bg-[size:60px_60px]" />
        {/* gradient orbs */}
        <div className="absolute top-20 right-0 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-20 left-0 w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-purple-500/5 rounded-full blur-[150px] pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 w-full">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* ── left copy ── */}
            <div className="max-w-2xl">
              {/* <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={0} className="inline-flex flex-col sm:flex-row items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-100 mb-6">
                <div className="inline-flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  <span className="text-sm font-medium text-blue-700">AI-Powered ERP Intelligence</span>
                </div>
                <motion.span initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }} className="text-xs text-slate-500 ml-1">Multi-Odoo accounts • Unified data across instances • Role-based access</motion.span>
              </motion.div> */}

              <motion.h1 variants={fadeUp} initial="hidden" animate="visible" custom={1} className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold leading-[1.08] tracking-tight">
                <span className="text-slate-900">Connect Your</span>
                <br />
                <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  Odoo ERP & Hubspot CRM
                </span>
                <br />
                <span className="text-slate-900">to AI</span>
              </motion.h1>

              <motion.p variants={fadeUp} initial="hidden" animate="visible" custom={2} className="mt-6 text-lg lg:text-xl text-slate-600 leading-relaxed max-w-xl">
                Transform your enterprise data into actionable intelligence. Connect any Odoo instance and unlock agentic AI, predictive analytics, sales forecasting, and real-time dashboards — all in one platform.
              </motion.p>

              <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={3} className="mt-8 flex flex-col sm:flex-row gap-4">
                <Link
                  href="/signup"
                  className="group inline-flex items-center justify-center gap-2 text-base font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 px-7 py-3.5 rounded-xl shadow-xl shadow-blue-500/25 hover:shadow-blue-500/40 transition-all"
                >
                  Start Free Trial
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
                <a
                  href="#how-it-works"
                  className="group inline-flex items-center justify-center gap-2 text-base font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 px-7 py-3.5 rounded-xl transition-all"
                >
                  <Play className="w-4 h-4 text-blue-600" />
                  See How It Works
                </a>
              </motion.div>

              <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={4} className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-500">
                {['No credit card required', 'Setup in 5 minutes', 'Cancel anytime'].map((t) => (
                  <span key={t} className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    {t}
                  </span>
                ))}
              </motion.div>
            </div>

            {/* ── right: dashboard mockup ── */}
            <motion.div
              initial={{ opacity: 0, x: 60, rotateY: -8 }}
              animate={{ opacity: 1, x: 0, rotateY: 0 }}
              transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="relative hidden lg:block"
            >
              <div className="absolute -inset-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 blur-3xl rounded-3xl" />

              <div className="relative bg-white rounded-2xl border border-slate-200 shadow-2xl shadow-slate-900/10 overflow-hidden">
                {/* title bar */}
                <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 bg-slate-50/80">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-400" />
                    <div className="w-3 h-3 rounded-full bg-yellow-400" />
                    <div className="w-3 h-3 rounded-full bg-green-400" />
                  </div>
                  <div className="flex-1 text-center">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 bg-white rounded-md px-3 py-1 border border-slate-100">
                      <Lock className="w-3 h-3" /> app.zettasynk.com/dashboard
                    </span>
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  {/* stats row */}
                  <div className="grid grid-cols-4 gap-3">
                    {[
                      { label: 'Revenue', value: '$284K', change: '+12%' },
                      { label: 'Orders', value: '1,847', change: '+8%' },
                      { label: 'Products', value: '523', change: '+3%' },
                      { label: 'Customers', value: '2.4K', change: '+15%' },
                    ].map((s, i) => (
                      <motion.div
                        key={s.label}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.6 + i * 0.1 }}
                        className="bg-slate-50 rounded-xl p-3 border border-slate-100"
                      >
                        <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">{s.label}</p>
                        <p className="text-lg font-bold text-slate-900 mt-0.5">{s.value}</p>
                        <p className="text-[10px] font-semibold text-green-600">{s.change}</p>
                      </motion.div>
                    ))}
                  </div>

                  {/* chart */}
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-semibold text-slate-700">Sales Forecast</span>
                      <span className="text-[10px] text-blue-600 font-medium bg-blue-50 px-2 py-0.5 rounded-full">AI Predicted</span>
                    </div>
                    <div className="flex items-end gap-1.5 h-24">
                      {[35, 55, 45, 70, 60, 80, 75, 90, 65, 85, 95, 88].map((h, i) => (
                        <motion.div
                          key={i}
                          initial={{ height: 0 }}
                          animate={{ height: `${h}%` }}
                          transition={{ delay: 1.2 + i * 0.05, duration: 0.4, ease: 'easeOut' }}
                          className={`flex-1 rounded-t-sm ${i >= 9 ? 'bg-blue-400/40 border border-dashed border-blue-400' : 'bg-gradient-to-t from-blue-600 to-blue-400'}`}
                        />
                      ))}
                    </div>
                    <div className="flex justify-between mt-2 text-[9px] text-slate-400">
                      <span>Jan</span><span>Mar</span><span>Jun</span><span>Sep</span><span>Dec</span>
                    </div>
                  </motion.div>

                  {/* AI chat preview */}
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5 }} className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-3 border border-blue-100/50">
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center flex-shrink-0">
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold text-blue-800 mb-0.5">AI Assistant</p>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          Revenue is up 12% this quarter. Top product: &quot;Keyboard M500&quot; with 234 units sold. I recommend increasing stock by 15% for Q2.
                        </p>
                      </div>
                    </div>
                  </motion.div>
                </div>
              </div>

              {/* floating badges */}
              <motion.div initial={{ opacity: 0, scale: 0.8, x: 20 }} animate={{ opacity: 1, scale: 1, x: 0 }} transition={{ delay: 1.8 }} className="absolute -right-4 top-16 bg-white rounded-xl shadow-xl border border-slate-100 px-3 py-2.5 flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center"><TrendingUp className="w-4 h-4 text-green-600" /></div>
                <div><p className="text-[10px] text-slate-500">Accuracy</p><p className="text-sm font-bold text-green-600">94.7%</p></div>
              </motion.div>
              <motion.div initial={{ opacity: 0, scale: 0.8, x: -20 }} animate={{ opacity: 1, scale: 1, x: 0 }} transition={{ delay: 2 }} className="absolute -left-4 bottom-20 bg-white rounded-xl shadow-xl border border-slate-100 px-3 py-2.5 flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center"><Brain className="w-4 h-4 text-purple-600" /></div>
                <div><p className="text-[10px] text-slate-500">AI Tools</p><p className="text-sm font-bold text-purple-600">30+ MCP</p></div>
              </motion.div>
            </motion.div>
          </div>
        </div>

        {/* scroll indicator */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.5 }} className="absolute bottom-8 left-1/2 -translate-x-1/2">
          <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 1.5, repeat: Infinity }} className="flex flex-col items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Scroll to explore</span>
            <ChevronDown className="w-4 h-4 text-slate-400" />
          </motion.div>
        </motion.div>
      </section>

      {/* ═══════════ STATS BAR ═══════════ */}
      <section className="py-16 lg:py-20 bg-slate-50 border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={staggerContainer} className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
            {[
              { value: 30, suffix: '+', label: 'AI-Powered Tools', icon: Bot },
              { value: 100, suffix: '+', label: 'Connected Instances', icon: Globe },
              { value: 99, suffix: '%', label: 'Uptime SLA', icon: ShieldCheck },
              { value: 5, suffix: ' min', label: 'Setup Time', icon: Clock },
            ].map((s, i) => (
              <motion.div key={s.label} variants={fadeUp} custom={i} className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-100 mb-4">
                  <s.icon className="w-6 h-6 text-blue-600" />
                </div>
                <p className="text-3xl lg:text-4xl font-extrabold text-slate-900">
                  <Counter target={s.value} />
                  {s.suffix}
                </p>
                <p className="text-sm text-slate-500 mt-1 font-medium">{s.label}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══════════ FEATURES ═══════════ */}
      <Section id="features" className="py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 lg:mb-20">
            <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-100 mb-4">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-700">Platform Features</span>
            </motion.div>
            <motion.h2 variants={fadeUp} custom={1} className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight">
              Everything You Need to <br />
              <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Supercharge Your ERP</span>
            </motion.h2>
            <motion.p variants={fadeUp} custom={2} className="mt-4 text-lg text-slate-500 leading-relaxed">
              ZettaSynk bridges the gap between your Odoo ERP and modern AI capabilities, giving you insights and automation that were never possible before.
            </motion.p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Bot, color: 'blue', title: 'Agentic AI Assistant', desc: 'Chat with your ERP data using natural language. Our AI agent executes real actions — create orders, update inventory, manage contacts — all through conversation.' },
              { icon: TrendingUp, color: 'indigo', title: 'Sales Forecasting', desc: 'ML-powered predictive models analyze historical data to forecast revenue, identify trends, and recommend actions to boost your sales pipeline.' },
              { icon: BarChart3, color: 'purple', title: 'Real-Time Analytics', desc: 'Beautiful dashboards that update in real-time. Track KPIs, monitor performance, and drill down into any metric across all your ERP modules.' },
              { icon: Database, color: 'green', title: 'Odoo Integration', desc: 'Connect any Odoo instance (v14–v19) in minutes. Our MCP protocol syncs CRM, Sales, Inventory, HR, and more with zero downtime.' },
              { icon: Globe, color: 'teal', title: 'Multi-Odoo Accounts', desc: 'Connect multiple Odoo instances and get a unified, consolidated view — cross-instance search, merged dashboards, and consolidated KPIs.' },
              { icon: Lock, color: 'violet', title: 'Role-based Access', desc: 'Fine-grained roles & permissions, user provisioning (Supabase), SSO support, and audit logging — control who can see and act on ERP data.' },
              { icon: Workflow, color: 'orange', title: 'Workflow Automation', desc: 'Define intelligent workflows triggered by ERP events. Auto-route leads, reorder stock, escalate tickets — all powered by AI decision-making.' },
              { icon: ShieldCheck, color: 'red', title: 'Enterprise Security', desc: 'SOC 2 compliant, end-to-end encryption, fine-grained role-based access control (RBAC), user provisioning via Supabase, and audit logging. Your ERP data stays safe and private.' },
            ].map((f, i) => {
              const cm = {
                blue: 'bg-blue-100 text-blue-600 group-hover:bg-blue-600',
                indigo: 'bg-indigo-100 text-indigo-600 group-hover:bg-indigo-600',
                purple: 'bg-purple-100 text-purple-600 group-hover:bg-purple-600',
                green: 'bg-green-100 text-green-600 group-hover:bg-green-600',
                teal: 'bg-teal-100 text-teal-600 group-hover:bg-teal-600',
                orange: 'bg-orange-100 text-orange-600 group-hover:bg-orange-600',
                red: 'bg-red-100 text-red-600 group-hover:bg-red-600',
                violet: 'bg-violet-100 text-violet-600 group-hover:bg-violet-600',
              };
              return (
                <motion.div key={f.title} variants={scaleIn} custom={i} className="group relative bg-white rounded-2xl border border-slate-200 p-7 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-500">
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-2xl ${cm[f.color]} group-hover:text-white transition-colors duration-300`}>
                    <f.icon className="w-6 h-6" />
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-slate-900">{f.title}</h3>
                  <p className="mt-2 text-sm text-slate-500 leading-relaxed">{f.desc}</p>
                  <div className="mt-4 flex items-center gap-1 text-sm font-medium text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">
                    Learn more <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </Section>

      {/* ═══════════ MODULES ═══════════ */}
      <Section id="modules" className="py-20 lg:py-28 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 mb-4">
              <Layers className="w-4 h-4 text-indigo-600" />
              <span className="text-sm font-medium text-indigo-700">ERP Modules</span>
            </motion.div>
            <motion.h2 variants={fadeUp} custom={1} className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight">
              One Platform, <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">Every Module</span>
            </motion.h2>
            <motion.p variants={fadeUp} custom={2} className="mt-4 text-lg text-slate-500">
              Full AI coverage across all your critical ERP modules. Each one comes with dedicated tools, dashboards, and intelligent automation.
            </motion.p>
          </div>

          {/* tabs */}
          <motion.div variants={fadeUp} custom={3}>
            <div className="flex flex-wrap justify-center gap-2 mb-10">
              {['CRM', 'Sales', 'Inventory', 'HR'].map((t, i) => (
                <button
                  key={t}
                  onClick={() => setActiveTab(i)}
                  className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
                    activeTab === i
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/25'
                      : 'bg-white text-slate-600 border border-slate-200 hover:border-blue-200 hover:text-blue-600'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </motion.div>

          <AnimatePresence mode="wait">
            {[
              {
                title: 'CRM — Customer Relationship Management',
                desc: 'Manage your entire sales pipeline with AI. Unified data across multiple Odoo instances lets you see leads and contacts from all subsidiaries in one place. The AI agent can create, update, and qualify leads in real-time across instances.',
                tools: ['crm_get_leads', 'crm_create_lead', 'crm_update_lead', 'crm_get_contacts', 'crm_create_contact', 'crm_get_activities', 'crm_get_pipeline'],
                icon: Users,
                stats: [{ label: 'Pipeline Stages', value: '7' }, { label: 'AI Tools', value: '9' }, { label: 'Automation Rules', value: '12' }],
              },
              {
                title: 'Sales — Order & Revenue Management',
                desc: 'Full sales order lifecycle management from quotation to invoice. AI-powered forecasting predicts revenue trends and recommends pricing strategies.',
                tools: ['sales_get_orders', 'sales_create_order', 'sales_confirm_order', 'sales_get_products', 'sales_get_customers', 'sales_get_stats'],
                icon: DollarSign,
                stats: [{ label: 'Order States', value: '5' }, { label: 'AI Tools', value: '8' }, { label: 'Forecast Models', value: '3' }],
              },
              {
                title: 'Inventory — Stock & Warehouse Control',
                desc: 'Real-time inventory tracking with AI-powered demand forecasting. Consolidate stock across multiple Odoo instances, manage transfers, and prevent stockouts with predictive alerts.',
                tools: ['inventory_get_products', 'inventory_get_stock_levels', 'inventory_create_transfer', 'inventory_validate_transfer', 'inventory_update_quantity'],
                icon: Package,
                stats: [{ label: 'Warehouses', value: '∞' }, { label: 'AI Tools', value: '8' }, { label: 'Alert Types', value: '6' }],
              },
              {
                title: 'HR — Human Resources Management',
                desc: 'Streamline employee management with AI. Consolidate employee records across business units, automate onboarding, and manage contracts, attendance, and leave via natural language.',
                tools: ['hr_get_employees', 'hr_create_employee', 'hr_update_employee', 'hr_get_departments', 'hr_get_contracts', 'hr_get_stats'],
                icon: Users,
                stats: [{ label: 'HR Models', value: '8' }, { label: 'AI Tools', value: '7' }, { label: 'Automations', value: '5' }],
              },
            ].map(
              (mod, idx) =>
                activeTab === idx && (
                  <motion.div
                    key={mod.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.4 }}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm"
                  >
                    <div className="grid lg:grid-cols-2">
                      <div className="p-8 lg:p-10">
                        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-100 mb-5">
                          <mod.icon className="w-6 h-6 text-blue-600" />
                        </div>
                        <h3 className="text-xl lg:text-2xl font-bold text-slate-900">{mod.title}</h3>
                        <p className="mt-3 text-slate-500 leading-relaxed">{mod.desc}</p>
                        <div className="mt-6 grid grid-cols-3 gap-4">
                          {mod.stats.map((s) => (
                            <div key={s.label} className="text-center p-3 bg-slate-50 rounded-xl">
                              <p className="text-2xl font-bold text-slate-900">{s.value}</p>
                              <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>
                            </div>
                          ))}
                        </div>
                        <Link href="/signup" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700">
                          Get started with {mod.title.split(' —')[0]} <ArrowUpRight className="w-4 h-4" />
                        </Link>
                      </div>
                      <div className="bg-slate-900 p-8 lg:p-10">
                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Available AI Tools</p>
                        <div className="space-y-2">
                          {mod.tools.map((tool, ti) => (
                            <motion.div key={tool} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: ti * 0.06 }} className="flex items-center gap-3 px-4 py-2.5 bg-slate-800/60 rounded-xl border border-slate-700/50">
                              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                              <code className="text-sm text-slate-300 font-mono">{tool}</code>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ),
            )}
          </AnimatePresence>
        </div>
      </Section>

      {/* ═══════════ HOW IT WORKS ═══════════ */}
      <Section id="how-it-works" className="py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-50 border border-green-100 mb-4">
              <Settings className="w-4 h-4 text-green-600" />
              <span className="text-sm font-medium text-green-700">Simple Setup</span>
            </motion.div>
            <motion.h2 variants={fadeUp} custom={1} className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight">
              Up and Running in <span className="bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">3 Steps</span>
            </motion.h2>
            <motion.p variants={fadeUp} custom={2} className="mt-4 text-lg text-slate-500">
              No complex integrations. No developer required. Connect your Odoo instance and start getting AI-powered insights immediately.
            </motion.p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 lg:gap-12">
            {[
              { step: '01', title: 'Connect Your Odoo', desc: 'Enter your Odoo URL, database name, and API key. ZettaSynk securely connects via XML-RPC and starts syncing your data.', icon: Globe },
              { step: '02', title: 'Configure AI Agent', desc: 'Choose which modules to activate — CRM, Sales, Inventory, HR. The AI agent automatically discovers your data schema and available operations.', icon: Cpu },
              { step: '03', title: 'Ask & Automate', desc: 'Start chatting with your AI assistant. Ask questions, create records, run reports, or set up automated workflows — all in natural language.', icon: MessageSquare },
            ].map((item, i) => (
              <motion.div key={item.step} variants={fadeUp} custom={i} className="relative">
                {i < 2 && <div className="hidden md:block absolute top-16 left-[calc(100%)] w-full h-px border-t-2 border-dashed border-slate-200 -translate-y-1/2 z-0" />}
                <div className="relative z-10 text-center">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 shadow-xl shadow-blue-500/20 mb-6">
                    <item.icon className="w-7 h-7 text-white" />
                  </div>
                  <div className="text-xs font-bold text-blue-600 mb-2">STEP {item.step}</div>
                  <h3 className="text-xl font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-3 text-sm text-slate-500 leading-relaxed max-w-xs mx-auto">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </Section>

      {/* ═══════════ AI DEMO (dark section) ═══════════ */}
      <Section className="py-20 lg:py-28 bg-gradient-to-b from-slate-900 to-slate-950 text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* chat demo */}
            <motion.div variants={fadeUp} custom={0}>
              <div className="bg-slate-800/50 rounded-2xl border border-slate-700/50 shadow-2xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-700/50 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center">
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">ZettaSynk AI</p>
                    <p className="text-[10px] text-green-400">● Connected to Odoo</p>
                  </div>
                </div>

                <div className="p-5 space-y-4 min-h-[320px]">
                  {/* user */}
                  <div className="flex justify-end">
                    <div className="bg-blue-600 text-white rounded-2xl rounded-br-md px-4 py-2.5 max-w-[80%]">
                      <p className="text-sm">Show me this month&apos;s top-selling products and create a restock order for items below 50 units</p>
                    </div>
                  </div>

                  {/* AI response */}
                  <div className="flex gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Bot className="w-4 h-4 text-white" />
                    </div>
                    <div className="space-y-2.5 flex-1">
                      <div className="bg-slate-700/50 rounded-2xl rounded-bl-md px-4 py-3 border border-slate-600/30">
                        <div className="flex items-center gap-2 text-[10px] text-blue-400 font-medium mb-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                          Using: sales_get_products, inventory_get_stock_levels
                        </div>
                        <p className="text-sm text-slate-200">Here are your top 5 products this month:</p>
                        <div className="mt-2 space-y-1">
                          {['Keyboard M500 — 234 units ($12,340)', 'Mouse Pro X — 189 units ($8,505)', 'Monitor 27" — 156 units ($46,800)'].map((item, i) => (
                            <div key={i} className="text-xs text-slate-400 flex items-center gap-1.5">
                              <div className="w-1 h-1 rounded-full bg-slate-500" /> {item}
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="bg-green-500/10 border border-green-500/20 rounded-2xl rounded-bl-md px-4 py-3">
                        <div className="flex items-center gap-2 text-[10px] text-green-400 font-medium mb-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Action Completed
                        </div>
                        <p className="text-sm text-slate-200">
                          Created restock order <span className="text-green-400 font-mono">WH/IN/00012</span> for 3 products below threshold. Total: 450 units.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-4">
                  <div className="flex items-center gap-2 bg-slate-700/30 rounded-xl border border-slate-600/30 px-4 py-2.5">
                    <span className="text-sm text-slate-500 flex-1">Ask anything about your ERP...</span>
                    <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
                      <ArrowRight className="w-4 h-4 text-white" />
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* description */}
            <div>
              <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 mb-6">
                <Brain className="w-4 h-4 text-blue-400" />
                <span className="text-sm font-medium text-blue-400">Agentic AI</span>
              </motion.div>
              <motion.h2 variants={fadeUp} custom={1} className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                Not Just a Chatbot — <br />
                <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">A True AI Agent</span>
              </motion.h2>
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.18 }} className="mt-3 inline-flex items-center gap-3">
                <div className="px-3 py-1 rounded-full bg-slate-800/60 border border-slate-700/40 text-xs text-slate-200 inline-flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-teal-300" />
                  Unified data across Odoo instances
                </div>
                <motion.div animate={{ x: [0, 6, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }} className="text-xs text-slate-400">
                  Consolidated KPIs • Cross-instance search
                </motion.div>
              </motion.div>
              <motion.p variants={fadeUp} custom={2} className="mt-4 text-slate-400 leading-relaxed text-lg">
                Our AI doesn&apos;t just answer questions — it takes action. Powered by 30+ MCP tools, it reads, creates, updates, and deletes records directly in your Odoo instance.
              </motion.p>
              <motion.div variants={fadeUp} custom={3} className="mt-8 space-y-4">
                {[
                  'Natural language queries across all ERP modules',
                  'Real CRUD operations — not just read-only access',
                  'Multi-step reasoning with tool chaining',
                  'Context-aware: remembers conversation history',
                  'Anti-hallucination guardrails built-in',
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-slate-300">{item}</span>
                  </div>
                ))}
              </motion.div>
              <motion.div variants={fadeUp} custom={4} className="mt-8">
                <Link href="/signup" className="inline-flex items-center gap-2 text-sm font-semibold text-white bg-gradient-to-r from-blue-500 to-indigo-500 px-6 py-3 rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 transition-all">
                  Try the AI Agent <ArrowRight className="w-4 h-4" />
                </Link>
              </motion.div>
            </div>
          </div>
        </div>
      </Section>

      {/* ═══════════ PRICING ═══════════ */}
      <Section id="pricing" className="py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-50 border border-purple-100 mb-4">
              <DollarSign className="w-4 h-4 text-purple-600" />
              <span className="text-sm font-medium text-purple-700">Pricing</span>
            </motion.div>
            <motion.h2 variants={fadeUp} custom={1} className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight">
              Simple, Transparent <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">Pricing</span>
            </motion.h2>
            <motion.p variants={fadeUp} custom={2} className="mt-4 text-lg text-slate-500">
              Start free. Scale as you grow. No hidden fees, no surprises.
            </motion.p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 lg:gap-8 max-w-5xl mx-auto">
            {[
              {
                name: 'Starter', price: 'Free', period: 'forever',
                desc: 'Perfect for exploring the platform',
                features: ['1 Odoo instance', '2 modules (CRM + Sales)', '100 AI queries/month', 'Basic dashboards', 'Community support'],
                cta: 'Get Started', highlighted: false,
              },
              {
                name: 'Professional', price: '$49', period: '/month',
                desc: 'For growing businesses',
                features: ['Unlimited Odoo instances', 'All 4 modules', 'Unlimited AI queries', 'Advanced analytics', 'Sales forecasting', 'Priority support', 'Workflow automation'],
                cta: 'Start Free Trial', highlighted: true,
              },
              {
                name: 'Enterprise', price: '$199', period: '/month',
                desc: 'For large organizations',
                features: ['Everything in Professional', 'Custom AI training', 'SSO / SAML', 'Dedicated infrastructure', 'SLA guarantee', '24/7 phone support', 'Custom integrations'],
                cta: 'Contact Sales', highlighted: false,
              },
            ].map((plan, i) => (
              <motion.div
                key={plan.name}
                variants={scaleIn}
                custom={i}
                className={`relative rounded-2xl p-8 transition-all duration-300 ${
                  plan.highlighted
                    ? 'bg-gradient-to-b from-blue-600 to-indigo-700 text-white shadow-2xl shadow-blue-500/25 scale-[1.02] ring-1 ring-blue-500/50'
                    : 'bg-white border border-slate-200 hover:border-blue-200 hover:shadow-xl'
                }`}
              >
                {plan.highlighted && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 bg-gradient-to-r from-yellow-400 to-orange-400 rounded-full text-xs font-bold text-slate-900 shadow-lg">
                    MOST POPULAR
                  </div>
                )}
                <p className={`text-sm font-semibold ${plan.highlighted ? 'text-blue-200' : 'text-blue-600'}`}>{plan.name}</p>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold">{plan.price}</span>
                  <span className={`text-sm ${plan.highlighted ? 'text-blue-200' : 'text-slate-500'}`}>{plan.period}</span>
                </div>
                <p className={`mt-2 text-sm ${plan.highlighted ? 'text-blue-100' : 'text-slate-500'}`}>{plan.desc}</p>
                <div className="mt-6 space-y-3">
                  {plan.features.map((f) => (
                    <div key={f} className="flex items-center gap-2.5">
                      <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${plan.highlighted ? 'text-green-300' : 'text-green-500'}`} />
                      <span className={`text-sm ${plan.highlighted ? 'text-blue-50' : 'text-slate-600'}`}>{f}</span>
                    </div>
                  ))}
                </div>
                <Link
                  href="/signup"
                  className={`mt-8 block text-center text-sm font-semibold py-3 rounded-xl transition-all ${
                    plan.highlighted ? 'bg-white text-blue-600 hover:bg-blue-50 shadow-lg' : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {plan.cta}
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </Section>

      {/* ═══════════ TESTIMONIALS ═══════════ */}
      <Section className="py-20 lg:py-28 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-yellow-50 border border-yellow-100 mb-4">
              <Star className="w-4 h-4 text-yellow-600" />
              <span className="text-sm font-medium text-yellow-700">Testimonials</span>
            </motion.div>
            <motion.h2 variants={fadeUp} custom={1} className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight">
              Loved by <span className="bg-gradient-to-r from-yellow-600 to-orange-600 bg-clip-text text-transparent">Teams Worldwide</span>
            </motion.h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { quote: 'ZettaSynk transformed how we interact with our Odoo ERP. The AI agent saves our team 15+ hours per week on data entry alone.', name: 'Sarah Chen', role: 'Operations Director', company: 'TechFlow Inc.' },
              { quote: "The sales forecasting is incredibly accurate. We've improved our inventory planning by 40% and reduced stockouts to almost zero.", name: 'Marcus Rivera', role: 'Supply Chain Manager', company: 'Global Trade Co.' },
              { quote: 'Setup took 5 minutes, not 5 months. We connected our Odoo v17 instance and had AI-powered dashboards running the same day.', name: 'Aisha Patel', role: 'CTO', company: 'Nexus Digital' },
            ].map((t, i) => (
              <motion.div key={t.name} variants={fadeUp} custom={i} className="bg-white rounded-2xl p-7 border border-slate-200 shadow-sm hover:shadow-lg transition-shadow duration-300">
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: 5 }).map((_, j) => (
                    <Star key={j} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <p className="text-slate-600 leading-relaxed text-sm">&quot;{t.quote}&quot;</p>
                <div className="mt-6 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                    {t.name.split(' ').map((n) => n[0]).join('')}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{t.name}</p>
                    <p className="text-xs text-slate-500">{t.role}, {t.company}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </Section>

      {/* ═══════════ FAQ ═══════════ */}
      <Section id="faq" className="py-20 lg:py-28">
        <div className="max-w-3xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-16">
            <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-50 border border-green-100 mb-4">
              <MessageSquare className="w-4 h-4 text-green-600" />
              <span className="text-sm font-medium text-green-700">FAQ</span>
            </motion.div>
            <motion.h2 variants={fadeUp} custom={1} className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Frequently Asked Questions
            </motion.h2>
          </div>

          <motion.div variants={fadeUp} custom={2} className="space-y-3">
            <FAQItem q="Which versions of Odoo are supported?" a="ZettaSynk supports Odoo versions 14 through 19 (including saas builds). We connect via the standard XML-RPC API, so any Odoo instance with API access enabled will work — whether it's Odoo.com hosted, on-premise, or Odoo.sh." />
            <FAQItem q="Is my ERP data secure?" a="Absolutely. We use end-to-end encryption (TLS 1.3) for all API communication. Your credentials are stored with AES-256 encryption, and we never store your ERP data permanently — it's fetched in real-time. Role-based access control ensures only authorized team members can access specific modules." />
            <FAQItem q="How does Role-Based Access work?" a="ZettaSynk integrates with Supabase for user provisioning and supports roles mapped to permissions (CRM, Finance, Admin, etc.). Admins can invite users, assign roles, enable SSO (SAML) on Enterprise plans, and review an audit trail of user actions." />
            <FAQItem q="Can the AI agent modify data in my Odoo?" a="Yes — that's what makes ZettaSynk unique. Our AI agent can create, read, update, and delete records across CRM, Sales, Inventory, and HR modules. Every action is logged in an audit trail, and you can configure read-only mode if you prefer." />
            <FAQItem q="How does the sales forecasting work?" a="Our ML models analyze your historical sales data (orders, revenue, seasonality patterns) to generate forecasts. The models continuously learn and improve as more data becomes available. You'll see predictions for revenue, demand, and optimal stock levels." />
            <FAQItem q="Can I connect multiple Odoo instances?" a="Yes! On the Professional and Enterprise plans, you can connect unlimited Odoo instances. This is ideal for companies managing multiple subsidiaries or business units on separate Odoo databases." />
            <FAQItem q="Do I need any technical knowledge to use ZettaSynk?" a="Not at all. The platform is designed for business users. Simply enter your Odoo URL and API key, select your modules, and start chatting with the AI. No coding, no complex configuration." />
          </motion.div>
        </div>
      </Section>

      {/* ═══════════ CTA BANNER ═══════════ */}
      <section className="py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-8 py-16 lg:px-16 lg:py-20 text-center"
          >
            <div className="absolute top-0 left-0 w-64 h-64 bg-white/5 rounded-full -translate-x-1/2 -translate-y-1/2" />
            <div className="absolute bottom-0 right-0 w-80 h-80 bg-white/5 rounded-full translate-x-1/3 translate-y-1/3" />

            <div className="relative z-10">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">
                Ready to Transform Your ERP?
              </h2>
              <p className="mt-4 text-lg text-blue-100 max-w-2xl mx-auto">
                Join hundreds of businesses using AI to get more from their Odoo data. Start your free trial today — no credit card required.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row justify-center gap-4">
                <Link href="/signup" className="inline-flex items-center justify-center gap-2 text-base font-semibold text-blue-600 bg-white hover:bg-blue-50 px-8 py-3.5 rounded-xl shadow-xl transition-all">
                  Get Started Free <ArrowRight className="w-4 h-4" />
                </Link>
                <a href="#pricing" className="inline-flex items-center justify-center gap-2 text-base font-semibold text-white border-2 border-white/30 hover:border-white/60 px-8 py-3.5 rounded-xl transition-all">
                  View Pricing
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════ FOOTER ═══════════ */}
      <footer className="bg-slate-900 text-slate-400 pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 lg:gap-12 pb-12 border-b border-slate-800">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <span className="text-lg font-bold text-white">ZettaSynk</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-500">
                AI-powered ERP intelligence platform. Connect your Odoo, unleash your data.
              </p>
              <div className="flex gap-3 mt-5">
                {['X', 'in', 'GH'].map((l) => (
                  <a key={l} href="#" className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-400 hover:text-white transition-colors">
                    {l}
                  </a>
                ))}
              </div>
            </div>

            {[
              { title: 'Product', links: ['Features', 'Modules', 'Pricing', 'Changelog', 'Roadmap'] },
              { title: 'Resources', links: ['Documentation', 'API Reference', 'Blog', 'Community', 'Status'] },
              { title: 'Company', links: ['About', 'Careers', 'Privacy Policy', 'Terms of Service', 'Contact'] },
            ].map((col) => (
              <div key={col.title}>
                <h4 className="text-sm font-semibold text-white mb-4">{col.title}</h4>
                <ul className="space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link}>
                      <a href="#" className="text-sm text-slate-500 hover:text-slate-300 transition-colors">{link}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-slate-600">© {new Date().getFullYear()} ZettaSynk. All rights reserved.</p>
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              All systems operational
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
