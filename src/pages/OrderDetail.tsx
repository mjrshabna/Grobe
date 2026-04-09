/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { 
  ChevronLeft, 
  FileText, 
  Share2, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  Tag,
  User,
  MapPin,
  Phone,
  Calendar,
  DollarSign,
  TrendingUp,
  Package
} from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';
import { motion } from 'framer-motion';
import { generateInvoicePDF, generateProgressPDF } from '../lib/pdfUtils';

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    const unsubscribe = onSnapshot(doc(db, 'orders', id), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        let color = 'text-primary';
        switch(data.status?.toLowerCase()) {
          case 'verified':
          case 'completed':
            color = 'text-secondary';
            break;
          case 'critical':
          case 'audit req.':
            color = 'text-error';
            break;
          case 'assembly':
          case 'in progress':
            color = 'text-tertiary';
            break;
        }
        setOrder({ id: docSnap.id, ...data, color });
      } else {
        setOrder(null);
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `orders/${id}`);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-surface flex flex-col items-center justify-center p-6 text-center">
        <AlertCircle className="w-16 h-16 text-error mb-4" />
        <h2 className="text-2xl font-headline font-black text-on-surface">Order Not Found</h2>
        <p className="text-outline mt-2 mb-6">The architectural record you are looking for does not exist or has been purged.</p>
        <button 
          onClick={() => navigate('/orders')}
          className="px-8 py-3 bg-primary text-on-primary rounded-full font-bold shadow-lg"
        >
          Back to Ledger
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <button 
          onClick={() => navigate('/orders')}
          className="flex items-center gap-2 text-outline hover:text-primary transition-colors font-bold"
        >
          <ChevronLeft className="w-5 h-5" />
          Back to Ledger
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-surface-container-low p-8 rounded-3xl shadow-sm border border-outline-variant/10">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <span className={cn("px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-primary/10", order.color)}>
                    {order.status}
                  </span>
                  <h1 className="text-3xl md:text-4xl font-headline font-black text-on-surface mt-4">{order.title}</h1>
                  <p className="text-outline font-mono mt-2">Order ID: {order.id}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-black text-outline uppercase tracking-widest">Expected Completion</p>
                  <p className="text-lg font-bold text-on-surface">{order.expectedCompletionDate}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 py-8 border-y border-outline-variant/10">
                <div>
                  <p className="text-[10px] font-black text-outline uppercase tracking-widest mb-1">Customer</p>
                  <p className="font-bold text-on-surface">{order.customerName}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-outline uppercase tracking-widest mb-1">Category</p>
                  <p className="font-bold text-on-surface">{order.category}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-outline uppercase tracking-widest mb-1">Location</p>
                  <p className="font-bold text-on-surface">{order.place || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-outline uppercase tracking-widest mb-1">Contact</p>
                  <p className="font-bold text-on-surface">{order.contact || 'N/A'}</p>
                </div>
              </div>

              <div className="pt-8 space-y-6">
                <h3 className="text-xl font-headline font-black text-primary">Project Milestones</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {order.milestones?.map((m: any, i: number) => (
                    <div key={i} className="p-4 rounded-2xl bg-surface-container border border-outline-variant/5">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-bold text-on-surface">{m.title}</span>
                        {m.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-secondary" />
                        ) : (
                          <Clock className="w-5 h-5 text-outline/30" />
                        )}
                      </div>
                      <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
                        <div className={cn("h-full transition-all duration-500", m.completed ? "bg-secondary" : "bg-outline/20")} style={{ width: `${m.weight}%` }}></div>
                      </div>
                      <p className="text-[10px] font-bold text-outline mt-2 text-right">{m.weight}% Weight</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-surface-container-low p-8 rounded-3xl shadow-sm border border-outline-variant/10">
              <h3 className="text-xl font-headline font-black text-primary mb-6">Component Registry</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-[10px] font-black text-outline uppercase tracking-widest border-b border-outline-variant/10">
                      <th className="px-4 py-3">Component</th>
                      <th className="px-4 py-3">Source</th>
                      <th className="px-4 py-3 text-center">Qty</th>
                      <th className="px-4 py-3 text-right">Rate</th>
                      <th className="px-4 py-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/10">
                    {order.components?.map((comp: any, idx: number) => (
                      <tr key={idx} className="text-sm">
                        <td className="px-4 py-4 font-bold text-on-surface">{comp.name}</td>
                        <td className="px-4 py-4 text-outline">{comp.source}</td>
                        <td className="px-4 py-4 text-center font-bold">{comp.quantity}</td>
                        <td className="px-4 py-4 text-right font-medium">{formatCurrency(comp.rate)}</td>
                        <td className="px-4 py-4 text-center">
                          <span className={cn(
                            "px-2 py-1 rounded-full text-[10px] font-bold",
                            comp.status === 'Delivered' ? "bg-secondary/10 text-secondary" : "bg-primary/10 text-primary"
                          )}>
                            {comp.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {(!order.components || order.components.length === 0) && (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-outline italic">No components registered for this order.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="space-y-8">
            <div className="bg-primary rounded-3xl p-8 text-on-primary shadow-xl shadow-primary/20">
              <h3 className="text-xl font-headline font-black mb-6">Financial Summary</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-on-primary/70 font-medium">Gross Budget</span>
                  <span className="text-xl font-black">{formatCurrency(order.budget)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-on-primary/70 font-medium">Discount</span>
                  <span className="text-lg font-bold">-{formatCurrency(order.discount || 0)}</span>
                </div>
                <div className="pt-4 border-t border-white/10 flex justify-between items-center">
                  <span className="font-bold">Net Payable</span>
                  <span className="text-2xl font-black">{formatCurrency(order.budget - (order.discount || 0))}</span>
                </div>
                <div className="pt-6 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-on-primary/70">Received</span>
                    <span className="font-bold">{formatCurrency(order.receivedAmount || 0)}</span>
                  </div>
                  <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
                    <div className="h-full bg-white" style={{ width: `${((order.receivedAmount || 0) / (order.budget - (order.discount || 0))) * 100}%` }}></div>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-on-primary/70">Balance</span>
                    <span className="font-bold">{formatCurrency(order.budget - (order.discount || 0) - (order.receivedAmount || 0))}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-surface-container-low p-8 rounded-3xl shadow-sm border border-outline-variant/10">
              <h3 className="text-lg font-headline font-black text-on-surface mb-6">Action Center</h3>
              <div className="space-y-3">
                <button 
                  onClick={() => generateInvoicePDF(order)}
                  className="w-full py-4 bg-surface-container-high rounded-2xl font-bold text-primary flex items-center justify-center gap-2 hover:bg-primary hover:text-white transition-all"
                >
                  <FileText className="w-5 h-5" />
                  Download Invoice
                </button>
                <button 
                  onClick={() => generateProgressPDF(order)}
                  className="w-full py-4 bg-surface-container-high rounded-2xl font-bold text-secondary flex items-center justify-center gap-2 hover:bg-secondary hover:text-white transition-all"
                >
                  <Share2 className="w-5 h-5" />
                  Share Progress
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
