import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../lib/utils';

export type ConfirmDialogType = 'confirm' | 'alert' | 'success';

interface ConfirmDialogProps {
  isOpen: boolean;
  type: ConfirmDialogType;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel?: () => void;
}

export function ConfirmDialog({
  isOpen,
  type,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel
}: ConfirmDialogProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCancel || onConfirm}
            className="absolute inset-0 bg-on-surface/40 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="relative w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-2xl overflow-hidden border border-outline-variant/10 p-6"
          >
            <div className="flex flex-col items-center text-center">
              <div className={cn(
                "w-16 h-16 rounded-full flex items-center justify-center mb-4",
                type === 'confirm' ? "bg-error/10 text-error" : 
                type === 'success' ? "bg-secondary/10 text-secondary" : 
                "bg-primary/10 text-primary"
              )}>
                {type === 'confirm' && <AlertTriangle className="w-8 h-8" />}
                {type === 'success' && <CheckCircle2 className="w-8 h-8" />}
                {type === 'alert' && <Info className="w-8 h-8" />}
              </div>
              
              <h3 className="text-xl font-headline font-black text-on-surface mb-2">
                {title}
              </h3>
              <p className="text-outline text-sm mb-8">
                {message}
              </p>
              
              <div className="flex w-full gap-3">
                {type === 'confirm' && onCancel && (
                  <button 
                    onClick={onCancel}
                    className="flex-1 py-3 px-4 rounded-xl font-bold bg-surface-container-high text-on-surface hover:bg-surface-container transition-colors"
                  >
                    {cancelText}
                  </button>
                )}
                <button 
                  onClick={onConfirm}
                  className={cn(
                    "flex-1 py-3 px-4 rounded-xl font-bold text-white shadow-lg transition-all hover:translate-y-[-2px] active:scale-95",
                    type === 'confirm' ? "bg-error shadow-error/20" : 
                    type === 'success' ? "bg-secondary shadow-secondary/20" : 
                    "bg-primary shadow-primary/20"
                  )}
                >
                  {confirmText}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
