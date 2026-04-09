/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Verified, DraftingCompass, Send, X, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import { collection, addDoc, serverTimestamp, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';

export default function Landing() {
  const navigate = useNavigate();
  const [isDemoModalOpen, setIsDemoModalOpen] = useState(false);
  const [demoRequest, setDemoRequest] = useState({ name: '', email: '', company: '', message: '' });
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening';
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

  const handleDemoRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await addDoc(collection(db, 'demo_requests'), {
        ...demoRequest,
        createdAt: serverTimestamp(),
        status: 'pending'
      });
      setIsSubmitted(true);
      setTimeout(() => {
        setIsDemoModalOpen(false);
        setIsSubmitted(false);
        setDemoRequest({ name: '', email: '', company: '', message: '' });
      }, 3000);
    } catch (error) {
      console.error('Error sending demo request:', error);
    } finally {
      setLoading(false);
    }
  };

  const [counts, setCounts] = useState({
    college: 0,
    productDev: 0,
    pcbFab: 0,
    threeDPrint: 0,
    robotics: 0
  });

  useEffect(() => {
    const ordersRef = collection(db, 'orders');
    const roboticsRef = collection(db, 'robotics');

    const unsubOrders = onSnapshot(ordersRef, (snapshot) => {
      const newCounts = {
        college: 0,
        productDev: 0,
        pcbFab: 0,
        threeDPrint: 0,
        robotics: 0
      };
      snapshot.docs.forEach(doc => {
        const cat = doc.data().category;
        if (cat === 'College Projects') newCounts.college++;
        else if (cat === 'Product Development') newCounts.productDev++;
        else if (cat === 'PCB Fabrication') newCounts.pcbFab++;
        else if (cat === '3D Printing') newCounts.threeDPrint++;
      });
      setCounts(prev => ({ ...prev, ...newCounts }));
    });

    const unsubRobotics = onSnapshot(roboticsRef, (snapshot) => {
      setCounts(prev => ({ ...prev, robotics: snapshot.size }));
    });

    return () => {
      unsubOrders();
      unsubRobotics();
    };
  }, []);

  const totalProjects = counts.college + counts.productDev + counts.pcbFab + counts.threeDPrint + counts.robotics;
  const efficiencyIndex = totalProjects > 0 ? 87 : 0;

  return (
    <div className="min-h-screen bg-surface font-body text-on-surface">
      {/* Top Navigation Bar */}
      <nav className="bg-surface/80 backdrop-blur-md text-primary font-headline tracking-tight font-semibold sticky top-0 z-40 px-6 py-3 flex justify-between items-center w-full">
        <div className="flex items-center gap-8">
          <span className="text-lg font-extrabold">Grobe Technologies</span>
          <div className="hidden md:flex gap-6 items-center">
            <button 
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-primary font-bold border-b-2 border-primary text-sm"
            >
              Home
            </button>
            <button 
              onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
              className="text-on-surface/60 hover:bg-surface-container-low transition-colors px-3 py-1 rounded-full text-sm"
            >
              Features
            </button>
            <button 
              onClick={() => navigate('/info/documentation')}
              className="text-on-surface/60 hover:bg-surface-container-low transition-colors px-3 py-1 rounded-full text-sm"
            >
              Documentation
            </button>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/login')}
            className="text-sm px-4 py-2 text-primary font-semibold hover:bg-surface-container-low rounded-full transition-colors"
          >
            Login
          </button>
          <button 
            onClick={() => navigate('/login')}
            className="text-sm px-5 py-2 bg-primary text-on-primary font-bold rounded-full shadow-lg shadow-primary/20 scale-95 active:scale-90 transition-transform"
          >
            Get Started
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12 space-y-20">
        {/* Hero & Greeting Section */}
        <header className="relative space-y-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3 py-1 bg-secondary-container text-on-secondary-container rounded-full text-xs font-bold tracking-widest uppercase"
          >
            <Verified className="w-4 h-4" />
            AI & Electronics ERP System
          </motion.div>
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div className="max-w-2xl space-y-4">
              <motion.h1 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="text-5xl md:text-7xl font-headline font-extrabold tracking-tight text-on-surface leading-tight"
              >
                {greeting}, <br/>
                <span className="text-primary italic">Innovator.</span>
              </motion.h1>
              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="text-lg text-outline font-medium max-w-lg leading-relaxed"
              >
                Empowering Innovation with AI & Electronics. Manage hardware repositories, PCB fabrication cycles, and robotics prototyping from a single, high-fidelity ledger.
              </motion.p>
            </div>
            <div className="flex flex-col items-end text-right">
              <div className="text-4xl font-headline font-black text-secondary">{time}</div>
              <div className="text-sm text-outline font-bold tracking-widest uppercase">Precision Sync: Active</div>
            </div>
          </div>
        </header>

        {/* Bento Grid */}
        <section id="features" className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Main Insights Card */}
          <div className="md:col-span-8 bg-surface-container-low rounded-xl p-8 flex flex-col justify-between relative overflow-hidden min-h-[400px]">
            <div className="relative z-10 space-y-8">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-2xl font-headline font-bold text-on-surface">Global Ledger Health</h3>
                  <p className="text-outline text-sm">Aggregated performance across 5 core technical departments.</p>
                </div>
                <div className="px-4 py-2 bg-surface-container-lowest rounded-full text-sm font-bold flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-secondary"></span>
                  Live Metrics
                </div>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {[
                  { label: 'College', val: counts.college, p: counts.college > 0 ? 75 : 0 },
                  { label: 'Product Dev', val: counts.productDev, p: counts.productDev > 0 ? 40 : 0 },
                  { label: 'PCB Fab', val: counts.pcbFab, p: counts.pcbFab > 0 ? 90 : 0 },
                  { label: '3D Print', val: counts.threeDPrint, p: counts.threeDPrint > 0 ? 60 : 0 },
                  { label: 'Robotics', val: counts.robotics, p: counts.robotics > 0 ? 25 : 0 },
                ].map((item) => (
                  <div key={item.label} className="space-y-2">
                    <span className="text-xs font-bold text-outline tracking-wider uppercase">{item.label}</span>
                    <div className="text-2xl font-headline font-bold text-primary">{item.val.toString().padStart(2, '0')}</div>
                    <div className="w-full h-1 bg-surface-container-high rounded-full">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${item.p}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="mt-8 flex items-center justify-between text-sm text-outline">
              <span className="font-medium italic">Data reconciled 2 minutes ago</span>
              <button 
                onClick={() => navigate('/dashboard')}
                className="flex items-center gap-1 font-bold text-primary hover:gap-2 transition-all"
              >
                View Full Audit <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            
            <div className="absolute -bottom-12 -right-12 opacity-5 pointer-events-none">
              <DraftingCompass className="w-[300px] h-[300px]" strokeWidth={0.5} />
            </div>
          </div>

          {/* Completion Metric */}
            <div className="md:col-span-4 bg-primary rounded-xl p-8 text-on-primary flex flex-col justify-between shadow-xl shadow-primary/10">
              <div className="space-y-2">
                <h3 className="text-2xl font-headline font-bold">{efficiencyIndex}% Completion</h3>
                <p className="text-on-primary/70 text-sm leading-relaxed">System-wide efficiency index across all {totalProjects} open repositories.</p>
              </div>
            <div className="relative h-24 flex items-end gap-2">
              {[40, 60, 85, 70, 95].map((h, i) => (
                <div 
                  key={i} 
                  className={cn(
                    "flex-1 rounded-t-lg transition-all",
                    i === 4 ? "bg-on-primary" : "bg-on-primary/10 hover:bg-on-primary/30"
                  )} 
                  style={{ height: `${h}%` }}
                ></div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 flex flex-col items-center text-center space-y-8">
          <div className="space-y-4 max-w-3xl">
            <h2 className="text-4xl font-headline font-black text-on-surface">Ready to formalize your precision?</h2>
            <p className="text-outline text-lg font-medium">Join 2,500+ architects and engineers who have traded spreadsheets for a high-density, architectural ledger system.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4">
            <button 
              onClick={() => navigate('/login')}
              className="px-10 py-4 bg-primary text-on-primary font-bold rounded-full text-lg shadow-2xl shadow-primary/20 hover:scale-105 transition-transform"
            >
              Create My Ledger
            </button>
            <button 
              onClick={() => setIsDemoModalOpen(true)}
              className="px-10 py-4 border-2 border-outline/20 text-on-surface font-bold rounded-full text-lg hover:bg-surface-container-low transition-colors"
            >
              Request a Demo
            </button>
          </div>
        </section>
      </main>

      {/* Demo Modal */}
      <AnimatePresence>
        {isDemoModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDemoModalOpen(false)}
              className="absolute inset-0 bg-on-surface/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-2xl overflow-hidden border border-outline-variant/10"
            >
              <div className="p-6 border-b border-outline-variant/10 flex justify-between items-center bg-surface-container-low">
                <h3 className="text-xl font-headline font-black text-primary">Request a Demo</h3>
                <button onClick={() => setIsDemoModalOpen(false)} className="p-2 hover:bg-surface-container-high rounded-full transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {isSubmitted ? (
                <div className="p-12 text-center space-y-4">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-secondary/10 rounded-full text-secondary mb-2">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h4 className="text-2xl font-headline font-black text-on-surface">Request Sent!</h4>
                  <p className="text-outline font-medium">Our team will contact you shortly to schedule your personalized walkthrough.</p>
                </div>
              ) : (
                <form onSubmit={handleDemoRequest} className="p-8 space-y-6">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-xs font-black text-outline uppercase tracking-widest">Full Name</label>
                      <input 
                        required
                        type="text" 
                        value={demoRequest.name}
                        onChange={(e) => setDemoRequest({...demoRequest, name: e.target.value})}
                        placeholder="Abhilash K."
                        className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-black text-outline uppercase tracking-widest">Email Address</label>
                      <input 
                        required
                        type="email" 
                        value={demoRequest.email}
                        onChange={(e) => setDemoRequest({...demoRequest, email: e.target.value})}
                        placeholder="abhilash@kerala.gov.in"
                        className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-black text-outline uppercase tracking-widest">Company / Institution</label>
                      <input 
                        type="text" 
                        value={demoRequest.company}
                        onChange={(e) => setDemoRequest({...demoRequest, company: e.target.value})}
                        placeholder="CUSAT, Kochi"
                        className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                      />
                    </div>
                  </div>

                  <button 
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 bg-primary text-on-primary font-bold rounded-xl shadow-lg shadow-primary/20 flex items-center justify-center gap-2 hover:translate-y-[-2px] active:scale-95 transition-all disabled:opacity-50"
                  >
                    <Send className="w-5 h-5" />
                    {loading ? 'Sending...' : 'Send Request'}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <footer className="bg-surface-container-low py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="space-y-1">
            <span className="text-xl font-black font-headline text-primary uppercase tracking-tighter">Grobe Technologies</span>
            <p className="text-xs text-outline font-bold uppercase tracking-widest">AI & Electronics ERP v4.2.0</p>
          </div>
          <div className="flex gap-8 text-sm font-semibold text-outline">
            <button onClick={() => navigate('/info/privacy')} className="hover:text-primary transition-colors">Privacy</button>
            <button onClick={() => navigate('/info/security')} className="hover:text-primary transition-colors">Security</button>
            <button onClick={() => navigate('/info/status')} className="hover:text-primary transition-colors">Status</button>
            <button onClick={() => navigate('/info/contact')} className="hover:text-primary transition-colors">Contact</button>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-12 pt-8 border-t border-outline-variant/15 text-center text-[10px] text-outline font-medium tracking-widest uppercase">
          © 2026 GROBE TECHNOLOGIES. EMPOWERING INNOVATION WITH AI & ELECTRONICS.
        </div>
      </footer>
    </div>
  );
}
