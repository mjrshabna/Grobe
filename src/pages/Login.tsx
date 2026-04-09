/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogIn, ShieldCheck, Mail } from 'lucide-react';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail
} from 'firebase/auth';
import { auth } from '../firebase';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      navigate('/dashboard');
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/operation-not-allowed') {
        setError('Google Sign-In is not enabled in the Firebase Console. Please enable it in Authentication > Sign-in method.');
      } else {
        setError(err.message || 'Failed to sign in with Google');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      if (mode === 'signin') {
        await signInWithEmailAndPassword(auth, email, password);
        navigate('/dashboard');
      } else if (mode === 'signup') {
        await createUserWithEmailAndPassword(auth, email, password);
        navigate('/dashboard');
      } else if (mode === 'forgot') {
        await sendPasswordResetEmail(auth, email);
        setMessage('Password reset email sent! Please check your inbox.');
        setMode('signin');
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/operation-not-allowed') {
        setError('This sign-in method is not enabled in the Firebase Console.');
      } else {
        setError(err.message || 'Authentication failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md bg-surface-container-lowest rounded-3xl p-10 shadow-2xl shadow-primary/5 border border-outline-variant/10"
      >
        <div className="text-center space-y-4 mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-2xl text-primary mb-2">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-headline font-black text-primary tracking-tight">
            {mode === 'signin' ? 'Welcome Back' : mode === 'signup' ? 'Create Account' : 'Reset Password'}
          </h1>
          <p className="text-outline text-sm font-medium">
            {mode === 'signin' ? 'Access your Grobe dashboard' : mode === 'signup' ? 'Start your innovation journey' : 'Recover your access'}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-error/10 border border-error/20 rounded-xl text-error text-sm font-medium">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-6 p-4 bg-secondary/10 border border-secondary/20 rounded-xl text-secondary text-sm font-medium">
            {message}
          </div>
        )}

        <div className="space-y-4">
          {mode === 'signin' && (
            <>
              <button 
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full py-4 bg-surface-container-low text-on-surface font-bold rounded-xl border border-outline-variant/20 flex items-center justify-center gap-3 hover:bg-surface-container transition-all disabled:opacity-50"
              >
                <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
                Sign in with Google
              </button>

              <div className="relative py-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-outline-variant/20"></div>
                </div>
                <div className="relative flex justify-center text-xs uppercase tracking-widest text-outline font-black bg-surface-container-lowest px-4">
                  Or use email
                </div>
              </div>
            </>
          )}

          <form onSubmit={handleEmailAction} className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-black text-outline uppercase tracking-widest">Email Address</label>
              <input 
                type="email" 
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="innovator@grobe.in"
                className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
              />
            </div>

            {mode !== 'forgot' && (
              <div className="space-y-2">
                <label className="text-xs font-black text-outline uppercase tracking-widest">Password</label>
                <input 
                  type="password" 
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your secure password"
                  className="w-full px-4 py-3 bg-surface-container-low border-none rounded-xl focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                />
              </div>
            )}

            <button 
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-primary text-on-primary font-bold rounded-xl shadow-lg shadow-primary/20 flex items-center justify-center gap-2 hover:translate-y-[-2px] active:scale-95 transition-all disabled:opacity-50"
            >
              <LogIn className="w-5 h-5" />
              {loading ? 'Processing...' : mode === 'signin' ? 'Sign In to Grobe' : mode === 'signup' ? 'Create Account' : 'Send Reset Link'}
            </button>
          </form>
        </div>

        <div className="mt-8 pt-8 border-t border-outline-variant/10 flex flex-col gap-4 text-center">
          {mode === 'signin' ? (
            <>
              <button 
                onClick={() => setMode('forgot')}
                className="text-sm font-bold text-primary hover:underline underline-offset-4"
              >
                Forgot your credentials?
              </button>
              <button 
                onClick={() => setMode('signup')}
                className="text-sm font-bold text-outline hover:text-primary transition-colors"
              >
                New user? <span className="text-primary hover:underline">Sign up here</span>
              </button>
            </>
          ) : (
            <button 
              onClick={() => setMode('signin')}
              className="text-sm font-bold text-primary hover:underline underline-offset-4"
            >
              Back to Sign In
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
