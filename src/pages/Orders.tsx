/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  Filter, 
  Plus, 
  Wallet, 
  TrendingUp, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  ExternalLink,
  Share2,
  FileText,
  X,
  Save,
  User,
  MapPin,
  Phone,
  Tag,
  DollarSign,
  Calendar,
  Trash2,
  Edit3,
  Loader2,
  Package
} from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';
import { collection, onSnapshot, query, orderBy, addDoc, serverTimestamp, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, auth } from '../firebase';
import { AnimatePresence } from 'framer-motion';
import { useSearch } from '../context/SearchContext';
import { generateInvoicePDF, generateProgressPDF } from '../lib/pdfUtils';
import { ConfirmDialog, ConfirmDialogType } from '../components/ConfirmDialog';

interface OrderComponent {
  name: string;
  source: string;
  rate: number;
  quantity: number;
  amount: number;
  status: 'Ordered' | 'Delivered';
}

interface Milestone {
  title: string;
  weight: number;
  completed: boolean;
}

interface Order {
  id: string; // Firestore Document ID
  customId: string; // Generated ID (e.g., CP01090426)
  title: string;
  customerName: string;
  place: string;
  contact: string;
  category: string;
  budget: number;
  discount: number;
  receivedAmount: number;
  expenses: number;
  status: string;
  expectedCompletionDate: string;
  actualCompletionDate?: string;
  startedDate: any;
  createdAt: any;
  createdBy: string;
  components: OrderComponent[];
  milestones: Milestone[];
  color?: string;
  icon?: any;
}

export default function Orders() {
  const { searchQuery } = useSearch();
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [activeDetailTab, setActiveDetailTab] = useState('General');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [isComponentModalOpen, setIsComponentModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [editingComponentIndex, setEditingComponentIndex] = useState<number | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    type: ConfirmDialogType;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    type: 'confirm',
    title: '',
    message: '',
    onConfirm: () => {}
  });
  const [componentForm, setComponentForm] = useState<OrderComponent>({
    name: '',
    source: 'Inventory',
    rate: 0,
    quantity: 1,
    amount: 0,
    status: 'Ordered'
  });

  const handleToggleMilestone = async (orderId: string, milestoneIndex: number) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    const newMilestones = [...(order.milestones || [])];
    const oldStatus = newMilestones[milestoneIndex].completed;
    newMilestones[milestoneIndex].completed = !newMilestones[milestoneIndex].completed;

    try {
      await updateDoc(doc(db, 'orders', orderId), { milestones: newMilestones });
      
      // Log the action
      await addDoc(collection(db, 'audit_logs'), {
        action: 'Milestone Update',
        details: `Order ${orderId}: Milestone "${newMilestones[milestoneIndex].title}" changed from ${oldStatus ? 'Completed' : 'Pending'} to ${!oldStatus ? 'Completed' : 'Pending'}`,
        createdAt: serverTimestamp(),
        userId: auth.currentUser?.uid
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'orders');
    }
  };
  const [newOrder, setNewOrder] = useState({
    title: '',
    customerName: '',
    place: '',
    contact: '',
    category: 'College Projects',
    budget: 0,
    discount: 0,
    receivedAmount: 0,
    expenses: 0,
    status: 'Pending',
    expectedCompletionDate: '',
  });

  const generateOrderId = (category: string, orders: Order[]) => {
    const prefixes: Record<string, string> = {
      'College Projects': 'CP',
      'Product Development': 'PD',
      'PCB Fabrication': 'PC',
      '3D Printing': 'TD',
      'Robotics Course': 'RC'
    };
    const prefix = prefixes[category] || 'OR';
    const now = new Date();
    const dateStr = `${now.getDate().toString().padStart(2, '0')}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getFullYear().toString().slice(-2)}`;
    
    // Simple sequence for now, could be improved by checking DB
    const count = orders.filter(o => o.customId?.startsWith(prefix)).length + 1;
    const seq = count.toString().padStart(2, '0');
    
    return `${prefix}${seq}${dateStr}`;
  };

  useEffect(() => {
    const path = 'orders';
    const q = query(collection(db, path), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ordersData = snapshot.docs.map(doc => {
        const data = doc.data();
        // Map status to UI properties
        let color = 'text-primary';
        let icon = Clock;
        
        switch(data.status?.toLowerCase()) {
          case 'verified':
          case 'completed':
            color = 'text-secondary';
            icon = CheckCircle2;
            break;
          case 'critical':
          case 'audit req.':
            color = 'text-error';
            icon = AlertCircle;
            break;
          case 'assembly':
          case 'in progress':
            color = 'text-tertiary';
            icon = Clock;
            break;
        }

        return {
          ...data,
          id: doc.id,
          customId: data.id,
          color,
          icon
        } as Order;
      });
      
      setOrders(ordersData);
      if (ordersData.length > 0 && !selectedOrderId) {
        setSelectedOrderId(ordersData[0].id);
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, [selectedOrderId]);

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    
    // Frontend Validation
    if (!newOrder.title || !newOrder.customerName || !newOrder.expectedCompletionDate) {
      setFormError('Please fill in all required fields (Title, Customer, Completion Date).');
      return;
    }
    
    if ((newOrder.budget || 0) <= 0) {
      setFormError('Budget must be greater than zero.');
      return;
    }

    setLoading(true);
    try {
      const path = 'orders';
      const orderId = generateOrderId(newOrder.category || 'College Projects', orders);
      
      const orderData = {
        ...newOrder,
        id: orderId,
        budget: Number(newOrder.budget || 0),
        discount: Number(newOrder.discount || 0),
        receivedAmount: Number(newOrder.receivedAmount || 0),
        expenses: Number(newOrder.expenses || 0),
        startedDate: serverTimestamp(),
        createdAt: serverTimestamp(),
        createdBy: auth.currentUser?.uid,
        components: [],
        milestones: [
          { title: 'Initial Design', weight: 20, completed: false },
          { title: 'Prototyping', weight: 30, completed: false },
          { title: 'Final Assembly', weight: 30, completed: false },
          { title: 'Testing & QA', weight: 20, completed: false }
        ]
      };

      await addDoc(collection(db, path), orderData);
      
      // Log the action
      await addDoc(collection(db, 'audit_logs'), {
        action: 'Order Creation',
        details: `Created new order ${orderId}: ${newOrder.title} for ${newOrder.customerName}`,
        createdAt: serverTimestamp(),
        userId: auth.currentUser?.uid
      });

      setIsModalOpen(false);
      setNewOrder({
        title: '',
        customerName: '',
        place: '',
        contact: '',
        category: 'College Projects',
        budget: 0,
        discount: 0,
        receivedAmount: 0,
        expenses: 0,
        status: 'Pending',
        expectedCompletionDate: '',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'orders');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteOrder = (id: string) => {
    setConfirmDialog({
      isOpen: true,
      type: 'confirm',
      title: 'Delete Order',
      message: 'Are you sure you want to delete this order? This action cannot be undone.',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'orders', id));
          if (selectedOrderId === id) setSelectedOrderId(null);
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, 'orders');
        } finally {
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    const order = orders.find(o => o.id === id);
    if (!order) return;
    const oldStatus = order.status;

    try {
      await updateDoc(doc(db, 'orders', id), { status: newStatus });
      
      // Log the action
      await addDoc(collection(db, 'audit_logs'), {
        action: 'Status Update',
        details: `Order ${id}: Status changed from "${oldStatus}" to "${newStatus}"`,
        createdAt: serverTimestamp(),
        userId: auth.currentUser?.uid
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'orders');
    }
  };

  const handleGenerateInvoicePDF = (order: Order) => {
    generateInvoicePDF(order);
    
    // Log the action
    addDoc(collection(db, 'audit_logs'), {
      action: 'Invoice Generation',
      details: `Generated PDF invoice for order ${order.id}`,
      createdAt: serverTimestamp(),
      userId: auth.currentUser?.uid
    });
  };

  const handleShareProgressPDF = (order: Order) => {
    generateProgressPDF(order);
    
    // Log the action
    addDoc(collection(db, 'audit_logs'), {
      action: 'Progress Report',
      details: `Generated progress report for order ${order.id}`,
      createdAt: serverTimestamp(),
      userId: auth.currentUser?.uid
    });
  };

  const handleSaveComponent = async () => {
    if (!selectedOrder) return;
    
    const newComponents = [...(selectedOrder.components || [])];
    const componentData = {
      ...componentForm,
      amount: componentForm.rate * componentForm.quantity
    };

    if (editingComponentIndex !== null) {
      newComponents[editingComponentIndex] = componentData;
    } else {
      newComponents.push(componentData);
    }

    try {
      await updateDoc(doc(db, 'orders', selectedOrder.id), { components: newComponents });
      
      // Log the action
      await addDoc(collection(db, 'audit_logs'), {
        action: editingComponentIndex !== null ? 'Component Edit' : 'Component Add',
        details: `Order ${selectedOrder.id}: ${editingComponentIndex !== null ? 'Updated' : 'Added'} component "${componentData.name}"`,
        createdAt: serverTimestamp(),
        userId: auth.currentUser?.uid
      });

      setIsComponentModalOpen(false);
      setEditingComponentIndex(null);
      setComponentForm({ name: '', source: 'Inventory', rate: 0, quantity: 1, amount: 0, status: 'Ordered' });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'orders');
    }
  };

  const handleRemoveComponent = (index: number) => {
    if (!selectedOrder) return;

    setConfirmDialog({
      isOpen: true,
      type: 'confirm',
      title: 'Remove Component',
      message: 'Are you sure you want to remove this component from the order?',
      onConfirm: async () => {
        const newComponents = [...(selectedOrder.components || [])];
        const removedComp = newComponents[index];
        newComponents.splice(index, 1);

        try {
          await updateDoc(doc(db, 'orders', selectedOrder.id), { components: newComponents });
          
          // Log the action
          await addDoc(collection(db, 'audit_logs'), {
            action: 'Component Removal',
            details: `Order ${selectedOrder.id}: Removed component "${removedComp.name}"`,
            createdAt: serverTimestamp(),
            userId: auth.currentUser?.uid
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, 'orders');
        } finally {
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const selectedOrder = orders.find(o => o.id === selectedOrderId);

  const totalBudget = orders.reduce((sum, o) => sum + (o.budget || 0), 0);
  const totalExpenses = orders.reduce((sum, o) => sum + (o.expenses || 0), 0);
  const totalReceived = orders.reduce((sum, o) => sum + (o.receivedAmount || 0), 0);
  const totalDiscount = orders.reduce((sum, o) => sum + (o.discount || 0), 0);

  const profit = totalBudget - totalExpenses;
  const pendingIncome = totalBudget - totalDiscount - totalReceived;

  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const matchesSearch = order.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           order.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           order.customId.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'All' || order.status === statusFilter;
      const matchesCategory = categoryFilter === 'All' || order.category === categoryFilter;
      
      let matchesDate = true;
      if (dateRange.start || dateRange.end) {
        const orderDate = order.createdAt?.toDate ? order.createdAt.toDate() : new Date();
        if (dateRange.start) {
          matchesDate = matchesDate && orderDate >= new Date(dateRange.start);
        }
        if (dateRange.end) {
          const endDate = new Date(dateRange.end);
          endDate.setHours(23, 59, 59, 999);
          matchesDate = matchesDate && orderDate <= endDate;
        }
      }

      return matchesSearch && matchesStatus && matchesCategory && matchesDate;
    });
  }, [orders, searchQuery, statusFilter, categoryFilter, dateRange]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-3xl font-extrabold text-on-surface tracking-tight">Order Registry</h3>
          <p className="text-outline font-medium text-sm">Real-time status of architectural components and ledger entries</p>
        </div>
        <div className="flex gap-3 w-full sm:w-auto">
          <div className="relative">
            <button 
              onClick={() => setShowFilters(!showFilters)}
              className={cn(
                "flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-full border transition-colors font-semibold text-sm",
                showFilters ? "bg-primary text-on-primary border-primary" : "border-outline/20 text-on-surface hover:bg-surface-container"
              )}
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>
            <AnimatePresence>
              {showFilters && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute right-0 mt-2 w-64 bg-surface-container-lowest rounded-2xl shadow-2xl border border-outline-variant/10 p-6 z-50 space-y-4"
                >
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-outline uppercase tracking-widest">Status</label>
                    <select 
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="w-full bg-surface-container-low border-none rounded-xl text-xs font-bold"
                    >
                      <option value="All">All Statuses</option>
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                      <option value="Verified">Verified</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-outline uppercase tracking-widest">Category</label>
                    <select 
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="w-full bg-surface-container-low border-none rounded-xl text-xs font-bold"
                    >
                      <option value="All">All Categories</option>
                      <option value="College Projects">College Projects</option>
                      <option value="Product Development">Product Development</option>
                      <option value="PCB Fabrication">PCB Fabrication</option>
                      <option value="3D Printing">3D Printing</option>
                      <option value="Robotics Course">Robotics Course</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-outline uppercase tracking-widest">Date Range</label>
                    <div className="grid grid-cols-2 gap-2">
                      <input 
                        type="date" 
                        value={dateRange.start}
                        onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                        className="w-full bg-surface-container-low border-none rounded-xl text-[10px] font-bold p-2"
                      />
                      <input 
                        type="date" 
                        value={dateRange.end}
                        onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                        className="w-full bg-surface-container-low border-none rounded-xl text-[10px] font-bold p-2"
                      />
                    </div>
                  </div>
                  <button 
                    onClick={() => { setStatusFilter('All'); setCategoryFilter('All'); setDateRange({ start: '', end: '' }); setShowFilters(false); }}
                    className="w-full py-2 text-[10px] font-black text-primary uppercase hover:underline"
                  >
                    Reset Filters
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-2 rounded-full bg-primary text-on-primary hover:opacity-90 transition-opacity font-bold shadow-lg shadow-primary/20 text-sm"
          >
            <Plus className="w-4 h-4" />
            New Order
          </button>
        </div>
      </div>

      {/* Financial Summary Bento */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="sm:col-span-2 p-6 rounded-xl bg-surface-container-low flex flex-col justify-between group relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Wallet className="w-16 h-16" />
          </div>
          <div>
            <p className="text-sm font-semibold text-primary/70 uppercase tracking-widest">Total Active Budget</p>
            <h4 className="text-4xl font-headline font-extrabold text-primary mt-1">{formatCurrency(totalBudget)}</h4>
          </div>
          <div className="mt-6 flex items-center gap-4">
            <div className="flex items-center gap-1 text-secondary font-bold">
              <TrendingUp className="w-4 h-4" />
              12.5%
            </div>
            <span className="text-outline text-sm">vs last billing cycle</span>
          </div>
        </div>
        
        <div className="p-6 rounded-xl bg-surface-container-lowest shadow-sm ring-1 ring-outline/5 hover:ring-primary/20 transition-all flex flex-col justify-between">
          <p className="text-xs font-bold text-outline uppercase">Gross Profit</p>
          <h4 className="text-2xl font-headline font-bold text-on-surface">{formatCurrency(profit)}</h4>
          <div className="w-full bg-surface-container-high h-1 rounded-full mt-4 overflow-hidden">
            <div className="bg-secondary h-full" style={{ width: totalBudget > 0 ? `${(profit / totalBudget) * 100}%` : '0%' }}></div>
          </div>
        </div>

        <div className="p-6 rounded-xl bg-surface-container-lowest shadow-sm ring-1 ring-outline/5 hover:ring-primary/20 transition-all flex flex-col justify-between">
          <p className="text-xs font-bold text-outline uppercase">Pending Income</p>
          <h4 className="text-2xl font-headline font-bold text-tertiary">{formatCurrency(pendingIncome)}</h4>
          <div className="w-full bg-surface-container-high h-1 rounded-full mt-4 overflow-hidden">
            <div className="bg-tertiary h-full" style={{ width: totalBudget > 0 ? `${(pendingIncome / totalBudget) * 100}%` : '0%' }}></div>
          </div>
        </div>
      </div>

      {/* Main Workspace Split */}
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Order List */}
        <div className="lg:w-3/5 space-y-4">
          <div className="bg-surface-container-low rounded-xl overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-primary/5">
                  <th className="px-6 py-4 text-xs font-bold text-primary uppercase tracking-widest">Order ID</th>
                  <th className="px-6 py-4 text-xs font-bold text-primary uppercase tracking-widest">Project Title</th>
                  <th className="px-6 py-4 text-xs font-bold text-primary uppercase tracking-widest">Category</th>
                  <th className="px-6 py-4 text-xs font-bold text-primary uppercase tracking-widest">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/5">
                {filteredOrders.map((order) => (
                  <tr 
                    key={order.id} 
                    onClick={() => setSelectedOrderId(order.id)}
                    className={cn(
                      "cursor-pointer transition-colors group",
                      selectedOrderId === order.id ? "bg-surface-container-lowest" : "hover:bg-surface-container-lowest"
                    )}
                  >
                    <td className="px-6 py-4 font-mono text-sm text-primary font-bold">{order.id}</td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-on-surface">{order.title}</div>
                      <div className="text-xs text-outline">Grobe Technologies • {order.customerName}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 rounded-full bg-surface-container-high text-primary text-xs font-bold">{order.category}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className={cn("flex items-center gap-2", order.color)}>
                        {order.icon && <order.icon className="w-4 h-4" />}
                        <span className="text-sm font-bold">{order.status}</span>
                      </div>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center justify-center space-y-4">
                        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                          <Package className="w-8 h-8" />
                        </div>
                        <div>
                          <h3 className="text-lg font-headline font-bold text-on-surface">No orders yet</h3>
                          <p className="text-sm text-outline max-w-sm mx-auto mt-1">Get started by creating your first project order. Track progress, budget, and components all in one place.</p>
                        </div>
                        <button 
                          onClick={() => setIsModalOpen(true)}
                          className="mt-4 flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary font-bold shadow-lg shadow-primary/20 hover:translate-y-[-2px] transition-all"
                        >
                          <Plus className="w-5 h-5" />
                          Create First Order
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Order Detail */}
        <div className="lg:w-2/5">
          {selectedOrder ? (
            <motion.div 
              key={selectedOrder.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-surface-container-lowest rounded-2xl p-8 border-l-4 border-primary shadow-xl shadow-primary/5 space-y-6 sticky top-24"
            >
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-xs font-black bg-primary text-on-primary px-3 py-1 rounded-full">ACTIVE LEDGER</span>
                  <h4 className="text-2xl font-extrabold text-on-surface mt-3">{selectedOrder.title}</h4>
                  <p className="text-outline font-mono text-sm">ID: {selectedOrder.customId}</p>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => handleDeleteOrder(selectedOrder.id)}
                    className="p-2 text-outline hover:text-error transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={() => window.open(`/orders/${selectedOrder.id}`, '_blank')}
                    className="p-2 text-outline hover:text-primary"
                  >
                    <ExternalLink className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="flex gap-2 p-1 bg-surface-container-low rounded-full">
                {['General', 'Accounts', 'Components'].map((tab) => (
                  <button 
                    key={tab}
                    onClick={() => setActiveDetailTab(tab)}
                    className={cn(
                      "flex-1 py-2 px-4 rounded-full font-bold text-xs transition-all",
                      activeDetailTab === tab ? "bg-primary text-on-primary shadow-sm" : "text-outline hover:text-primary"
                    )}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="space-y-6 pt-4">
                {activeDetailTab === 'General' && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-surface-container">
                        <p className="text-[10px] font-black text-outline uppercase tracking-wider">Gross Budget</p>
                        <p className="text-xl font-headline font-bold text-on-surface">{formatCurrency(selectedOrder.budget)}</p>
                      </div>
                      <div className="p-4 rounded-xl bg-surface-container">
                        <p className="text-[10px] font-black text-outline uppercase tracking-wider">Status</p>
                        <select 
                          value={selectedOrder.status}
                          onChange={(e) => handleUpdateStatus(selectedOrder.id, e.target.value)}
                          className={cn("text-xl font-headline font-bold bg-transparent border-none p-0 focus:ring-0 cursor-pointer", selectedOrder.color)}
                        >
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Assembly">Assembly</option>
                          <option value="Audit Req.">Audit Req.</option>
                          <option value="Critical">Critical</option>
                          <option value="Completed">Completed</option>
                          <option value="Verified">Verified</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h5 className="text-xs font-black text-outline uppercase tracking-widest">Milestones</h5>
                      <div className="space-y-3">
                        {selectedOrder.milestones?.map((m, i) => (
                          <div key={i} className="flex items-center gap-3 p-3 bg-surface-container rounded-xl border border-outline-variant/5">
                            <button 
                              onClick={() => handleToggleMilestone(selectedOrder.id, i)}
                              className={cn(
                                "w-5 h-5 rounded border-2 flex items-center justify-center transition-colors",
                                m.completed ? "bg-secondary border-secondary text-white" : "border-outline/30"
                              )}
                            >
                              {m.completed && <CheckCircle2 className="w-3 h-3" />}
                            </button>
                            <div className="flex-1">
                              <p className={cn("text-sm font-bold", m.completed ? "text-secondary" : "text-on-surface")}>{m.title}</p>
                              <div className="w-full h-1 bg-surface-container-high rounded-full mt-1">
                                <div className={cn("h-full rounded-full", m.completed ? "bg-secondary" : "bg-outline/20")} style={{ width: `${m.weight}%` }}></div>
                              </div>
                            </div>
                            <span className="text-[10px] font-black text-outline">{m.weight}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {activeDetailTab === 'Accounts' && (
                  <div className="space-y-6">
                    <div className="p-6 rounded-xl bg-primary/5 border border-primary/10">
                      <div className="flex justify-between items-center mb-4">
                        <h5 className="font-bold text-primary">Financial Status</h5>
                        <span className="text-xs font-bold text-secondary flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          {selectedOrder.receivedAmount >= (selectedOrder.budget - selectedOrder.discount) ? 'Paid in Full' : 'Pending Payment'}
                        </span>
                      </div>
                      <div className="space-y-4">
                        <div className="flex justify-between text-sm">
                          <span className="text-outline">Gross Budget</span>
                          <span className="font-bold text-on-surface">{formatCurrency(selectedOrder.budget)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-outline">Discount</span>
                          <span className="font-bold text-error">-{formatCurrency(selectedOrder.discount || 0)}</span>
                        </div>
                        <div className="flex justify-between text-sm pt-2 border-t border-outline-variant/10">
                          <span className="text-outline font-bold">Net Payable</span>
                          <span className="font-black text-on-surface">{formatCurrency(selectedOrder.budget - (selectedOrder.discount || 0))}</span>
                        </div>
                        <div className="pt-4 space-y-3">
                          <div className="flex justify-between text-sm">
                            <span className="text-outline">Received Amount</span>
                            <span className="font-bold text-secondary">{formatCurrency(selectedOrder.receivedAmount || 0)}</span>
                          </div>
                          <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
                            <div className="h-full bg-secondary" style={{ width: `${((selectedOrder.receivedAmount || 0) / (selectedOrder.budget - (selectedOrder.discount || 0))) * 100}%` }}></div>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-outline">Pending Balance</span>
                            <span className="font-bold text-tertiary">{formatCurrency(selectedOrder.budget - (selectedOrder.discount || 0) - (selectedOrder.receivedAmount || 0))}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-6 rounded-xl bg-surface-container">
                      <h5 className="text-xs font-black text-outline uppercase tracking-widest mb-4">Profit Analysis</h5>
                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-outline">Total Expenses</span>
                          <span className="font-bold text-error">{formatCurrency(selectedOrder.expenses || 0)}</span>
                        </div>
                        <div className="flex justify-between text-sm pt-2 border-t border-outline-variant/10">
                          <span className="text-outline font-bold">Estimated Profit</span>
                          <span className="font-black text-secondary">{formatCurrency(selectedOrder.budget - (selectedOrder.expenses || 0))}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeDetailTab === 'Components' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h5 className="text-xs font-black text-outline uppercase tracking-widest">Component Registry</h5>
                      <div className="flex items-center gap-2">
                        {selectedOrder.components?.every(c => c.status === 'Delivered') && (
                          <span className="flex items-center gap-1 text-[10px] font-bold text-secondary">
                            <CheckCircle2 className="w-3 h-3" /> All Delivered
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div className="bg-surface-container rounded-xl overflow-hidden border border-outline-variant/5">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-surface-container-high text-[10px] font-black text-outline uppercase tracking-widest">
                            <th className="px-4 py-3">Name</th>
                            <th className="px-4 py-3">Qty</th>
                            <th className="px-4 py-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-variant/10">
                          {selectedOrder.components?.map((comp, idx) => (
                            <tr key={idx} className={cn(
                              "text-xs font-medium group/row",
                              comp.status === 'Delivered' ? "bg-secondary/5" : "bg-primary/5"
                            )}>
                              <td className="px-4 py-3 text-on-surface">
                                <div className="font-bold">{comp.name}</div>
                                <div className="text-[10px] text-outline">{comp.source}</div>
                              </td>
                              <td className="px-4 py-3 text-outline">{comp.quantity}</td>
                              <td className="px-4 py-3">
                                <div className="flex items-center justify-between">
                                  <span className={cn(
                                    "px-2 py-0.5 rounded-full text-[10px] font-bold",
                                    comp.status === 'Delivered' ? "bg-secondary/10 text-secondary" : "bg-primary/10 text-primary"
                                  )}>
                                    {comp.status}
                                  </span>
                                  <div className="flex gap-1 opacity-0 group-hover/row:opacity-100 transition-opacity">
                                    <button 
                                      onClick={() => {
                                        setEditingComponentIndex(idx);
                                        setComponentForm(comp);
                                        setIsComponentModalOpen(true);
                                      }}
                                      className="p-1 hover:text-primary"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                    </button>
                                    <button 
                                      onClick={() => handleRemoveComponent(idx)}
                                      className="p-1 hover:text-error"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {(!selectedOrder.components || selectedOrder.components.length === 0) && (
                            <tr>
                              <td colSpan={3} className="px-4 py-8 text-center text-outline italic">No components registered.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                    <button 
                      onClick={() => {
                        setEditingComponentIndex(null);
                        setComponentForm({ name: '', source: 'Inventory', rate: 0, quantity: 1, amount: 0, status: 'Ordered' });
                        setIsComponentModalOpen(true);
                      }}
                      className="w-full py-3 border-2 border-dashed border-outline/20 rounded-xl text-xs font-bold text-outline hover:border-primary/40 hover:text-primary transition-all"
                    >
                      + Add Component from Inventory
                    </button>
                  </div>
                )}
              </div>

              <div className="flex gap-4 pt-6">
                <button 
                  onClick={() => handleGenerateInvoicePDF(selectedOrder)}
                  className="flex-1 py-3 px-6 rounded-full bg-primary text-on-primary font-bold text-sm shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  <FileText className="w-4 h-4" />
                  Generate Invoice
                </button>
                <button 
                  onClick={() => handleShareProgressPDF(selectedOrder)}
                  className="p-3 rounded-full border border-outline/20 text-outline hover:text-primary transition-colors"
                >
                  <Share2 className="w-5 h-5" />
                </button>
              </div>
            </motion.div>
          ) : (
            <div className="bg-surface-container-low rounded-2xl p-12 text-center text-outline border-2 border-dashed border-outline/20">
              Select an order to view detailed ledger information.
            </div>
          )}
        </div>
      </div>

      {/* Create Order Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-on-surface/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-surface-container-lowest rounded-3xl shadow-2xl overflow-hidden border border-outline-variant/10"
            >
              <div className="p-6 border-b border-outline-variant/10 flex justify-between items-center bg-surface-container-low">
                <h3 className="text-xl font-headline font-black text-primary">Register New Project Order</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-surface-container-high rounded-full transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateOrder} className="p-8 space-y-6 max-h-[80vh] overflow-y-auto no-scrollbar">
                {formError && (
                  <div className="p-4 bg-error/10 border border-error/20 rounded-xl flex items-center gap-3 text-error text-sm font-bold animate-shake">
                    <AlertCircle className="w-5 h-5" />
                    {formError}
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest flex items-center gap-2">
                      <Tag className="w-3 h-3" /> Project Title *
                    </label>
                    <input 
                      required
                      type="text" 
                      value={newOrder.title}
                      onChange={(e) => setNewOrder({...newOrder, title: e.target.value})}
                      placeholder="e.g., Smart Home Controller"
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest flex items-center gap-2">
                      <User className="w-3 h-3" /> Customer Name *
                    </label>
                    <input 
                      required
                      type="text" 
                      value={newOrder.customerName}
                      onChange={(e) => setNewOrder({...newOrder, customerName: e.target.value})}
                      placeholder="e.g., Rahul Nair"
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest flex items-center gap-2">
                      <MapPin className="w-3 h-3" /> Place / Location
                    </label>
                    <input 
                      type="text" 
                      value={newOrder.place}
                      onChange={(e) => setNewOrder({...newOrder, place: e.target.value})}
                      placeholder="e.g., Kochi, Kerala"
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest flex items-center gap-2">
                      <Phone className="w-3 h-3" /> Contact Info
                    </label>
                    <input 
                      type="tel" 
                      value={newOrder.contact}
                      onChange={(e) => setNewOrder({...newOrder, contact: e.target.value})}
                      placeholder="e.g., +91 00000 00000"
                      pattern="[+]?[0-9\s\-]+"
                      title="Please enter a valid phone number"
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest flex items-center gap-2">
                      <DollarSign className="w-3 h-3" /> Gross Budget (₹) *
                    </label>
                    <input 
                      required
                      type="number" 
                      value={newOrder.budget || ''}
                      onChange={(e) => setNewOrder({...newOrder, budget: Number(e.target.value)})}
                      placeholder="₹0.00"
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-bold"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest flex items-center gap-2">
                      <Calendar className="w-3 h-3" /> Expected Completion *
                    </label>
                    <input 
                      required
                      type="date" 
                      value={newOrder.expectedCompletionDate}
                      onChange={(e) => setNewOrder({...newOrder, expectedCompletionDate: e.target.value})}
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-bold"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest flex items-center gap-2">
                      <Tag className="w-3 h-3" /> Category
                    </label>
                    <select 
                      value={newOrder.category}
                      onChange={(e) => setNewOrder({...newOrder, category: e.target.value})}
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-bold"
                    >
                      <option value="College Projects">College Projects</option>
                      <option value="Product Development">Product Development</option>
                      <option value="PCB Fabrication">PCB Fabrication</option>
                      <option value="3D Printing">3D Printing</option>
                      <option value="Robotics Course">Robotics Course</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest flex items-center gap-2">
                      <TrendingUp className="w-3 h-3" /> Initial Expenses (₹)
                    </label>
                    <input 
                      type="number" 
                      value={newOrder.expenses || ''}
                      onChange={(e) => setNewOrder({...newOrder, expenses: Number(e.target.value)})}
                      placeholder="₹0.00"
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-bold"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest flex items-center gap-2">
                      <DollarSign className="w-3 h-3" /> Discount (₹)
                    </label>
                    <input 
                      type="number" 
                      value={newOrder.discount || ''}
                      onChange={(e) => setNewOrder({...newOrder, discount: Number(e.target.value)})}
                      placeholder="₹0.00"
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-bold"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest flex items-center gap-2">
                      <CheckCircle2 className="w-3 h-3" /> Advance Received (₹)
                    </label>
                    <input 
                      type="number" 
                      value={newOrder.receivedAmount || ''}
                      onChange={(e) => setNewOrder({...newOrder, receivedAmount: Number(e.target.value)})}
                      placeholder="₹0.00"
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-bold"
                    />
                  </div>
                </div>

                <div className="pt-6 border-t border-outline-variant/10 flex justify-end gap-3">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-6 py-3 rounded-xl font-bold text-outline hover:bg-surface-container-high transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={loading}
                    className="flex items-center gap-2 px-8 py-3 bg-primary text-on-primary rounded-xl font-bold shadow-lg shadow-primary/20 hover:translate-y-[-2px] active:scale-95 transition-all disabled:opacity-50 disabled:translate-y-0"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    {loading ? 'Registering...' : 'Register Project Order'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Component Modal */}
      <AnimatePresence>
        {isComponentModalOpen && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsComponentModalOpen(false)}
              className="absolute inset-0 bg-on-surface/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-2xl overflow-hidden border border-outline-variant/10"
            >
              <div className="p-6 border-b border-outline-variant/10 flex justify-between items-center bg-surface-container-low">
                <h3 className="text-xl font-headline font-black text-primary">
                  {editingComponentIndex !== null ? 'Edit Component' : 'Add Component'}
                </h3>
                <button onClick={() => setIsComponentModalOpen(false)} className="p-2 hover:bg-surface-container-high rounded-full transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-8 space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest">Component Name</label>
                    <input 
                      type="text" 
                      value={componentForm.name}
                      onChange={(e) => setComponentForm({...componentForm, name: e.target.value})}
                      placeholder="e.g. Arduino Uno"
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl font-medium"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-black text-outline uppercase tracking-widest">Quantity</label>
                      <input 
                        type="number" 
                        value={componentForm.quantity}
                        onChange={(e) => setComponentForm({...componentForm, quantity: Number(e.target.value)})}
                        className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl font-bold"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-black text-outline uppercase tracking-widest">Rate (₹)</label>
                      <input 
                        type="number" 
                        value={componentForm.rate}
                        onChange={(e) => setComponentForm({...componentForm, rate: Number(e.target.value)})}
                        className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl font-bold"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-black text-outline uppercase tracking-widest">Source</label>
                      <select 
                        value={componentForm.source}
                        onChange={(e) => setComponentForm({...componentForm, source: e.target.value})}
                        className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl font-bold"
                      >
                        <option value="Inventory">Inventory</option>
                        <option value="Local Market">Local Market</option>
                        <option value="Online">Online</option>
                        <option value="Client Provided">Client Provided</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-black text-outline uppercase tracking-widest">Status</label>
                      <select 
                        value={componentForm.status}
                        onChange={(e) => setComponentForm({...componentForm, status: e.target.value as any})}
                        className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl font-bold"
                      >
                        <option value="Ordered">Ordered</option>
                        <option value="Delivered">Delivered</option>
                      </select>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={handleSaveComponent}
                  className="w-full py-4 bg-primary text-on-primary font-bold rounded-xl shadow-lg shadow-primary/20 flex items-center justify-center gap-2"
                >
                  <Save className="w-5 h-5" />
                  {editingComponentIndex !== null ? 'Update Component' : 'Add to Order'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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
