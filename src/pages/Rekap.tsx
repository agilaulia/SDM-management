import React, { useState, useCallback } from 'react';
import { useStore } from '../store';
import { 
  FileText, 
  Download, 
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Sparkles,
  AlertCircle,
  X,
  UserRound,
  Users,
  Trash2,
  TriangleAlert
} from 'lucide-react';
import { format, addDays, subDays, subHours, isSameDay } from 'date-fns';
import { id } from 'date-fns/locale';
import { OPERATIONAL_ROLES, ShiftType } from '../types';

const Rekap: React.FC = () => {
  const { schedules, employees, updateScheduleEntry, setSchedules } = useStore();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [prompt, setPrompt] = useState('');
  const [feedback, setFeedback] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{ show: boolean; ship: string }>({ show: false, ship: '' });

  const dateStr = format(selectedDate, 'yyyy-MM-dd');
  
  // Filter schedules for the selected date
  const daySchedules = schedules.filter(s => s.date === dateStr);

  // Group by shipName
  const ships = Array.from(new Set(daySchedules.map(s => s.shipName || 'Unknown Vessel')));

  const getEmployeesForRole = (ship: string, role: string, type: 'Shift 1' | 'Shift 2' | 'Shift 3') => {
    return daySchedules
      .filter(s => (s.shipName || 'Unknown Vessel') === ship && s.shiftType === type && s.role === role)
      .map(s => s.employeeName);
  };

  const handleReplacement = () => {
    if (!prompt) return;

    // Pattern: "[Nama Kapal], [Nama Orang]"
    const parts = prompt.split(',').map(p => p.trim());

    if (parts.length < 2) {
      setFeedback({ message: 'Input tidak terbaca. Contoh: "MV Berkah, Budi"', type: 'error' });
      return;
    }

    const targetShipName = parts[0];
    const targetName = parts[1];

    // 1. Find the entry to replace
    const entryToReplace = daySchedules.find(s => 
      s.employeeName.toLowerCase().includes(targetName.toLowerCase()) && 
      (s.shipName || '').toLowerCase().includes(targetShipName.toLowerCase())
    );

    if (!entryToReplace) {
      setFeedback({ message: `Tidak ditemukan ${targetName} di kapal ${targetShipName} pada hari ini.`, type: 'error' });
      return;
    }

    const targetShift = entryToReplace.shiftType;

    // 2. Find replacement pool
    // Same division, not working on this date, meets rotation constraints
    const colleagues = employees.filter(e => e.division === entryToReplace.division && e.name !== entryToReplace.employeeName);
    
    // Who is NOT working today?
    const workingToday = new Set(daySchedules.map(s => s.employeeId));
    const availableColleagues = colleagues.filter(e => !workingToday.has(e.id));

    // Enforce Rotation constraints (simplified replicate of scheduler.ts logic)
    const prevDate = format(subDays(selectedDate, 1), 'yyyy-MM-dd');
    const yesterdaySchedules = schedules.filter(s => s.date === prevDate);

    const meetConstraints = availableColleagues.filter(e => {
      const prevEntry = yesterdaySchedules.find(s => s.employeeId === e.id);
      const prevShift = prevEntry?.shiftType;

      // HARD CONSTRAINTS (SOP)
      if (targetShift === 'Shift 1' && (prevShift === 'Shift 1' || prevShift === 'Shift 3')) return false;
      if (targetShift === 'Shift 2' && prevShift === 'Shift 2') return false;
      if (targetShift === 'Shift 3' && prevShift === 'Shift 3') return false;

      return true;
    });

    if (meetConstraints.length === 0) {
      setFeedback({ message: 'Tidak ada pengganti yang tersedia memenuhi batasan rotasi.', type: 'error' });
      return;
    }

    // Scoring system for preferred rotation: S3 -> S2 -> S1 -> Off -> S3
    meetConstraints.sort((a, b) => {
      const prevA = yesterdaySchedules.find(s => s.employeeId === a.id)?.shiftType;
      const prevB = yesterdaySchedules.find(s => s.employeeId === b.id)?.shiftType;
      
      const getRotationScore = (current: ShiftType, prev?: ShiftType) => {
        if (current === 'Shift 1') {
          if (prev === 'Shift 2') return 100;
          if (!prev) return 50;
          return 0;
        }
        if (current === 'Shift 2') {
          if (prev === 'Shift 3') return 100;
          if (!prev) return 50;
          return 0;
        }
        if (current === 'Shift 3') {
          if (!prev) return 100;
          if (prev === 'Shift 1') return 50;
          return 0;
        }
        return 0;
      };

      const scoreA = getRotationScore(targetShift, prevA);
      const scoreB = getRotationScore(targetShift, prevB);
      
      if (scoreA !== scoreB) return scoreB - scoreA;
      
      // Tie-break with total shift counts for fairness (kebagian rata)
      const countA = schedules.filter(s => s.employeeId === a.id).length;
      const countB = schedules.filter(s => s.employeeId === b.id).length;
      return countA - countB;
    });

    const replacement = meetConstraints[0];

    // 3. Execute
    updateScheduleEntry(entryToReplace.id, {
      employeeId: replacement.id,
      employeeName: replacement.name
    });

    setFeedback({ message: `Sukses! ${entryToReplace.employeeName} digantikan oleh ${replacement.name}.`, type: 'success' });
    setPrompt('');
  };

  const prevDay = () => setSelectedDate(subDays(selectedDate, 1));
  const nextDay = () => setSelectedDate(addDays(selectedDate, 1));

  const openDeleteConfirm = (ship: string) => {
    setConfirmModal({ show: true, ship });
  };

  const confirmDeleteShip = () => {
    const ship = confirmModal.ship;
    const updatedSchedules = schedules.filter(s => 
      !( (s.shipName || 'Unknown Vessel') === ship && s.date === dateStr )
    );
    setSchedules(updatedSchedules);
    setFeedback({ message: `Jadwal kapal ${ship} telah dihapus.`, type: 'success' });
    setConfirmModal({ show: false, ship: '' });
  };

  const cancelDeleteShip = () => {
    setConfirmModal({ show: false, ship: '' });
  };

  return (
    <div className="space-y-4 sm:space-y-6 pb-20">
      {/* Header Controls */}
      <div className="flex flex-col gap-3 sm:gap-4">
        <div>
          <h2 className="text-lg sm:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2 sm:gap-3">
            <div className="p-1.5 sm:p-2 bg-indigo-600 text-white rounded-lg sm:rounded-xl shadow-lg shadow-indigo-100 shrink-0">
              <FileText size={16} className="sm:hidden" />
              <FileText size={20} className="hidden sm:block" />
            </div>
            Rekap Operasional
          </h2>
          <p className="text-xs sm:text-base text-slate-500 font-medium mt-1">Laporan harian pemasangan personel operasional</p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center bg-white border border-slate-200 rounded-xl sm:rounded-2xl p-1 sm:p-1.5 shadow-sm flex-1 sm:flex-initial">
            <button onClick={prevDay} className="p-1.5 sm:p-2 hover:bg-slate-50 rounded-lg sm:rounded-xl text-slate-400 hover:text-indigo-600 transition-all shrink-0">
              <ChevronLeft size={18} className="sm:hidden" />
              <ChevronLeft size={20} className="hidden sm:block" />
            </button>
            <div className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-4 border-x border-slate-100 mx-0.5 sm:mx-1 flex-1 justify-center min-w-0">
              <CalendarIcon className="text-indigo-600 shrink-0" size={16} />
              <span className="font-bold text-xs sm:text-sm text-slate-700 min-w-0 text-center truncate">
                {format(selectedDate, 'dd MMM yyyy', { locale: id })}
              </span>
            </div>
            <button onClick={nextDay} className="p-1.5 sm:p-2 hover:bg-slate-50 rounded-lg sm:rounded-xl text-slate-400 hover:text-indigo-600 transition-all shrink-0">
              <ChevronRight size={18} className="sm:hidden" />
              <ChevronRight size={20} className="hidden sm:block" />
            </button>
          </div>
        </div>
      </div>
      
      {/* Replacement Assistant (User Request) */}
      <div className="bg-gradient-to-br from-slate-900 to-indigo-950 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xl border border-slate-800">
        <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4">
          <div className="p-2 sm:p-3 bg-indigo-500/20 rounded-xl sm:rounded-2xl border border-indigo-500/30 shrink-0">
            <Sparkles className="text-indigo-400" size={20} />
          </div>
          <div className="flex-1 w-full min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div>
                <h4 className="text-white font-black tracking-tight text-base sm:text-lg">Asisten Penyesuaian Jadwal</h4>
                <p className="text-slate-400 text-[10px] sm:text-xs font-bold uppercase tracking-widest mt-0.5 sm:mt-1">Ganti oprator yang berhalangan hadir</p>
              </div>
            </div>
            
            <div className="mt-4 sm:mt-6 flex flex-col sm:flex-row gap-2 sm:gap-3">
              <div className="flex-1 relative group">
                <div className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors">
                  <MessageSquare size={16} />
                </div>
                <input 
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Contoh: MV Berkah, Budi"
                  className="w-full bg-slate-800/50 border border-slate-700/50 rounded-xl sm:rounded-2xl py-3 sm:py-4 pl-10 sm:pl-12 pr-3 sm:pr-4 text-white text-xs sm:text-sm font-medium focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all placeholder:text-slate-600"
                  onKeyDown={(e) => e.key === 'Enter' && handleReplacement()}
                />
              </div>
              <button 
                onClick={handleReplacement}
                className="px-5 sm:px-8 py-3 sm:py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-xl sm:rounded-2xl transition-all shadow-lg shadow-indigo-600/20 active:scale-95 flex items-center justify-center gap-2 text-xs sm:text-sm whitespace-nowrap"
              >
                <UserRound size={16} />
                Cari Pengganti
              </button>
            </div>

            {feedback && (
              <div className={`mt-3 sm:mt-4 p-3 sm:p-4 rounded-lg sm:rounded-xl border flex items-center justify-between animate-in fade-in slide-in-from-top-2 duration-300 ${
                feedback.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
              }`}>
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                  {feedback.type === 'success' ? <Sparkles size={16} className="shrink-0" /> : <AlertCircle size={16} className="shrink-0" />}
                  <span className="text-xs sm:text-sm font-bold truncate">{feedback.message}</span>
                </div>
                <button onClick={() => setFeedback(null)} className="p-1 hover:bg-black/10 rounded-lg transition-colors shrink-0 ml-2">
                  <X size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {ships.length > 0 ? (
        ships.map((ship, shipIdx) => (
          <div key={shipIdx} className="bg-white border border-slate-200 sm:border-2 rounded-2xl sm:rounded-3xl shadow-lg sm:shadow-xl overflow-hidden print:border-0 print:shadow-none print:rounded-none mb-6 sm:mb-12">
            {/* Spreadsheet Header Imitation */}
            <div className="p-4 sm:p-6 md:p-8 border-b-2 border-slate-100">
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4 sm:gap-0 mb-4 sm:mb-8">
                <div className="flex gap-3 sm:gap-4 items-center">
                  <div className="w-10 h-10 sm:w-16 sm:h-16 bg-blue-900 flex items-center justify-center rounded-md sm:rounded-lg shrink-0">
                    <span className="text-white font-black text-sm sm:text-xl italic">K</span>
                  </div>
                  <div>
                    <h3 className="font-black text-blue-900 text-base sm:text-xl tracking-tighter uppercase">KRAKATAU</h3>
                    <p className="text-[9px] sm:text-[10px] text-slate-400 uppercase font-bold tracking-widest leading-none mt-0.5 sm:mt-1">Stevedore & Logistics</p>
                  </div>
                </div>
                <div className="text-left sm:text-right text-[9px] sm:text-[10px] text-slate-400 font-bold leading-tight uppercase">
                  <p>Ciwandan, Cilegon 42445 Banten</p>
                  <p>P. +62 254 001472 F. +62 254 600165</p>
                  <p className="hidden sm:block">info@kjscompany.co.id</p>
                  <p className="hidden sm:block">www.kjscompany.co.id</p>
                </div>
              </div>

              <div className="text-center py-2 sm:py-4">
                <h1 className="text-xs sm:text-xl font-black text-slate-800 tracking-[0.1em] sm:tracking-[0.2em] uppercase">
                  PEMASANGAN PERSONEL OPERASIONAL
                </h1>
              </div>
            </div>

            {/* Vessel Info Table */}
            <div className="grid grid-cols-2 divide-x divide-slate-200 border-b-2 border-slate-200 bg-white">
              <div className="p-2.5 sm:p-4 flex flex-col gap-0.5 sm:gap-1">
                <label className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest">Nama Kapal</label>
                <p className="font-black text-slate-700 uppercase text-xs sm:text-base">{ship}</p>
              </div>
              <div className="p-2.5 sm:p-4 flex flex-col gap-0.5 sm:gap-1">
                <label className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest">ETA</label>
                <p className="font-black text-slate-700 uppercase text-xs sm:text-base">{format(selectedDate, 'd-MMM-yy', { locale: id })}</p>
              </div>
            </div>

            {/* SHIFT GRID (The Core Recap) */}
            {/* Mobile: Card layout / Desktop: Table layout */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-indigo-50/50 border-b-2 border-slate-200">
                    <th className="p-3 sm:p-4 text-left border-r-2 border-slate-200 w-36 sm:w-48"></th>
                    <th className="p-3 sm:p-4 text-center border-r-2 border-slate-200">
                      <span className="text-[10px] sm:text-xs font-black text-slate-800 tracking-[0.15em] sm:tracking-[0.2em]">SHIFT - I</span>
                      <p className="text-[9px] sm:text-[10px] text-indigo-500 font-bold uppercase mt-0.5">07:00 - 15:00</p>
                    </th>
                    <th className="p-3 sm:p-4 text-center border-r-2 border-slate-200">
                      <span className="text-[10px] sm:text-xs font-black text-slate-800 tracking-[0.15em] sm:tracking-[0.2em]">SHIFT - II</span>
                      <p className="text-[9px] sm:text-[10px] text-sky-500 font-bold uppercase mt-0.5">15:00 - 23:00</p>
                    </th>
                    <th className="p-3 sm:p-4 text-center">
                      <span className="text-[10px] sm:text-xs font-black text-slate-800 tracking-[0.15em] sm:tracking-[0.2em]">SHIFT - III</span>
                      <p className="text-[9px] sm:text-[10px] text-slate-500 font-bold uppercase mt-0.5">23:00 - 07:00</p>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-slate-100">
                  {OPERATIONAL_ROLES.map(role => (
                    <tr key={role} className="border-b border-slate-100">
                      <td className="p-3 sm:p-4 bg-slate-50/30 border-r-2 border-slate-200 font-black text-slate-700 text-xs sm:text-sm">{role}</td>
                      <td className="p-3 sm:p-4 border-r-2 border-slate-200 text-center">
                        <div className="flex flex-col gap-1">
                          {getEmployeesForRole(ship, role, 'Shift 1').map((name, i) => (
                            <p key={i} className="font-bold text-indigo-600 uppercase text-xs sm:text-sm">{name}</p>
                          ))}
                          {getEmployeesForRole(ship, role, 'Shift 1').length === 0 && <span className="text-slate-300">-</span>}
                        </div>
                      </td>
                      <td className="p-3 sm:p-4 border-r-2 border-slate-200 text-center">
                        <div className="flex flex-col gap-1">
                          {getEmployeesForRole(ship, role, 'Shift 2').map((name, i) => (
                            <p key={i} className="font-bold text-sky-600 uppercase text-xs sm:text-sm">{name}</p>
                          ))}
                          {getEmployeesForRole(ship, role, 'Shift 2').length === 0 && <span className="text-slate-300">-</span>}
                        </div>
                      </td>
                      <td className="p-3 sm:p-4 text-center">
                        <div className="flex flex-col gap-1">
                          {getEmployeesForRole(ship, role, 'Shift 3').map((name, i) => (
                            <p key={i} className="font-bold text-slate-600 uppercase text-xs sm:text-sm">{name}</p>
                          ))}
                          {getEmployeesForRole(ship, role, 'Shift 3').length === 0 && <span className="text-slate-300">-</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className="sm:hidden divide-y divide-slate-100">
              {OPERATIONAL_ROLES.map(role => {
                const s1 = getEmployeesForRole(ship, role, 'Shift 1');
                const s2 = getEmployeesForRole(ship, role, 'Shift 2');
                const s3 = getEmployeesForRole(ship, role, 'Shift 3');
                const hasData = s1.length > 0 || s2.length > 0 || s3.length > 0;
                
                return (
                  <div key={role} className="p-3">
                    <div className="font-black text-slate-700 text-xs uppercase tracking-wide mb-2 pb-1.5 border-b border-slate-100">
                      {role}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {/* Shift 1 */}
                      <div className="bg-indigo-50/50 rounded-lg p-2">
                        <div className="text-[8px] font-black text-indigo-500 uppercase tracking-wider mb-1">S-I</div>
                        {s1.length > 0 ? s1.map((name, i) => (
                          <p key={i} className="font-bold text-indigo-700 uppercase text-[10px] leading-tight">{name}</p>
                        )) : <span className="text-slate-300 text-[10px]">-</span>}
                      </div>
                      {/* Shift 2 */}
                      <div className="bg-sky-50/50 rounded-lg p-2">
                        <div className="text-[8px] font-black text-sky-500 uppercase tracking-wider mb-1">S-II</div>
                        {s2.length > 0 ? s2.map((name, i) => (
                          <p key={i} className="font-bold text-sky-700 uppercase text-[10px] leading-tight">{name}</p>
                        )) : <span className="text-slate-300 text-[10px]">-</span>}
                      </div>
                      {/* Shift 3 */}
                      <div className="bg-slate-50 rounded-lg p-2">
                        <div className="text-[8px] font-black text-slate-500 uppercase tracking-wider mb-1">S-III</div>
                        {s3.length > 0 ? s3.map((name, i) => (
                          <p key={i} className="font-bold text-slate-700 uppercase text-[10px] leading-tight">{name}</p>
                        )) : <span className="text-slate-300 text-[10px]">-</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer action to delete local data for this ship/day */}
            <div className="p-3 sm:p-6 bg-slate-50 border-t-2 border-slate-100 flex justify-end print:hidden">
              <button 
                onClick={() => openDeleteConfirm(ship)}
                className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 bg-white border border-rose-100 text-rose-500 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 rounded-lg sm:rounded-xl transition-all font-black text-[9px] sm:text-[10px] uppercase tracking-widest shadow-sm"
              >
                <Trash2 size={12} className="sm:hidden" />
                <Trash2 size={14} className="hidden sm:block" />
                <span>Hapus Data Tabel Ini</span>
              </button>
            </div>
          </div>
        ))
      ) : (
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-10 sm:p-20 text-center flex flex-col items-center gap-3 sm:gap-4">
          <div className="p-4 sm:p-6 bg-slate-50 rounded-full text-slate-300">
            <FileText size={40} className="sm:hidden" />
            <FileText size={64} className="hidden sm:block" />
          </div>
          <h3 className="text-base sm:text-xl font-black text-slate-800">Tidak Ada Jadwal</h3>
          <p className="text-xs sm:text-base text-slate-500 max-w-sm">
            Belum ada jadwal operasional yang dibuat untuk tanggal {format(selectedDate, 'dd MMMM yyyy', { locale: id })}.
          </p>
        </div>
      )}
      {/* Custom Confirm Modal */}
      {confirmModal.show && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={cancelDeleteShip}
          />
          {/* Modal */}
          <div className="relative bg-white rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-sm sm:max-w-md p-6 sm:p-8 animate-in zoom-in-95 fade-in duration-200">
            <div className="flex flex-col items-center text-center gap-4">
              {/* Warning Icon */}
              <div className="p-3 sm:p-4 bg-rose-50 rounded-full">
                <TriangleAlert className="text-rose-500" size={28} />
              </div>
              
              {/* Title & Message */}
              <div>
                <h3 className="text-lg sm:text-xl font-black text-slate-800">Hapus Data Jadwal?</h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-2 leading-relaxed">
                  Apakah Anda yakin ingin menghapus seluruh data jadwal untuk kapal{' '}
                  <span className="font-bold text-slate-700">{confirmModal.ship}</span>{' '}
                  pada hari ini?
                </p>
              </div>

              {/* Buttons */}
              <div className="flex gap-3 w-full mt-2">
                <button
                  onClick={cancelDeleteShip}
                  className="flex-1 py-2.5 sm:py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl sm:rounded-2xl transition-all text-sm active:scale-95"
                >
                  Batal
                </button>
                <button
                  onClick={confirmDeleteShip}
                  className="flex-1 py-2.5 sm:py-3 px-4 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl sm:rounded-2xl transition-all shadow-lg shadow-rose-200 text-sm active:scale-95 flex items-center justify-center gap-2"
                >
                  <Trash2 size={16} />
                  Hapus
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Rekap;
