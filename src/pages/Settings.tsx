/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, 
  Shield, 
  Bell, 
  Database, 
  Cloud, 
  User, 
  Smartphone,
  ChevronRight,
  Save,
  Trash2,
  AlertCircle
} from 'lucide-react';
import { cn } from '../lib/utils';
import { collection, onSnapshot, getDocs, deleteDoc, doc, writeBatch, setDoc, serverTimestamp, addDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, auth } from '../firebase';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { ConfirmDialog, ConfirmDialogType } from '../components/ConfirmDialog';

interface SettingItemProps {
  icon: React.ElementType;
  title: string;
  description: string;
  action?: React.ReactNode;
}

function SettingItem({ icon: Icon, title, description, action }: SettingItemProps) {
  return (
    <div className="flex items-center justify-between p-6 bg-surface-container-low rounded-xl border border-outline-variant/5 hover:border-primary/20 transition-all group">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all">
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <h4 className="font-headline font-bold text-on-surface">{title}</h4>
          <p className="text-sm text-outline font-medium">{description}</p>
        </div>
      </div>
      {action || <ChevronRight className="w-5 h-5 text-outline group-hover:text-primary transition-colors" />}
    </div>
  );
}

export default function Settings() {
  const [stats, setStats] = useState({ orders: 0, inventory: 0, robotics: 0 });
  const [financialBlur, setFinancialBlur] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [backupLoading, setBackupLoading] = useState(false);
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

  useEffect(() => {
    const unsubOrders = onSnapshot(collection(db, 'orders'), (snap) => {
      setStats(prev => ({ ...prev, orders: snap.size }));
    });
    const unsubInventory = onSnapshot(collection(db, 'inventory'), (snap) => {
      setStats(prev => ({ ...prev, inventory: snap.size }));
    });
    const unsubRobotics = onSnapshot(collection(db, 'robotics'), (snap) => {
      setStats(prev => ({ ...prev, robotics: snap.size }));
      setLoading(false);
    });

    // Load settings
    const loadSettings = async () => {
      try {
        const settingsSnap = await getDocs(collection(db, 'settings'));
        if (!settingsSnap.empty) {
          const data = settingsSnap.docs[0].data();
          setFinancialBlur(data.financialBlur ?? true);
          setNotificationsEnabled(data.notificationsEnabled ?? true);
        }
      } catch (error) {
        console.error('Error loading settings:', error);
      }
    };
    loadSettings();

    return () => {
      unsubOrders();
      unsubInventory();
      unsubRobotics();
    };
  }, []);

  const handleSaveSettings = async () => {
    try {
      await setDoc(doc(db, 'settings', 'global'), {
        financialBlur,
        notificationsEnabled,
        updatedAt: serverTimestamp(),
        updatedBy: auth.currentUser?.uid
      }, { merge: true });
      
      await addDoc(collection(db, 'audit_logs'), {
        action: 'Settings Update',
        details: 'Updated global system configuration.',
        createdAt: serverTimestamp(),
        userId: auth.currentUser?.uid
      });
      
      setConfirmDialog({
        isOpen: true,
        type: 'success',
        title: 'Settings Saved',
        message: 'Your configuration has been updated successfully.',
        onConfirm: () => setConfirmDialog(prev => ({ ...prev, isOpen: false }))
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'settings');
    }
  };

  const handleGoogleDriveBackup = async () => {
    setBackupLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.addScope('https://www.googleapis.com/auth/drive.file');
      
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken;

      if (!token) {
        throw new Error('Failed to retrieve access token.');
      }

      const collectionsToBackup = ['orders', 'inventory', 'robotics'];
      const backupData: Record<string, any> = {};

      for (const colName of collectionsToBackup) {
        const snap = await getDocs(collection(db, colName));
        backupData[colName] = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      }

      const fileContent = JSON.stringify(backupData, null, 2);
      const fileMetadata = {
        name: `Grobe_Ledger_Backup_${new Date().toISOString().split('T')[0]}.json`,
        mimeType: 'application/json'
      };

      const boundary = '-------314159265358979323846';
      const delimiter = "\r\n--" + boundary + "\r\n";
      const close_delim = "\r\n--" + boundary + "--";

      const multipartRequestBody =
        delimiter +
        'Content-Type: application/json\r\n\r\n' +
        JSON.stringify(fileMetadata) +
        delimiter +
        'Content-Type: application/json\r\n\r\n' +
        fileContent +
        close_delim;

      const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': `multipart/related; boundary=${boundary}`
        },
        body: multipartRequestBody
      });

      if (!response.ok) {
        throw new Error('Failed to upload to Google Drive');
      }
      
      await addDoc(collection(db, 'audit_logs'), {
        action: 'Cloud Backup',
        details: 'Successfully backed up ledger data to Google Drive.',
        createdAt: serverTimestamp(),
        userId: auth.currentUser?.uid
      });
      
      setConfirmDialog({
        isOpen: true,
        type: 'success',
        title: 'Backup Complete',
        message: 'Data synced to Google Drive successfully.',
        onConfirm: () => setConfirmDialog(prev => ({ ...prev, isOpen: false }))
      });
    } catch (error: any) {
      console.error('Backup error:', error);
      setConfirmDialog({
        isOpen: true,
        type: 'alert',
        title: 'Backup Failed',
        message: error.message || 'Failed to complete backup. Please check your connection.',
        onConfirm: () => setConfirmDialog(prev => ({ ...prev, isOpen: false }))
      });
    } finally {
      setBackupLoading(false);
    }
  };

  const handlePurgeData = () => {
    setConfirmDialog({
      isOpen: true,
      type: 'confirm',
      title: 'Purge Ledger Data',
      message: 'CRITICAL WARNING: This will permanently delete ALL ledger data (Orders, Inventory, Students). This action cannot be undone. Proceed?',
      onConfirm: async () => {
        try {
          const collections = ['orders', 'inventory', 'robotics'];
          for (const colName of collections) {
            const snap = await getDocs(collection(db, colName));
            const batch = writeBatch(db);
            snap.docs.forEach((d) => batch.delete(d.ref));
            await batch.commit();
          }
          setConfirmDialog({
            isOpen: true,
            type: 'success',
            title: 'Data Purged',
            message: 'All ledger data has been purged successfully.',
            onConfirm: () => window.location.reload()
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, 'all');
          setConfirmDialog(prev => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const totalDocs = stats.orders + stats.inventory + stats.robotics;
  const capacityPercent = Math.min(Math.round((totalDocs / 100) * 100), 100); // Simulated capacity
  return (
    <div className="max-w-4xl space-y-10">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-4xl font-headline font-extrabold text-primary tracking-tight">System Configuration</h2>
          <p className="text-outline font-medium">Fine-tune the architectural engine and ledger preferences.</p>
        </div>
        <button 
          onClick={handleSaveSettings}
          className="flex items-center gap-2 px-6 py-3 bg-primary text-on-primary rounded-full font-bold shadow-lg shadow-primary/20 hover:scale-105 transition-transform"
        >
          <Save className="w-4 h-4" />
          Save All Changes
        </button>
      </div>

      {/* Sections */}
      <div className="space-y-12">
        {/* Profile Section */}
        <section className="space-y-4">
          <h3 className="text-xs font-black text-outline uppercase tracking-[0.2em] px-2">Identity & Access</h3>
          <div className="space-y-3">
            <SettingItem 
              icon={User} 
              title="Architect Profile" 
              description="Update your professional credentials and identity markers." 
            />
            <SettingItem 
              icon={Shield} 
              title="Security Protocols" 
              description="Two-factor authentication, session management, and encryption keys." 
            />
          </div>
        </section>

        {/* System Section */}
        <section className="space-y-4">
          <h3 className="text-xs font-black text-outline uppercase tracking-[0.2em] px-2">System Infrastructure</h3>
          <div className="space-y-3">
            <SettingItem 
              icon={Database} 
              title="Ledger Storage" 
              description={`Currently managing ${totalDocs} active architectural records across all modules.`} 
              action={
                <div className="flex items-center gap-4">
                  <span className="text-xs font-bold text-secondary">{capacityPercent}% Capacity</span>
                  <div className="w-20 h-1.5 bg-outline-variant/30 rounded-full overflow-hidden">
                    <div className="h-full bg-secondary" style={{ width: `${capacityPercent}%` }}></div>
                  </div>
                </div>
              }
            />
            <div className="flex items-center justify-between p-6 bg-surface-container-low rounded-xl border border-outline-variant/5 hover:border-primary/20 transition-all group cursor-pointer" onClick={handleGoogleDriveBackup}>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all">
                  <Cloud className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-headline font-bold text-on-surface">Cloud Sync</h4>
                  <p className="text-sm text-outline font-medium">
                    {backupLoading ? 'Backing up data...' : 'Configure Google Drive backups and real-time synchronization.'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-outline group-hover:text-primary transition-colors" />
            </div>
            <div className="flex items-center justify-between p-6 bg-surface-container-low rounded-xl border border-outline-variant/5">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center text-primary">
                  <Bell className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-headline font-bold text-on-surface">Notification Matrix</h4>
                  <p className="text-sm text-outline font-medium">Define critical alerts for budget overruns and supply chain delays.</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={notificationsEnabled} 
                  onChange={(e) => setNotificationsEnabled(e.target.checked)}
                />
                <div className="w-11 h-6 bg-outline-variant rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
          </div>
        </section>

        {/* Interface Section */}
        <section className="space-y-4">
          <h3 className="text-xs font-black text-outline uppercase tracking-[0.2em] px-2">Interface Preferences</h3>
          <div className="space-y-3">
            <SettingItem 
              icon={Smartphone} 
              title="Mobile Experience" 
              description="Optimize the ledger for high-density mobile viewing." 
            />
            <div className="flex items-center justify-between p-6 bg-surface-container-low rounded-xl border border-outline-variant/5">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center text-primary">
                  <SettingsIcon className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-headline font-bold text-on-surface">Financial Blur</h4>
                  <p className="text-sm text-outline font-medium">Automatically obscure monetary values in public spaces.</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={financialBlur} 
                  onChange={(e) => setFinancialBlur(e.target.checked)}
                />
                <div className="w-11 h-6 bg-outline-variant rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
          </div>
        </section>
      </div>

      {/* Danger Zone */}
      <div className="pt-10 border-t border-outline-variant/10">
        <div className="p-8 bg-error/5 rounded-2xl border border-error/20 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="space-y-1 text-center md:text-left">
            <h4 className="font-headline font-bold text-error">Danger Zone</h4>
            <p className="text-sm text-error/70 font-medium">Permanent actions that cannot be reversed. Exercise extreme caution.</p>
          </div>
          <button 
            onClick={handlePurgeData}
            className="px-8 py-3 bg-error text-white font-bold rounded-full shadow-lg shadow-error/20 hover:scale-105 transition-transform flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Purge All Ledger Data
          </button>
        </div>
      </div>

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
