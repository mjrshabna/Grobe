/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Search, 
  Plus, 
  Edit3, 
  TrendingUp, 
  AlertTriangle, 
  Ban,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  History as HistoryIcon,
  CheckCircle2,
  X,
  Save,
  Trash2,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';
import { collection, onSnapshot, query, orderBy, addDoc, serverTimestamp, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, auth } from '../firebase';
import { AnimatePresence } from 'framer-motion';
import { useSearch } from '../context/SearchContext';
import { ConfirmDialog, ConfirmDialogType } from '../components/ConfirmDialog';

interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  supplier: string;
  unitPrice: number;
  quantity: number;
  status: string;
  color?: string;
  bg?: string;
  text?: string;
}

export default function Inventory() {
  const { searchQuery } = useSearch();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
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
  const [quickAdd, setQuickAdd] = useState({ name: '', supplier: '', unitPrice: 0, quantity: 0 });
  const [newItem, setNewItem] = useState({
    name: '',
    supplier: '',
    unitPrice: 0,
    quantity: 0
  });

  useEffect(() => {
    const path = 'inventory';
    const q = query(collection(db, path), orderBy('name', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const itemsData = snapshot.docs.map(doc => {
        const data = doc.data();
        let status = 'Healthy';
        let color = 'secondary';
        
        if (data.quantity === 0) {
          status = 'Depleted';
          color = 'error';
        } else if (data.quantity < 5) {
          status = 'Low Stock';
          color = 'tertiary';
        }

        return {
          id: doc.id,
          sku: data.sku || doc.id.substring(0, 8).toUpperCase(),
          ...data,
          status,
          color,
          bg: `bg-${color}`,
          text: `text-${color}`
        } as InventoryItem;
      });

      setItems(itemsData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, []);

  const handleAddComponent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!newItem.name || !newItem.supplier) {
      setFormError('Please fill in all required fields (Name, Supplier).');
      return;
    }

    if (newItem.quantity < 0) {
      setFormError('Quantity cannot be negative.');
      return;
    }

    setIsSubmitting(true);
    try {
      const path = 'inventory';
      const sku = `GRB-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
      await addDoc(collection(db, path), {
        ...newItem,
        sku,
        unitPrice: Number(newItem.unitPrice),
        quantity: Number(newItem.quantity),
        createdAt: serverTimestamp(),
        createdBy: auth.currentUser?.uid
      });
      setIsModalOpen(false);
      setNewItem({ name: '', supplier: '', unitPrice: 0, quantity: 0 });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'inventory');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteItem = (id: string) => {
    setConfirmDialog({
      isOpen: true,
      type: 'confirm',
      title: 'Delete Component',
      message: 'Are you sure you want to delete this component from inventory?',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'inventory', id));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, 'inventory');
        } finally {
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const handleUpdateQuantity = async (id: string, newQuantity: number) => {
    try {
      await updateDoc(doc(db, 'inventory', id), { quantity: newQuantity });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'inventory');
    }
  };

  const handleQuickAdd = async (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && quickAdd.name) {
      try {
        const sku = `GRB-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
        
        await addDoc(collection(db, 'inventory'), {
          ...quickAdd,
          sku,
          createdAt: serverTimestamp(),
          createdBy: auth.currentUser?.uid
        });
        
        setQuickAdd({ name: '', supplier: '', unitPrice: 0, quantity: 0 });
        
        // Log the action
        await addDoc(collection(db, 'audit_logs'), {
          action: 'Inventory Add',
          details: `Quick-added component: ${quickAdd.name}`,
          createdAt: serverTimestamp(),
          userId: auth.currentUser?.uid
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'inventory');
      }
    }
  };

  const filteredItems = React.useMemo(() => {
    return items.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           item.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           item.supplier.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
    });
  }, [items, searchQuery]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const lowStockCount = items.filter(i => i.quantity > 0 && i.quantity < 5).length;
  const depletedCount = items.filter(i => i.quantity === 0).length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
        <div className="space-y-2">
          <h2 className="text-3xl md:text-4xl font-headline font-extrabold text-on-surface tracking-tighter">Master Inventory</h2>
          <p className="text-outline font-body flex items-center gap-2 text-sm md:text-base">
            <span className="w-2 h-2 rounded-full bg-secondary"></span>
            Real-time status for Grobe Technologies components.
          </p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button 
            onClick={() => setEditMode(!editMode)}
            className={cn(
              "flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-full font-semibold transition-all hover:translate-y-[-2px] active:scale-95 shadow-sm text-sm",
              editMode ? "bg-primary text-white" : "bg-surface-container-high text-primary"
            )}
          >
            <Edit3 className="w-4 h-4" />
            {editMode ? 'Save' : 'Edit'}
          </button>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-primary text-on-primary rounded-full font-semibold transition-all hover:shadow-lg hover:shadow-primary/20 hover:translate-y-[-2px] active:scale-95 text-sm"
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        </div>
      </div>

      {/* Insights Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-surface-container-low p-6 rounded-xl border-l-4 border-primary">
          <p className="text-xs font-bold text-primary uppercase tracking-widest mb-1">Total Assets</p>
          <p className="text-3xl font-headline font-extrabold text-on-surface">{items.length}</p>
          <div className="mt-4 flex items-center gap-2 text-xs text-secondary font-medium">
            <TrendingUp className="w-3 h-3" />
            Real-time tracking active
          </div>
        </div>
        <div className="bg-surface-container-low p-6 rounded-xl border-l-4 border-tertiary">
          <p className="text-xs font-bold text-tertiary uppercase tracking-widest mb-1">Low Stock Alerts</p>
          <p className="text-3xl font-headline font-extrabold text-on-surface">{String(lowStockCount).padStart(2, '0')}</p>
          <div className="mt-4 flex items-center gap-2 text-xs text-tertiary font-medium">
            <AlertTriangle className="w-3 h-3" />
            Requires immediate procurement
          </div>
        </div>
        <div className="bg-surface-container-low p-6 rounded-xl border-l-4 border-error">
          <p className="text-xs font-bold text-error uppercase tracking-widest mb-1">Depleted Items</p>
          <p className="text-3xl font-headline font-extrabold text-on-surface">{String(depletedCount).padStart(2, '0')}</p>
          <div className="mt-4 flex items-center gap-2 text-xs text-error font-medium">
            <Ban className="w-3 h-3" />
            Critical production risk
          </div>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-surface-container-lowest rounded-xl overflow-hidden shadow-sm border border-outline-variant/15">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface-container text-primary font-headline text-sm font-bold uppercase tracking-wider">
              <th className="px-6 py-4">Serial Number</th>
              <th className="px-6 py-4">Component Name</th>
              <th className="px-6 py-4">Source</th>
              <th className="px-6 py-4 text-right">Rate</th>
              <th className="px-6 py-4 text-center">Quantity</th>
              <th className="px-6 py-4 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/10">
            {filteredItems.map((item) => (
              <tr 
                key={item.id} 
                className={cn(
                  "hover:bg-surface-container-low transition-colors group",
                  item.quantity === 0 ? "bg-red-50" : 
                  item.quantity < 3 ? "bg-yellow-50" : "bg-green-50"
                )}
              >
                <td className="px-6 py-5 font-mono text-sm text-outline">{item.sku}</td>
                <td className="px-6 py-5 font-semibold text-on-surface">{item.name}</td>
                <td className="px-6 py-5 text-outline">{item.supplier}</td>
                <td className="px-6 py-5 text-right font-medium">{formatCurrency(item.unitPrice)}</td>
                <td className="px-6 py-5 text-center">
                  {editMode ? (
                    <input 
                      type="number" 
                      value={item.quantity}
                      onChange={(e) => handleUpdateQuantity(item.id, Number(e.target.value))}
                      className="w-16 px-2 py-1 bg-surface-container-high border-none rounded text-center text-sm font-bold focus:ring-1 focus:ring-primary"
                    />
                  ) : (
                    <span className={cn(
                      "px-3 py-1 rounded-full text-sm font-bold",
                      item.quantity === 0 ? "bg-red-200 text-red-800" : 
                      item.quantity < 3 ? "bg-yellow-200 text-yellow-800" : 
                      "bg-green-200 text-green-800"
                    )}>
                      {String(item.quantity).padStart(2, '0')}
                    </span>
                  )}
                </td>
                <td className="px-6 py-5">
                  {editMode ? (
                    <button 
                      onClick={() => handleDeleteItem(item.id)}
                      className="p-2 text-outline hover:text-error transition-colors mx-auto block"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  ) : (
                    <div className="flex items-center justify-center gap-2">
                      <span className={cn(
                        "w-2 h-2 rounded-full",
                        item.quantity === 0 ? "bg-red-500 animate-pulse" : 
                        item.quantity < 3 ? "bg-yellow-500" : "bg-green-500"
                      )}></span>
                      <span className={cn(
                        "text-xs font-bold uppercase",
                        item.quantity === 0 ? "text-red-700" : 
                        item.quantity < 3 ? "text-yellow-700" : "text-green-700"
                      )}>{item.status}</span>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {/* Inline Quick Add Row */}
            <tr className="bg-surface-container-low/30 border-t-2 border-primary/20">
              <td className="px-6 py-3 text-outline italic text-xs font-bold">AUTO-ID</td>
              <td className="px-6 py-3">
                <input 
                  type="text"
                  placeholder="Quick add component name..."
                  value={quickAdd.name}
                  onChange={(e) => setQuickAdd({ ...quickAdd, name: e.target.value })}
                  onKeyDown={handleQuickAdd}
                  className="w-full bg-transparent border-none text-sm font-bold placeholder:text-outline/50 focus:ring-0 p-0"
                />
              </td>
              <td className="px-6 py-3">
                <input 
                  type="text"
                  placeholder="Supplier..."
                  value={quickAdd.supplier}
                  onChange={(e) => setQuickAdd({ ...quickAdd, supplier: e.target.value })}
                  onKeyDown={handleQuickAdd}
                  className="w-full bg-transparent border-none text-sm placeholder:text-outline/50 focus:ring-0 p-0"
                />
              </td>
              <td className="px-6 py-3 text-right">
                <input 
                  type="number"
                  placeholder="₹0.00"
                  value={quickAdd.unitPrice || ''}
                  onChange={(e) => setQuickAdd({ ...quickAdd, unitPrice: Number(e.target.value) })}
                  onKeyDown={handleQuickAdd}
                  className="w-20 bg-transparent border-none text-sm text-right placeholder:text-outline/50 focus:ring-0 p-0"
                />
              </td>
              <td className="px-6 py-3 text-center">
                <input 
                  type="number"
                  placeholder="0"
                  value={quickAdd.quantity || ''}
                  onChange={(e) => setQuickAdd({ ...quickAdd, quantity: Number(e.target.value) })}
                  onKeyDown={handleQuickAdd}
                  className="w-12 bg-transparent border-none text-sm text-center font-bold placeholder:text-outline/50 focus:ring-0 p-0"
                />
              </td>
              <td className="px-6 py-3 text-center">
                <button 
                  onClick={() => handleQuickAdd({ key: 'Enter' } as any)}
                  className="p-1.5 rounded-full bg-primary text-on-primary shadow-sm hover:scale-110 transition-transform"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </td>
            </tr>
            {items.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-16 text-center">
                  <div className="flex flex-col items-center justify-center space-y-4">
                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                      <Sparkles className="w-8 h-8" />
                    </div>
                    <div>
                      <h3 className="text-lg font-headline font-bold text-on-surface">Inventory is empty</h3>
                      <p className="text-sm text-outline max-w-sm mx-auto mt-1">Start adding components to your inventory to keep track of stock levels and suppliers.</p>
                    </div>
                    <button 
                      onClick={() => setIsModalOpen(true)}
                      className="mt-4 flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary font-bold shadow-lg shadow-primary/20 hover:translate-y-[-2px] transition-all"
                    >
                      <Plus className="w-5 h-5" />
                      Add Component
                    </button>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        
        <div className="px-6 py-4 bg-surface-container-low flex justify-between items-center text-xs font-medium text-outline">
          <span>Showing {items.length} components</span>
          <div className="flex items-center gap-2">
            <button className="p-1 rounded hover:bg-surface-container-high"><ChevronLeft className="w-4 h-4" /></button>
            <span className="bg-primary text-on-primary px-2 py-1 rounded">1</span>
            <button className="p-1 rounded hover:bg-surface-container-high"><ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>
      </div>

      {/* History */}
      <div className="mt-8">
        <div className="w-full bg-primary-container/10 p-6 rounded-xl border border-primary/10">
          <h4 className="font-headline font-bold text-primary mb-4">Audit History</h4>
          <ul className="space-y-4">
            <li className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center shrink-0">
                <HistoryIcon className="w-4 h-4 text-on-primary" />
              </div>
              <div>
                <p className="text-xs font-bold">System Sync</p>
                <p className="text-[10px] text-outline">Just now • Real-time</p>
              </div>
            </li>
          </ul>
        </div>
      </div>

      {/* Add Component Modal */}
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
              className="relative w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-2xl overflow-hidden border border-outline-variant/10"
            >
              <div className="p-6 border-b border-outline-variant/10 flex justify-between items-center bg-surface-container-low">
                <h3 className="text-xl font-headline font-black text-primary">Add New Component</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-surface-container-high rounded-full transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleAddComponent} className="p-8 space-y-6">
                {formError && (
                  <div className="p-4 bg-error/10 border border-error/20 rounded-xl flex items-center gap-3 text-error text-sm font-bold animate-shake">
                    <AlertCircle className="w-5 h-5" />
                    {formError}
                  </div>
                )}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest">Component Name</label>
                    <input 
                      required
                      type="text" 
                      value={newItem.name}
                      onChange={(e) => setNewItem({...newItem, name: e.target.value})}
                      placeholder="e.g., Arduino Uno R3"
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-outline uppercase tracking-widest">Supplier / Source</label>
                    <input 
                      type="text" 
                      value={newItem.supplier}
                      onChange={(e) => setNewItem({...newItem, supplier: e.target.value})}
                      placeholder="e.g., Local Market, Kochi"
                      className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-black text-outline uppercase tracking-widest">Unit Price</label>
                      <input 
                        required
                        type="number" 
                        value={newItem.unitPrice}
                        onChange={(e) => setNewItem({...newItem, unitPrice: Number(e.target.value)})}
                        placeholder="₹0.00"
                        className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-black text-outline uppercase tracking-widest">Initial Qty</label>
                      <input 
                        required
                        type="number" 
                        value={newItem.quantity}
                        onChange={(e) => setNewItem({...newItem, quantity: Number(e.target.value)})}
                        placeholder="0"
                        className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                      />
                    </div>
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
                    className="flex items-center gap-2 px-8 py-3 bg-primary text-on-primary rounded-xl font-bold shadow-lg shadow-primary/20 hover:translate-y-[-2px] active:scale-95 transition-all"
                  >
                    <Save className="w-4 h-4" />
                    Add to Ledger
                  </button>
                </div>
              </form>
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
