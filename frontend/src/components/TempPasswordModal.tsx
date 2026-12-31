'use client';

import React, { useState } from 'react';
import { Check, Copy, ShieldAlert } from 'lucide-react';
import { Modal } from './Modal';

interface TempPasswordModalProps {
  open: boolean;
  onClose: () => void;
  employeeName: string;
  employeeEmail: string;
  employeeCode: string;
  temporaryPassword: string;
  mode: 'created' | 'reset';
}

export function TempPasswordModal({
  open,
  onClose,
  employeeName,
  employeeEmail,
  employeeCode,
  temporaryPassword,
  mode
}: TempPasswordModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        `Email: ${employeeEmail}\nTemporary Password: ${temporaryPassword}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'created' ? 'Employee Account Created' : 'Temporary Password Generated'}
      subtitle="Share these credentials securely with the employee. This password is shown only once."
    >
      <div className="space-y-4">
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-900 leading-relaxed">
            For security, temporary passwords are hashed immediately with bcrypt and cannot be
            retrieved again after closing this window. The employee will be forced to set a new
            password upon their first login.
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5 text-sm">
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Employee</span>
            <span className="font-semibold text-navy-900">
              {employeeName} ({employeeCode})
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Login Email</span>
            <span className="font-mono text-xs sm:text-sm font-medium text-navy-900">
              {employeeEmail}
            </span>
          </div>
          <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
            <span className="text-slate-500">Temporary Password</span>
            <span className="font-mono text-base font-bold text-navy-900 bg-white px-3 py-1 rounded-lg border border-navy-200 select-all">
              {temporaryPassword}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border border-navy-200 text-navy-800 hover:bg-navy-50 transition-colors"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Copied Credentials!' : 'Copy Login Details'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-lg text-sm font-semibold bg-navy-900 text-white hover:bg-navy-800 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}
