import React, { useState, useEffect } from 'react';
import { useI18n } from '../lib/i18n';
import { db, auth } from '../lib/firebase';
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, serverTimestamp, addDoc } from 'firebase/firestore';
import { OperationType, handleFirestoreError, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Filter, Search, Download, Printer, CheckCircle2, 
  Clock, XCircle, ChevronDown, MoreHorizontal, 
  Plus, Calendar, MapPin, Building2, User as UserIcon, Archive
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';

interface DashboardProps {
  userProfile: any;
  onNewRequest: () => void;
}

export default function Dashboard({ userProfile, onNewRequest }: DashboardProps) {
  const { t, lang, isRTL } = useI18n();
  const [penalties, setPenalties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedPenalty, setSelectedPenalty] = useState<any | null>(null);
  const [hrComment, setHrComment] = useState('');

  const isHR = userProfile?.role === 'hr';

  useEffect(() => {
    let q;
    if (isHR) {
      q = query(collection(db, 'penalties'), orderBy('createdAt', 'desc'));
    } else {
      q = query(
        collection(db, 'penalties'), 
        where('submittedBy', '==', auth.currentUser?.uid),
        orderBy('createdAt', 'desc')
      );
    }

    const unsubscribe = onSnapshot(q, 
      (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setPenalties(docs);
        setLoading(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'penalties', auth);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [isHR]);

  const filteredPenalties = penalties.filter(p => {
    const matchesSearch = p.employeeName.toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === 'all' || p.type === filterType;
    const matchesStatus = filterStatus === 'all' || p.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  const exportToExcel = () => {
    const dataToExport = filteredPenalties.map(p => ({
      [t('employee_name')]: p.employeeName,
      [t('employee_id')]: p.employeeId || '-',
      [t('department')]: p.department || '-',
      [t('work_location')]: p.workLocation,
      [t('penalty_type')]: t(p.type),
      [t('penalty_value')]: p.value,
      [t('reason')]: p.reason,
      [t('date')]: p.date,
      [t('submitted_by')]: p.submittedByName,
      [t('status')]: t(p.status),
      [t('hr_comments')]: p.hrComments || '-'
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Penalties");
    XLSX.writeFile(wb, `HR_Penalties_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
  };

  const updateStatus = async (id: string, newStatus: 'approved' | 'rejected') => {
    try {
      // 1. Update the penalty document
      await updateDoc(doc(db, 'penalties', id), {
        status: newStatus,
        hrComments: hrComment,
        updatedAt: serverTimestamp()
      });

      // 2. Create an audit log entry
      await addDoc(collection(db, 'auditLogs'), {
        action: newStatus === 'approved' ? 'approve_penalty' : 'reject_penalty',
        penaltyId: id,
        performedBy: auth.currentUser?.uid,
        performedByName: userProfile?.name || auth.currentUser?.email,
        comments: hrComment,
        timestamp: serverTimestamp()
      }).catch(err => {
        console.error("Failed to create audit log:", err);
        // We don't throw here to avoid blocking the UI if log fails but update succeeded
      });

      setSelectedPenalty(null);
      setHrComment('');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'penalties', auth);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return <CheckCircle2 className="text-[#10B981]" size={16} />;
      case 'rejected': return <XCircle className="text-[#EF4444]" size={16} />;
      default: return <Clock className="text-[#F59E0B]" size={16} />;
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Page Title & Actions */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">{isHR ? t('hr_view') : t('manager_view')}</h2>
          <p className="text-slate-500 mt-1 font-medium italic">
            {isHR 
              ? (lang === 'ar' ? 'مراجعة ومعالجة طلبات الجزاءات المرفوعة من المديرين' : 'Review and process penalty requests from managers')
              : (lang === 'ar' ? 'تتبع وإدارة طلباتك المقدمة' : 'Track and manage your submitted requests')
            }
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          {isHR && (
            <button
              onClick={exportToExcel}
              className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200"
            >
              <Download size={18} />
              <span>{t('export_excel')}</span>
            </button>
          )}
          {!isHR && (
            <button
              onClick={onNewRequest}
              className="flex items-center gap-2 px-8 py-3 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary-hover transition-all shadow-lg shadow-primary/20"
            >
              <Plus size={20} />
              {t('new_request')}
            </button>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t('pending'), count: penalties.filter(p => p.status === 'pending').length, color: 'text-orange-600', bg: 'bg-white' },
          { label: t('approved'), count: penalties.filter(p => p.status === 'approved').length, color: 'text-emerald-600', bg: 'bg-white' },
          { label: t('rejected'), count: penalties.filter(p => p.status === 'rejected').length, color: 'text-rose-600', bg: 'bg-white' },
          { label: lang === 'ar' ? 'إجمالي الطلبات' : 'Total Requests', count: penalties.length, color: 'text-slate-800', bg: 'bg-white' },
        ].map((stat, i) => (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            key={stat.label}
            className={cn(
              "p-5 rounded-2xl border border-slate-200 shadow-sm transition-all hover:shadow-md",
              stat.bg
            )}
          >
            <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mb-1">{stat.label}</p>
            <p className={cn("text-3xl font-black", stat.color)}>{stat.count}</p>
          </motion.div>
        ))}
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col lg:flex-row gap-4 shadow-sm">
        <div className="relative flex-1">
          <Search className={cn("absolute top-1/2 -translate-y-1/2 text-slate-400", isRTL ? "right-4" : "left-4")} size={18} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={t('search')}
            className={cn(
              "w-full py-3 bg-slate-50 rounded-xl border-transparent focus:bg-white focus:border-primary focus:ring-0 outline-none transition-all text-sm",
              isRTL ? "pr-12 pl-4" : "pl-12 pr-4"
            )}
          />
        </div>
        
        <div className="flex flex-wrap gap-2">
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="px-5 py-3 bg-slate-50 border-transparent rounded-xl text-sm font-bold outline-none cursor-pointer hover:bg-slate-100 transition-colors focus:bg-white focus:border-primary"
          >
            <option value="all">{t('status')}</option>
            <option value="pending">{t('pending')}</option>
            <option value="approved">{t('approved')}</option>
            <option value="rejected">{t('rejected')}</option>
          </select>
          
          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
            className="px-5 py-3 bg-slate-50 border-transparent rounded-xl text-sm font-bold outline-none cursor-pointer hover:bg-slate-100 transition-colors focus:bg-white focus:border-primary"
          >
            <option value="all">{t('penalty_type')}</option>
            <option value="administrative">{t('administrative')}</option>
            <option value="warning">{t('warning')}</option>
            <option value="final_warning">{t('final_warning')}</option>
          </select>
        </div>
      </div>

      {/* Requests Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-16 flex justify-center">
            <div className="w-10 h-10 border-4 border-slate-200 border-t-primary rounded-full animate-spin" />
          </div>
        ) : filteredPenalties.length === 0 ? (
          <div className="p-20 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
              <Archive size={32} />
            </div>
            <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">No records match your criteria</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] font-black uppercase tracking-widest text-left rtl:text-right">
                  <th className="px-6 py-5">{lang === 'ar' ? 'الموظف' : 'Employee'}</th>
                  <th className="px-6 py-5">{t('penalty_type')}</th>
                  <th className="px-6 py-5">{t('date')}</th>
                  <th className="px-6 py-5 text-center">{t('status')}</th>
                  <th className="px-6 py-5 font-bold uppercase tracking-widest">{t('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPenalties.map((p) => (
                  <motion.tr 
                    key={p.id}
                    layoutId={p.id}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    onClick={() => setSelectedPenalty(p)}
                  >
                    <td className="px-6 py-5">
                      <div className="font-bold text-slate-900 group-hover:text-primary transition-colors">{p.employeeName}</div>
                      <div className="text-[10px] text-slate-400 mt-1 font-bold uppercase tracking-tighter">ID: {p.employeeId || 'N/A'} • {p.department || p.workLocation}</div>
                    </td>
                    <td className="px-6 py-5">
                      <span className={cn(
                        "px-2.5 py-1 rounded font-bold text-[10px] uppercase tracking-wider",
                        p.type === 'final_warning' ? "bg-rose-50 text-rose-700" :
                        p.type === 'warning' ? "bg-amber-50 text-amber-700" :
                        "bg-slate-100 text-slate-600"
                      )}>
                        {t(p.type)}
                      </span>
                    </td>
                    <td className="px-6 py-5 text-slate-500 font-medium">
                      {p.date}
                    </td>
                    <td className="px-6 py-5 text-center">
                      <span className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-black uppercase tracking-widest",
                        p.status === 'approved' ? "bg-emerald-50 border-emerald-100 text-emerald-700" : 
                        p.status === 'rejected' ? "bg-rose-50 border-rose-100 text-rose-700" : 
                        "bg-orange-50 border-orange-100 text-orange-700"
                      )}>
                        {p.status === 'approved' && <CheckCircle2 size={12} />}
                        {p.status === 'rejected' && <XCircle size={12} />}
                        {p.status === 'pending' && <Clock size={12} />}
                        {t(p.status)}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <button className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-primary/10 hover:text-primary transition-all">
                        {isHR ? 'Review' : 'View'}
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Penalty Detail Modal - also styled to Geometric theme */}
      <AnimatePresence>
        {selectedPenalty && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedPenalty(null)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-8 md:p-10 overflow-y-auto">
                <div className="flex justify-between items-start mb-10">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-primary/10 text-primary rounded-2xl flex items-center justify-center">
                       <UserIcon size={32} />
                    </div>
                    <div>
                      <h3 className="text-3xl font-black text-slate-900 tracking-tight leading-none">{selectedPenalty.employeeName}</h3>
                      <p className="text-slate-400 font-black uppercase tracking-[0.2em] text-[10px] mt-2">
                        {t('penalty_type')}: {t(selectedPenalty.type)}
                      </p>
                    </div>
                  </div>
                  <div className={cn(
                    "px-5 py-2 rounded-full text-[11px] font-black uppercase tracking-widest border-2",
                    selectedPenalty.status === 'approved' ? "bg-emerald-50 border-emerald-100 text-emerald-700" :
                    selectedPenalty.status === 'rejected' ? "bg-rose-50 border-rose-100 text-rose-700" :
                    "bg-orange-50 border-orange-100 text-orange-700"
                  )}>
                    {t(selectedPenalty.status)}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-8 mb-10">
                  <div className="space-y-6">
                    <div className="group">
                      <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">{t('employee_id')}</div>
                      <div className="text-slate-900 font-bold bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-100">{selectedPenalty.employeeId || '-'}</div>
                    </div>
                    <div className="group">
                      <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">{t('department')}</div>
                      <div className="text-slate-900 font-bold bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-100">{selectedPenalty.department || '-'}</div>
                    </div>
                  </div>
                  <div className="space-y-6">
                    <div className="group">
                      <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">{t('work_location')}</div>
                      <div className="text-slate-900 font-bold bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-100">{selectedPenalty.workLocation}</div>
                    </div>
                    <div className="group">
                      <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">{t('date')}</div>
                      <div className="text-slate-900 font-bold bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-100">{selectedPenalty.date}</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-8">
                  <div className="relative">
                    <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">{t('reason')}</div>
                    <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 text-slate-700 leading-relaxed italic whitespace-pre-wrap">
                      "{selectedPenalty.reason}"
                    </div>
                  </div>
                  
                  <div className="bg-primary p-8 rounded-2xl shadow-xl shadow-primary/10 text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 translate-x-16" />
                    <div className="relative z-10">
                       <div className="text-[10px] font-black uppercase tracking-widest opacity-60 mb-2">{t('penalty_value')}</div>
                       <p className="font-black text-4xl tracking-tighter leading-none">{selectedPenalty.value}</p>
                    </div>
                  </div>

                  {selectedPenalty.hrComments && (
                    <div className="p-6 bg-emerald-50 rounded-2xl text-emerald-900 border border-emerald-100">
                      <div className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-3">{t('hr_comments')}</div>
                      <p className="text-sm font-bold italic leading-relaxed">"{selectedPenalty.hrComments}"</p>
                    </div>
                  )}

                  {isHR && selectedPenalty.status === 'pending' && (
                    <div className="pt-10 border-t border-slate-100 space-y-6">
                      <div className="space-y-3">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">{t('hr_comments')}</label>
                        <textarea
                          placeholder="Provide reasoning for your decision..."
                          value={hrComment}
                          onChange={e => setHrComment(e.target.value)}
                          className="w-full px-6 py-4 rounded-2xl bg-slate-50 border-transparent focus:bg-white focus:border-primary outline-none transition-all resize-none h-32 text-sm font-medium"
                        />
                      </div>
                      <div className="flex gap-4">
                        <button
                          onClick={() => updateStatus(selectedPenalty.id, 'approved')}
                          className="flex-1 bg-emerald-600 text-white py-4 rounded-xl font-bold hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-100"
                        >
                          <CheckCircle2 size={20} />
                          {t('approved')}
                        </button>
                        <button
                          onClick={() => updateStatus(selectedPenalty.id, 'rejected')}
                          className="flex-1 bg-white border-2 border-rose-600 text-rose-600 py-4 rounded-xl font-bold hover:bg-rose-50 transition-all flex items-center justify-center gap-2"
                        >
                          <XCircle size={20} />
                          {t('rejected')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="px-8 py-5 border-t border-slate-100 flex justify-end bg-slate-50/50">
                <button
                  onClick={() => setSelectedPenalty(null)}
                  className="px-8 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-xs uppercase tracking-widest hover:bg-slate-50 transition-all"
                >
                  {t('cancel')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
