/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Shield, Lock, Activity, Mail } from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import Markdown from 'react-markdown';

export default function InfoPage() {
  const { type } = useParams<{ type: string }>();
  const navigate = useNavigate();
  const [content, setContent] = useState<string>('');
  const [title, setTitle] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!type) return;
    
    const docRef = doc(db, 'info_pages', type);
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setTitle(data.title || type.charAt(0).toUpperCase() + type.slice(1));
        setContent(data.content || '');
      } else {
        setTitle(type.charAt(0).toUpperCase() + type.slice(1));
        setContent('# No Content Found\nPlease add content for this page in the `info_pages` collection in Firestore.');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [type]);

  const getIcon = () => {
    switch (type) {
      case 'privacy': return <Lock className="w-8 h-8" />;
      case 'security': return <Shield className="w-8 h-8" />;
      case 'status': return <Activity className="w-8 h-8" />;
      case 'contact': return <Mail className="w-8 h-8" />;
      default: return <Shield className="w-8 h-8" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface font-body text-on-surface p-6">
      <div className="max-w-4xl mx-auto space-y-12 py-12">
        <button 
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-primary font-bold hover:gap-3 transition-all"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>

        <header className="space-y-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-2xl text-primary">
            {getIcon()}
          </div>
          <h1 className="text-5xl font-headline font-black tracking-tight text-on-surface">{title}</h1>
        </header>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="prose prose-invert max-w-none bg-surface-container-low p-10 rounded-3xl border border-outline-variant/10 shadow-xl"
        >
          <div className="markdown-body">
            <Markdown>{content}</Markdown>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
