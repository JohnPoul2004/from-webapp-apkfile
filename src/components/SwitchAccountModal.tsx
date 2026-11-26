import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, RefreshCw, AlertCircle, User, Plus } from 'lucide-react';
import { collection, getDocs, query, limit } from 'firebase/firestore';
import { db } from '../firebase';

interface SwitchAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: any;
  onAddAccount: () => void;
}

interface AccountOption {
  uid: string;
  fullName: string;
  email: string;
}

export default function SwitchAccountModal({ isOpen, onClose, currentUser, onAddAccount }: SwitchAccountModalProps) {
  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && currentUser) {
      setLoading(true);
      getDocs(query(collection(db, 'users'), limit(10)))
        .then((snapshot) => {
          const fetchedAccounts: AccountOption[] = [];
          snapshot.forEach((doc) => {
            const data = doc.data();
            fetchedAccounts.push({
              uid: doc.id,
              fullName: data.fullName || data.username || 'Unknown',
              email: data.email || ''
            });
          });
          setAccounts(fetchedAccounts.filter(acc => acc.uid !== currentUser?.uid));
        })
        .catch((err) => {
          if (err.code !== 'permission-denied') {
            console.warn('Error fetching accounts:', err);
          }
          setAccounts([]);
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen, currentUser]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-0 z-[101] flex items-center justify-center p-4"
          >
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl w-full max-w-sm shadow-2xl p-6 relative">
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <X size={20} />
              </button>
              
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-2xl bg-indigo-100 dark:bg-indigo-950/40 flex items-center justify-center text-indigo-600 mb-4">
                  <RefreshCw size={32} />
                </div>
                <h3 className="text-xl font-black text-zinc-900 dark:text-zinc-50 mb-2">Switch Account</h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
                  Select an account you would like to switch to.
                </p>
                
                <div className="w-full space-y-3">
                  {loading ? (
                    <div className="text-sm text-zinc-500">Loading accounts...</div>
                  ) : accounts.length > 0 ? (
                    accounts.map((acc) => (
                      <button 
                        key={acc.uid}
                        onClick={() => {
                          console.log('Switching to', acc.uid);
                          onClose();
                        }}
                        className="w-full py-3 px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-sm font-semibold text-zinc-700 dark:text-zinc-200 flex items-center gap-3"
                      >
                        <User size={16} />
                        <div className="flex-1 text-left">
                          <div className="font-bold">{acc.fullName}</div>
                          <div className="text-xs text-zinc-500">{acc.email}</div>
                        </div>
                      </button>
                    ))
                  ) : (
                    <div className="text-sm text-zinc-500">No other accounts available to switch.</div>
                  )}

                  <button
                    onClick={() => {
                      onAddAccount();
                    }}
                    className="w-full py-3 px-4 rounded-xl border border-dashed border-zinc-400 dark:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-sm font-semibold text-zinc-600 dark:text-zinc-300 flex items-center justify-center gap-2"
                  >
                    <Plus size={16} />
                    Add Account
                  </button>
                </div>

                <div className="mt-6 flex items-center gap-2 text-zinc-400 text-xs font-medium">
                  <AlertCircle size={14} />
                  <span>Only accounts linked to this device can be switched.</span>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
