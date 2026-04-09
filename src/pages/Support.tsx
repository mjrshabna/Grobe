/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  LifeBuoy, 
  MessageSquare, 
  BookOpen, 
  Mail, 
  Phone, 
  Globe,
  CheckCircle2,
  ChevronRight
} from 'lucide-react';
import { motion } from 'framer-motion';

export default function Support() {
  const supportCategories = [
    {
      icon: MessageSquare,
      title: "Live Engineering Support",
      description: "Chat with our technical team for real-time troubleshooting and architectural guidance.",
      action: "Start Live Chat",
      color: "text-primary",
      bg: "bg-primary/5"
    },
    {
      icon: BookOpen,
      title: "Knowledge Base",
      description: "Comprehensive documentation for hardware integration, PCB design, and software protocols.",
      action: "Browse Docs",
      color: "text-secondary",
      bg: "bg-secondary/5"
    },
    {
      icon: Mail,
      title: "Email Support",
      description: "Send us detailed queries regarding project management or system configuration.",
      action: "Send Email",
      color: "text-tertiary",
      bg: "bg-tertiary/5"
    }
  ];

  return (
    <div className="space-y-10 max-w-5xl mx-auto">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="inline-flex p-3 bg-primary/10 rounded-2xl text-primary mb-2">
          <LifeBuoy className="w-8 h-8" />
        </div>
        <h2 className="text-4xl font-headline font-black text-on-surface tracking-tight">Grobe Support Center</h2>
        <p className="text-outline font-medium max-w-2xl mx-auto">
          Empowering your innovation journey with dedicated technical assistance and comprehensive resources.
        </p>
      </div>

      {/* Categories */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {supportCategories.map((cat, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-surface-container-low p-8 rounded-3xl border border-outline-variant/10 hover:border-primary/20 transition-all group"
          >
            <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mb-6 transition-transform group-hover:scale-110", cat.bg, cat.color)}>
              <cat.icon className="w-6 h-6" />
            </div>
            <h4 className="text-xl font-headline font-bold text-on-surface mb-3">{cat.title}</h4>
            <p className="text-sm text-outline font-medium leading-relaxed mb-6">{cat.description}</p>
            <button className={cn("text-sm font-black uppercase tracking-widest flex items-center gap-2 group-hover:gap-3 transition-all", cat.color)}>
              {cat.action}
              <ChevronRight className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </div>

      {/* FAQ / Quick Links */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-10">
        <div className="bg-surface-container-low p-8 rounded-3xl border border-outline-variant/10">
          <h3 className="text-xl font-headline font-black text-on-surface mb-6">Frequently Asked Questions</h3>
          <div className="space-y-6">
            {[
              { q: "How do I export my ledger data?", a: "You can export all order and inventory data to Excel directly from the Dashboard using the 'Export Ledger' button." },
              { q: "Can I customize the PDF invoice template?", a: "Currently, templates are standardized for Grobe Technologies. Contact support for custom branding requests." },
              { q: "How are low stock alerts calculated?", a: "Alerts are automatically triggered when any component quantity falls below 3 units in the Master Inventory." }
            ].map((faq, i) => (
              <div key={i} className="space-y-2">
                <p className="font-bold text-primary text-sm">Q: {faq.q}</p>
                <p className="text-sm text-outline font-medium">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-primary rounded-3xl p-8 text-on-primary shadow-xl shadow-primary/20 flex flex-col justify-between">
          <div>
            <h3 className="text-xl font-headline font-black mb-4">Direct Contact</h3>
            <p className="text-on-primary/80 text-sm leading-relaxed mb-8">
              For urgent architectural emergencies or critical system failures, use our direct lines.
            </p>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest opacity-70">Hotline</p>
                  <p className="font-bold">+91 800 555 0123</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest opacity-70">Global HQ</p>
                  <p className="font-bold">Kochi, Kerala</p>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t border-white/10">
            <p className="text-xs font-medium opacity-80 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Average response time: &lt; 2 hours
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper for cn (since it's not imported in this snippet but used)
function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
