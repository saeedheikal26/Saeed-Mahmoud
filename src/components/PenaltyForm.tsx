import React, { useState } from 'react';
import { useI18n } from '../lib/i18n';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { OperationType, handleFirestoreError } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, CheckCircle2, ChevronRight, ChevronDown, FileText, Send, X } from 'lucide-react';

interface PenaltyFormProps {
  onSuccess: () => void;
  onCancel: () => void;
  userProfile: any;
}

export default function PenaltyForm({ onSuccess, onCancel, userProfile }: PenaltyFormProps) {
  const { t, lang, isRTL } = useI18n();
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    employeeName: '',
    employeeId: '',
    department: '',
    workLocation: '',
    type: 'administrative',
    value: '',
    reason: '',
    date: new Date().toISOString().split('T')[0]
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const penaltyData = {
        ...formData,
        submittedBy: auth.currentUser?.uid,
        submittedByName: userProfile?.name || auth.currentUser?.displayName || auth.currentUser?.email,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      await addDoc(collection(db, 'penalties'), penaltyData);
      setSubmitted(true);
      if (userProfile?.role === 'hr') {
        onSuccess();
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'penalties', auth);
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white border border-slate-200 rounded-3xl p-12 text-center shadow-sm max-w-xl mx-auto"
      >
        <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 size={40} />
        </div>
        <h2 className="text-3xl font-black text-slate-900 mb-4">{lang === 'ar' ? 'تم إرسال الطلب بنجاح' : 'Request Submitted Successfully'}</h2>
        <p className="text-slate-500 font-medium mb-8">
          {lang === 'ar' ? 'تم إرسال طلب الجزاء إلى قسم الموارد البشرية للمراجعة.' : 'The penalty request has been sent to HR for review.'}
        </p>
        <button
          onClick={() => {
            setFormData({
              employeeName: '',
              employeeId: '',
              department: '',
              workLocation: '',
              type: 'administrative',
              value: '',
              reason: '',
              date: new Date().toISOString().split('T')[0]
            });
            setSubmitted(false);
          }}
          className="px-8 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary-hover transition-all shadow-lg shadow-primary/20"
        >
          {lang === 'ar' ? 'إرسال طلب آخر' : 'Submit Another Request'}
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden"
    >
      <div className="border-b border-slate-200 px-8 py-6 flex justify-between items-center bg-slate-50">
        <div>
          <h2 className="text-xl font-black text-slate-800 flex items-center gap-3">
            <div className="w-8 h-8 bg-primary/10 text-primary rounded-lg flex items-center justify-center">
              <FileText size={18} />
            </div>
            {t('new_request')}
          </h2>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 ml-11 rtl:ml-0 rtl:mr-11">
            Submit a new employee accountability record
          </p>
        </div>
        <button onClick={onCancel} className="p-2 hover:bg-slate-200 rounded-xl transition-colors">
          <X size={20} className="text-slate-400" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">{t('employee_name')} *</label>
            <input
              required
              value={formData.employeeName}
              onChange={e => setFormData({ ...formData, employeeName: e.target.value })}
              className="w-full px-5 py-3.5 rounded-xl border-2 border-slate-100 focus:border-primary bg-slate-50 focus:bg-white outline-none transition-all font-medium text-sm"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">{t('employee_id')}</label>
            <input
              value={formData.employeeId}
              onChange={e => setFormData({ ...formData, employeeId: e.target.value })}
              className="w-full px-5 py-3.5 rounded-xl border-2 border-slate-100 focus:border-primary bg-slate-50 focus:bg-white outline-none transition-all font-medium text-sm"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">{t('department')}</label>
            <input
              value={formData.department}
              onChange={e => setFormData({ ...formData, department: e.target.value })}
              className="w-full px-5 py-3.5 rounded-xl border-2 border-slate-100 focus:border-primary bg-slate-50 focus:bg-white outline-none transition-all font-medium text-sm"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">{t('work_location')} *</label>
            <input
              required
              value={formData.workLocation}
              onChange={e => setFormData({ ...formData, workLocation: e.target.value })}
              className="w-full px-5 py-3.5 rounded-xl border-2 border-slate-100 focus:border-primary bg-slate-50 focus:bg-white outline-none transition-all font-medium text-sm"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">{t('penalty_type')} *</label>
            <div className="relative">
              <select
                value={formData.type}
                onChange={e => setFormData({ ...formData, type: e.target.value })}
                className="w-full px-5 py-3.5 rounded-xl border-2 border-slate-100 focus:border-primary bg-slate-50 focus:bg-white outline-none appearance-none transition-all font-bold text-sm"
              >
                <option value="administrative">{t('administrative')}</option>
                <option value="warning">{t('warning')}</option>
                <option value="final_warning">{t('final_warning')}</option>
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">{t('date')} *</label>
            <input
              type="date"
              required
              value={formData.date}
              onChange={e => setFormData({ ...formData, date: e.target.value })}
              className="w-full px-5 py-3.5 rounded-xl border-2 border-slate-100 focus:border-primary bg-slate-50 focus:bg-white outline-none transition-all font-medium text-sm"
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">{t('penalty_value')} *</label>
            <input
              required
              value={formData.value}
              placeholder="e.g. 100 EGP or 3 days deduction"
              onChange={e => setFormData({ ...formData, value: e.target.value })}
              className="w-full px-5 py-3.5 rounded-xl border-2 border-slate-100 focus:border-primary bg-slate-50 focus:bg-white outline-none transition-all font-bold text-sm"
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">{t('reason')} *</label>
            <textarea
              required
              rows={4}
              value={formData.reason}
              onChange={e => setFormData({ ...formData, reason: e.target.value })}
              className="w-full px-5 py-4 rounded-xl border-2 border-slate-100 focus:border-primary bg-slate-50 focus:bg-white outline-none transition-all resize-none text-sm font-medium"
            />
          </div>
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="flex items-center gap-3 p-5 bg-rose-50 text-rose-700 rounded-xl text-xs font-bold border border-rose-100"
          >
            <AlertCircle size={18} />
            {error}
          </motion.div>
        )}

        <div className="flex flex-col sm:flex-row gap-4 pt-6">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 bg-primary text-white py-4 rounded-xl font-bold flex items-center justify-center gap-3 hover:bg-primary-hover transition-all disabled:opacity-50 shadow-lg shadow-primary/20 uppercase tracking-widest text-xs"
          >
            {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Send size={18} />}
            {t('submit')}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-10 py-4 rounded-xl font-bold border-2 border-slate-100 text-slate-500 hover:bg-slate-50 transition-all uppercase tracking-widest text-xs"
          >
            {t('cancel')}
          </button>
        </div>
      </form>
    </motion.div>
  );
}
