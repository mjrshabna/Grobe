/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  TrendingUp, 
  CheckCircle2, 
  Eye, 
  AlertCircle, 
  ArrowUpRight,
  Clock,
  Package,
  CreditCard,
  ChevronRight,
  PlusCircle,
  Search,
  Filter,
  Bell,
  History,
  FileText,
  X,
  Activity
} from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';
import { collection, onSnapshot, query, orderBy, limit, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, auth } from '../firebase';
import { useSearch } from '../context/SearchContext';
import * as XLSX from 'xlsx';
import { ConfirmDialog, ConfirmDialogType } from '../components/ConfirmDialog';

interface MetricCardProps {
  title: string;
  value: string | number;
  subValue?: string;
  icon: React.ElementType;
  trend?: string;
  isFinancial?: boolean;
  color?: 'primary' | 'secondary' | 'tertiary' | 'error';
}

function MetricCard({ title, value, subValue, icon: Icon, trend, isFinancial, color = 'primary' }: MetricCardProps) {
  const [revealed, setRevealed] = useState(!isFinancial);

  const colorClasses = {
    primary: "border-primary",
    secondary: "border-secondary",
    tertiary: "border-tertiary",
    error: "border-error",
  };

  const iconBgClasses = {
    primary: "bg-primary/10",
    secondary: "bg-secondary/10",
    tertiary: "bg-tertiary/10",
    error: "bg-error/10",
  };

  const iconTextClasses = {
    primary: "text-primary",
    secondary: "text-secondary",
    tertiary: "text-tertiary",
    error: "text-error",
  };

  return (
    <motion.div 
      whileHover={{ y: -4 }}
      className={cn(
        "bg-surface-container-low rounded-xl p-6 transition-all duration-300 relative overflow-hidden",
        isFinancial && "bg-surface-container-lowest border-l-4",
        isFinancial && colorClasses[color]
      )}
    >
      <div className="flex justify-between items-start mb-4">
        <div className={cn("p-2 rounded-lg", iconBgClasses[color])}>
          <Icon className={cn("w-5 h-5", iconTextClasses[color])} />
        </div>
        {trend && (
          <span className={cn("text-xs font-bold px-2 py-1 rounded-full", iconBgClasses[color], iconTextClasses[color])}>
            {trend}
          </span>
        )}
      </div>
      
      <p className="text-sm text-outline font-medium uppercase tracking-wider">{title}</p>
      
      <div className="relative mt-1">
        <h3 className={cn(
          "text-3xl font-headline font-extrabold",
          isFinancial ? "text-primary" : "text-on-surface",
          isFinancial && !revealed && "financial-blur"
        )}>
          {value}
        </h3>
        
        {isFinancial && !revealed && (
          <div className="absolute inset-0 flex items-center justify-start bg-surface-container-lowest/40 backdrop-blur-[2px]">
            <button 
              onClick={() => setRevealed(true)}
              className="bg-primary text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1"
            >
              <Eye className="w-3 h-3" /> Reveal
            </button>
          </div>
        )}
      </div>

      {subValue && (
        <p className="text-[10px] mt-4 text-outline font-medium">{subValue}</p>
      )}
    </motion.div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { searchQuery } = useSearch();
  const [orders, setOrders] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [timelineCategory, setTimelineCategory] = useState('All');
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    type: ConfirmDialogType;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    type: 'alert',
    title: '',
    message: '',
    onConfirm: () => {}
  });

  useEffect(() => {
    const ordersPath = 'orders';
    const inventoryPath = 'inventory';

    const ordersQ = query(collection(db, ordersPath), orderBy('createdAt', 'desc'));
    const inventoryQ = query(collection(db, inventoryPath), orderBy('name', 'asc'));

    const unsubscribeOrders = onSnapshot(ordersQ, (snapshot) => {
      setOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, ordersPath));

    const unsubscribeInventory = onSnapshot(inventoryQ, (snapshot) => {
      setInventory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (error) => handleFirestoreError(error, OperationType.LIST, inventoryPath));

    return () => {
      unsubscribeOrders();
      unsubscribeInventory();
    };
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const matchesSearch = order.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           order.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           order.id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'All' || order.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [orders, searchQuery, statusFilter]);

  const timelineOrders = useMemo(() => {
    return orders
      .filter(o => timelineCategory === 'All' || o.category === timelineCategory)
      .sort((a, b) => {
        if (!a.expectedCompletionDate) return 1;
        if (!b.expectedCompletionDate) return -1;
        return new Date(a.expectedCompletionDate).getTime() - new Date(b.expectedCompletionDate).getTime();
      })
      .slice(0, 6);
  }, [orders, timelineCategory]);

  const handleGenerateInvoice = (order: any) => {
    setConfirmDialog({
      isOpen: true,
      type: 'alert',
      title: 'Invoice Generation',
      message: `Generating invoice for ${order.title}...\nCustomer: ${order.customerName}\nAmount: ${formatCurrency(order.budget)}`,
      onConfirm: () => setConfirmDialog(prev => ({ ...prev, isOpen: false }))
    });
  };

  const handleExportData = () => {
    try {
      const exportData = orders.map(o => ({
        'Order ID': o.id,
        'Project Title': o.title,
        'Customer': o.customerName,
        'Category': o.category,
        'Budget': o.budget,
        'Status': o.status,
        'Progress': `${o.progress || (o.status === 'Completed' ? 100 : 35)}%`,
        'Created At': o.createdAt?.toDate ? o.createdAt.toDate().toLocaleString() : 'N/A'
      }));

      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Orders");
      XLSX.writeFile(wb, `Grobe_Ledger_Export_${new Date().toISOString().split('T')[0]}.xlsx`);

      // Log the action
      addDoc(collection(db, 'audit_logs'), {
        action: 'Data Export',
        details: `Exported ${orders.length} orders to Excel.`,
        createdAt: serverTimestamp(),
        userId: auth.currentUser?.uid
      });
    } catch (error) {
      console.error('Export failed:', error);
      setConfirmDialog({
        isOpen: true,
        type: 'alert',
        title: 'Export Failed',
        message: 'Export failed. Please try again.',
        onConfirm: () => setConfirmDialog(prev => ({ ...prev, isOpen: false }))
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const totalIncome = orders.reduce((sum, o) => sum + (o.budget || 0), 0);
  const totalExpenses = orders.reduce((sum, o) => sum + (o.expenses || 0), 0);
  const totalReceived = orders.reduce((sum, o) => sum + (o.receivedAmount || 0), 0);
  const totalDiscount = orders.reduce((sum, o) => sum + (o.discount || 0), 0);
  
  const profit = totalIncome - totalExpenses;
  const pendingIncome = totalIncome - totalDiscount - totalReceived;

  const lowStockCount = inventory.filter((i: any) => i.quantity >= 0 && i.quantity < 3).length;
  const completedOrders = orders.filter(o => o.status === 'Completed').length;
  const pendingOrders = orders.length - completedOrders;

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-headline font-black text-on-surface tracking-tight">Executive Summary</h1>
          <p className="text-on-surface-variant font-medium text-sm md:text-base">Real-time oversight for Grobe Technologies projects.</p>
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          <button 
            onClick={handleExportData}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-surface-container-low text-primary font-semibold text-sm hover:bg-surface-container transition-colors"
          >
            <Package className="w-4 h-4" />
            Export
          </button>
          <button 
            onClick={() => navigate('/orders')}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-primary text-on-primary font-semibold text-sm hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
          >
            <PlusCircle className="w-4 h-4" />
            New Project
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-surface-container-low p-4 rounded-2xl border border-outline-variant/10">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-outline" />
          <span className="text-xs font-black text-outline uppercase tracking-widest">Filter Pipeline:</span>
        </div>
        <div className="flex gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
          {['All', 'Pending', 'In Progress', 'Completed'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={cn(
                "px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap",
                statusFilter === status 
                  ? "bg-primary text-on-primary" 
                  : "bg-surface-container-high text-outline hover:bg-surface-container"
              )}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
        <MetricCard 
          title="Total Projects" 
          value={orders.length.toString()} 
          icon={Package} 
          trend="+12%" 
          subValue="Active in pipeline" 
        />
        <MetricCard 
          title="Completed vs Pending" 
          value={`${completedOrders} / ${pendingOrders}`} 
          icon={CheckCircle2} 
          color="secondary"
          subValue="Real-time status tracking" 
        />
        <MetricCard 
          title="Total Income" 
          value={formatCurrency(totalIncome)} 
          icon={CreditCard} 
          isFinancial 
          subValue="Billed value" 
        />
        <MetricCard 
          title="Net Profit" 
          value={formatCurrency(profit)} 
          icon={TrendingUp} 
          isFinancial
          color="secondary"
          subValue="Income - Expenses" 
        />
        <MetricCard 
          title="Pending Income" 
          value={formatCurrency(pendingIncome)} 
          icon={CreditCard} 
          isFinancial
          color="tertiary"
          subValue="Uncollected balance" 
        />
        <MetricCard 
          title="Stock Alerts" 
          value={String(lowStockCount).padStart(2, '0')} 
          icon={AlertCircle} 
          color="error"
          subValue="Requires immediate attention" 
        />
      </div>

      {/* Timeline Section */}
      <div className="bg-surface-container-low rounded-2xl p-6 shadow-sm border border-outline-variant/10">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h3 className="text-xl font-headline font-black text-primary">Project Timeline</h3>
            <p className="text-outline text-xs font-medium">Sorted by expected completion date</p>
          </div>
          <div className="flex p-1 bg-surface-container-high rounded-full overflow-x-auto no-scrollbar">
            {['All', 'College Projects', 'Product Development', 'PCB Fabrication', '3D Printing'].map((cat) => (
              <button
                key={cat}
                onClick={() => setTimelineCategory(cat)}
                className={cn(
                  "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap",
                  timelineCategory === cat ? "bg-primary text-on-primary shadow-md" : "text-outline hover:text-primary"
                )}
              >
                {cat === 'All' ? 'All Repositories' : cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {timelineOrders.map((order) => {
            const isCritical = order.status === 'Critical' || (order.progress < 30 && order.status !== 'Completed');
            return (
              <motion.div 
                key={order.id}
                whileHover={{ y: -4 }}
                onClick={() => navigate('/orders')}
                className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/10 group cursor-pointer relative overflow-hidden"
              >
                {isCritical && (
                  <div className="absolute top-0 right-0 bg-error text-on-error text-[8px] font-black px-2 py-1 rounded-bl-lg uppercase tracking-tighter animate-pulse">
                    Critical Path
                  </div>
                )}
                <div className="flex justify-between items-start mb-4">
                  <span className="text-[10px] font-black text-primary uppercase tracking-widest">{order.category}</span>
                  <Clock className="w-4 h-4 text-outline group-hover:text-primary transition-colors" />
                </div>
                <h4 className="font-bold text-on-surface group-hover:text-primary transition-colors line-clamp-1">{order.title}</h4>
                <p className="text-[10px] text-outline mt-1">Due: {order.expectedCompletionDate || 'TBD'}</p>
                
                <div className="mt-6 space-y-2">
                  <div className="flex justify-between items-end">
                    <span className="text-[10px] font-bold text-outline">Completion</span>
                    <span className="text-xs font-black text-primary">{order.progress || (order.status === 'Completed' ? 100 : 35)}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                    <div 
                      className={cn("h-full transition-all duration-1000", isCritical ? "bg-error" : "bg-primary")} 
                      style={{ width: `${order.progress || (order.status === 'Completed' ? 100 : 35)}%` }}
                    ></div>
                  </div>
                </div>
              </motion.div>
            );
          })}
          {timelineOrders.length === 0 && (
            <div className="col-span-full py-12 text-center text-outline italic border-2 border-dashed border-outline-variant/20 rounded-xl">
              No upcoming projects found in this repository.
            </div>
          )}
        </div>
      </div>

      {/* Active Delivery Pipeline Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Active Delivery Pipeline */}
        <div className="lg:col-span-2 bg-surface-container-low rounded-xl p-1 overflow-hidden shadow-sm">
          <div className="bg-surface-container-lowest p-6 rounded-t-xl flex justify-between items-center">
            <h4 className="font-headline font-bold text-lg text-primary">Active Delivery Pipeline</h4>
            <div className="flex p-1 bg-surface-container-low rounded-full">
              <button className="px-4 py-1.5 rounded-full bg-primary text-white text-xs font-bold">All</button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-[10px] uppercase tracking-widest text-outline bg-surface-container-low">
                  <th className="px-6 py-4 font-bold">Project Identity</th>
                  <th className="px-6 py-4 font-bold">Status</th>
                  <th className="px-6 py-4 font-bold">Budget</th>
                  <th className="px-6 py-4 font-bold">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-surface-container-lowest transition-colors group cursor-pointer">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className={cn("w-8 h-8 rounded flex items-center justify-center font-bold bg-primary/10 text-primary")}>
                          {order.title[0]}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-on-surface">{order.title}</p>
                          <p className="text-[10px] text-outline">{order.id}</p>
                        </div>
                      </div>
                    </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "w-2 h-2 rounded-full",
                        order.status === 'Completed' ? "bg-secondary" : 
                        order.status === 'In Progress' ? "bg-primary" : "bg-outline"
                      )}></span>
                      <span className="text-xs font-medium text-on-surface">{order.status}</span>
                    </div>
                  </td>
                    <td className="px-6 py-5">
                      <p className="text-xs font-bold text-on-surface">
                        {formatCurrency(order.budget)}
                      </p>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 flex-1 min-w-[100px]">
                          <div className="w-full h-1.5 bg-outline-variant/30 rounded-full overflow-hidden">
                            <div className="h-full bg-primary" style={{ width: `${order.progress || (order.status === 'Completed' ? 100 : 35)}%` }}></div>
                          </div>
                          <span className="text-[10px] font-bold text-primary whitespace-nowrap">{order.progress || (order.status === 'Completed' ? 100 : 35)}%</span>
                        </div>
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleGenerateInvoice(order); }}
                          className="p-2 text-outline hover:text-primary opacity-0 group-hover:opacity-100 transition-all"
                          title="Generate Invoice"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-6 py-10 text-center text-outline italic">No matching orders in the pipeline.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Logistics */}
        <div className="space-y-6">
          <div className="bg-surface-container-low rounded-xl p-6 shadow-sm">
            <h4 className="font-headline font-bold text-primary mb-4 flex items-center justify-between">
              Recent Logistics
              <ChevronRight className="w-5 h-5" />
            </h4>
            <div className="space-y-4">
              {orders.slice(0, 2).map((order, i) => (
                <div key={order.id} className={cn("flex gap-4 p-3 bg-surface-container-lowest rounded-lg border-l-2 border-primary")}>
                  <div className={cn("w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center bg-primary/5")}>
                    <Package className={cn("w-4 h-4 text-primary")} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-on-surface">Project Update: {order.title}</p>
                    <p className="text-[10px] text-outline">Status changed to {order.status}</p>
                    <p className="text-[9px] text-outline-variant mt-1">Just now</p>
                  </div>
                </div>
              ))}
              {inventory.filter(i => i.quantity < 5).slice(0, 1).map((item) => (
                <div key={item.id} className={cn("flex gap-4 p-3 bg-surface-container-lowest rounded-lg border-l-2 border-error")}>
                  <div className={cn("w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center bg-error/5")}>
                    <AlertCircle className={cn("w-4 h-4 text-error")} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-on-surface">Supply Chain Alert</p>
                    <p className="text-[10px] text-outline">Low stock for {item.name}</p>
                    <p className="text-[9px] text-outline-variant mt-1">Immediate attention required</p>
                  </div>
                </div>
              ))}
              {orders.length === 0 && inventory.length === 0 && (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="w-12 h-12 bg-surface-container-high rounded-full flex items-center justify-center mb-3">
                    <Activity className="w-6 h-6 text-outline" />
                  </div>
                  <p className="text-sm font-bold text-on-surface">No recent activity</p>
                  <p className="text-xs text-outline mt-1">Updates will appear here once you create orders or add inventory.</p>
                </div>
              )}
            </div>
          </div>

          {/* Visual Card */}
          <div className="relative h-40 rounded-xl overflow-hidden shadow-lg group">
            <img 
              src="https://picsum.photos/seed/skyscraper/400/300" 
              alt="Outlook" 
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-primary/90 to-transparent p-6 flex flex-col justify-end">
              <p className="text-[10px] font-bold text-white/70 uppercase tracking-widest">Architectural Vision</p>
              <h5 className="text-white font-headline font-extrabold text-lg">Next Quarter Outlook</h5>
            </div>
          </div>
        </div>
      </div>

      {/* FAB */}
      <button 
        onClick={() => navigate('/orders')}
        className="fixed bottom-8 right-8 flex items-center gap-3 px-6 py-4 bg-primary text-white rounded-full shadow-2xl shadow-primary/40 hover:translate-y-[-4px] active:scale-95 transition-all z-50"
      >
        <PlusCircle className="w-5 h-5" />
        <span className="font-headline font-bold text-sm tracking-tight">Create New Order</span>
      </button>

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        type={confirmDialog.type}
        title={confirmDialog.title}
        message={confirmDialog.message}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
