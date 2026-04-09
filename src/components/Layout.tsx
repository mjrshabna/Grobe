/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutDashboard, 
  ReceiptText, 
  Package, 
  Cpu, 
  Settings as SettingsIcon, 
  LifeBuoy, 
  LogOut,
  Search,
  Bell,
  History,
  HelpCircle,
  Menu,
  X,
  Info,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { cn } from '../lib/utils';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { signOut } from 'firebase/auth';
import { useAuth } from '../hooks/useAuth';
import { useSearch } from '../context/SearchContext';
import { useClickOutside } from '../hooks/useClickOutside';
import { collection, onSnapshot, query, orderBy, limit, doc, updateDoc, addDoc, serverTimestamp, writeBatch } from 'firebase/firestore';

interface SidebarItemProps {
  to: string;
  icon: React.ElementType;
  label: string;
  onClick?: () => void;
}

function SidebarItem({ to, icon: Icon, label, onClick }: SidebarItemProps) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) => cn(
        "flex items-center px-4 py-3 mx-2 rounded-full transition-all duration-300 font-medium text-sm",
        isActive 
          ? "bg-primary text-white shadow-lg shadow-primary/20" 
          : "text-primary/70 hover:bg-primary/5 hover:translate-x-1"
      )}
    >
      <Icon className="mr-3 w-5 h-5" />
      {label}
    </NavLink>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { searchQuery, setSearchQuery } = useSearch();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  
  const [notifications, setNotifications] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  
  const notificationRef = useRef<HTMLDivElement>(null);
  const historyRef = useRef<HTMLDivElement>(null);
  const helpRef = useRef<HTMLDivElement>(null);

  const closeAllDropdowns = () => {
    setShowNotifications(false);
    setShowHistory(false);
  };

  useClickOutside(notificationRef, () => setShowNotifications(false));
  useClickOutside(historyRef, () => setShowHistory(false));

  useEffect(() => {
    if (!user) return;

    const notifPath = 'notifications';
    const historyPath = 'audit_logs';

    const notifQ = query(collection(db, notifPath), orderBy('createdAt', 'desc'), limit(5));
    const historyQ = query(collection(db, historyPath), orderBy('createdAt', 'desc'), limit(5));

    const unsubNotif = onSnapshot(notifQ, (snapshot) => {
      setNotifications(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, notifPath));

    const unsubHistory = onSnapshot(historyQ, (snapshot) => {
      setHistory(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, historyPath));

    return () => {
      unsubNotif();
      unsubHistory();
    };
  }, [user]);

  const handleClearAllNotifications = async () => {
    try {
      const batch = writeBatch(db);
      notifications.forEach(n => {
        if (!n.read) {
          batch.update(doc(db, 'notifications', n.id), { read: true });
        }
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'notifications');
    }
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'notifications');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      navigate('/login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    if (hour < 21) return 'Good Evening';
    return 'Good Night';
  };

  return (
    <div className="flex min-h-screen bg-surface">
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-on-surface/40 backdrop-blur-sm z-[60] lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={cn(
        "h-screen w-64 fixed left-0 top-0 z-[70] bg-surface-container-low flex flex-col py-6 space-y-2 border-r border-outline-variant/10 transition-transform duration-300 lg:translate-x-0",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="px-6 mb-8 flex justify-between items-center">
          <div>
            <h1 className="font-headline text-xl font-black text-primary tracking-tight">Grobe Technologies</h1>
            <p className="font-body text-[10px] uppercase tracking-widest text-primary/60 font-bold">AI & Electronics ERP</p>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-2 text-primary">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1">
          <SidebarItem to="/dashboard" icon={LayoutDashboard} label="Dashboard" onClick={() => setIsSidebarOpen(false)} />
          <SidebarItem to="/orders" icon={ReceiptText} label="Orders" onClick={() => setIsSidebarOpen(false)} />
          <SidebarItem to="/inventory" icon={Package} label="Inventory" onClick={() => setIsSidebarOpen(false)} />
          <SidebarItem to="/robotics" icon={Cpu} label="Robotics" onClick={() => setIsSidebarOpen(false)} />
          <SidebarItem to="/settings" icon={SettingsIcon} label="Settings" onClick={() => setIsSidebarOpen(false)} />
        </nav>

        <div className="pt-4 border-t border-primary/10 space-y-1">
          <SidebarItem to="/support" icon={LifeBuoy} label="Support" onClick={() => setIsSidebarOpen(false)} />
          <button 
            onClick={handleSignOut}
            className="w-full flex items-center px-4 py-3 text-primary/70 hover:bg-primary/5 hover:translate-x-1 transition-all duration-300 mx-2 rounded-full font-medium text-sm"
          >
            <LogOut className="mr-3 w-5 h-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-screen lg:ml-64">
        {/* Topbar */}
        <header className="sticky top-0 z-40 bg-surface/80 backdrop-blur-md flex justify-between items-center w-full px-4 md:px-6 py-3 border-b border-outline-variant/10">
          <div className="flex items-center gap-4 flex-1">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 text-primary">
              <Menu className="w-6 h-6" />
            </button>
            <div className="relative w-full max-w-md group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-outline w-4 h-4" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Grobe repositories..." 
                className="w-full pl-10 pr-4 py-2 bg-surface-container-low border-none rounded-full text-sm focus:ring-2 focus:ring-primary/20 transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 md:gap-6">
            <div className="hidden xl:block">
              <h1 className="text-sm font-headline font-black text-primary uppercase tracking-widest">
                {getGreeting()}, {user?.displayName?.split(' ')[0] || 'Architect'}
              </h1>
            </div>
            <div className="flex gap-1 md:gap-2 text-outline">
              <div className="relative" ref={notificationRef}>
                <button 
                  onClick={() => { 
                    const next = !showNotifications;
                    closeAllDropdowns();
                    setShowNotifications(next);
                  }}
                  className="p-2 rounded-full hover:bg-surface-container-low transition-colors relative"
                >
                  <Bell className="w-5 h-5" />
                  {notifications.some(n => !n.read) && (
                    <span className="absolute top-1 right-1 w-2 h-2 bg-error rounded-full border-2 border-surface"></span>
                  )}
                </button>
                <AnimatePresence>
                  {showNotifications && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 mt-2 w-72 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/10 p-4 z-50 origin-top-right"
                    >
                      <div className="flex justify-between items-center mb-3">
                        <h5 className="text-xs font-black text-outline uppercase">Notifications</h5>
                        {notifications.length > 0 && (
                          <button 
                            onClick={handleClearAllNotifications}
                            className="text-[10px] font-bold text-primary hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="space-y-3 max-h-64 overflow-y-auto no-scrollbar">
                        {notifications.map((notif) => (
                          <div 
                            key={notif.id} 
                            onClick={() => handleMarkAsRead(notif.id)}
                            className={cn(
                              "text-[10px] font-medium p-2 rounded-lg border-l-2 transition-colors cursor-pointer",
                              notif.read ? "bg-surface-container-low border-outline/20" : "bg-primary/5 border-primary"
                            )}
                          >
                            <div className="flex justify-between items-start gap-2">
                              <span>{notif.message}</span>
                              {!notif.read && <div className="w-1.5 h-1.5 bg-primary rounded-full flex-shrink-0 mt-1"></div>}
                            </div>
                            <p className="text-[8px] text-outline mt-1">
                              {notif.createdAt?.toDate ? notif.createdAt.toDate().toLocaleTimeString() : 'Just now'}
                            </p>
                          </div>
                        ))}
                        {notifications.length === 0 && (
                          <div className="text-center py-4 text-outline italic text-[10px]">No new notifications.</div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="relative" ref={historyRef}>
                <button 
                  onClick={() => { 
                    const next = !showHistory;
                    closeAllDropdowns();
                    setShowHistory(next);
                  }}
                  className="p-2 rounded-full hover:bg-surface-container-low transition-colors"
                >
                  <History className="w-5 h-5" />
                </button>
                <AnimatePresence>
                  {showHistory && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 mt-2 w-72 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/10 p-4 z-50 origin-top-right"
                    >
                      <h5 className="text-xs font-black text-outline uppercase mb-3">Recent History</h5>
                      <div className="space-y-3 max-h-64 overflow-y-auto no-scrollbar">
                        {history.map((log) => (
                          <div key={log.id} className="text-[10px] font-medium p-2 bg-surface-container-low rounded-lg">
                            <div className="flex items-center gap-2 mb-1">
                              <Info className="w-3 h-3 text-primary" />
                              <span className="font-bold text-on-surface">{log.action}</span>
                            </div>
                            <p className="text-outline">{log.details}</p>
                            <p className="text-[8px] text-outline-variant mt-1">
                              {log.createdAt?.toDate ? log.createdAt.toDate().toLocaleString() : 'Just now'}
                            </p>
                          </div>
                        ))}
                        {history.length === 0 && (
                          <div className="text-center py-4 text-outline italic text-[10px]">No recent activity.</div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button 
                onClick={() => setShowHelp(true)}
                className="p-2 rounded-full hover:bg-surface-container-low transition-colors hidden sm:block"
              >
                <HelpCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-3 md:pl-6 md:border-l border-outline-variant/30">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-headline font-bold text-primary">{user?.displayName || 'User'}</p>
                <p className="text-[10px] text-outline font-medium uppercase tracking-tighter">Innovation Lead</p>
              </div>
              <img 
                src={user?.photoURL || "https://picsum.photos/seed/architect/100/100"} 
                alt="Profile" 
                className="w-8 h-8 md:w-10 md:h-10 rounded-full object-cover shadow-sm ring-2 ring-primary/10"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="p-4 md:p-8">
          {children}
        </div>

        {/* Help Modal */}
        <AnimatePresence>
          {showHelp && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowHelp(false)}
                className="absolute inset-0 bg-on-surface/40 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative w-full max-w-lg bg-surface-container-lowest rounded-3xl shadow-2xl overflow-hidden border border-outline-variant/10"
              >
                <div className="p-6 border-b border-outline-variant/10 flex justify-between items-center bg-surface-container-low">
                  <h3 className="text-xl font-headline font-black text-primary">Grobe Support Center</h3>
                  <button onClick={() => setShowHelp(false)} className="p-2 hover:bg-surface-container-high rounded-full transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-8 space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10 space-y-2">
                      <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                        <LifeBuoy className="w-5 h-5" />
                      </div>
                      <h4 className="font-bold text-on-surface">Live Support</h4>
                      <p className="text-[10px] text-outline">Connect with our engineering team for real-time assistance.</p>
                      <button className="text-xs font-bold text-primary hover:underline">Start Chat</button>
                    </div>
                    <div className="p-4 bg-secondary/5 rounded-2xl border border-secondary/10 space-y-2">
                      <div className="w-10 h-10 bg-secondary/10 rounded-full flex items-center justify-center text-secondary">
                        <ReceiptText className="w-5 h-5" />
                      </div>
                      <h4 className="font-bold text-on-surface">Documentation</h4>
                      <p className="text-[10px] text-outline">Comprehensive guides for hardware and software integration.</p>
                      <button className="text-xs font-bold text-secondary hover:underline">View Docs</button>
                    </div>
                  </div>
                  <div className="p-4 bg-surface-container-low rounded-2xl border border-outline-variant/10">
                    <h4 className="font-bold text-on-surface mb-2">Quick Tips</h4>
                    <ul className="space-y-2">
                      <li className="flex items-start gap-2 text-[10px] text-outline">
                        <CheckCircle2 className="w-3 h-3 text-secondary mt-0.5" />
                        Use the search bar to find specific repositories or orders.
                      </li>
                      <li className="flex items-start gap-2 text-[10px] text-outline">
                        <CheckCircle2 className="w-3 h-3 text-secondary mt-0.5" />
                        Financial data can be obscured in Settings for privacy.
                      </li>
                      <li className="flex items-start gap-2 text-[10px] text-outline">
                        <CheckCircle2 className="w-3 h-3 text-secondary mt-0.5" />
                        Low stock alerts are triggered when quantity falls below 3 units.
                      </li>
                    </ul>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <footer className="mt-auto p-6 text-center border-t border-outline-variant/10">
          <p className="text-[10px] text-outline font-medium tracking-widest uppercase">
            Grobe Technologies ERP © 2026 — Empowering Innovation with AI & Electronics
          </p>
        </footer>
      </main>
    </div>
  );
}
