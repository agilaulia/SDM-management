import React, { useState, useMemo } from 'react';
import { useStore } from '../store';
import { 
  Zap, 
  MessageSquare, 
  AlertCircle, 
  Calendar as CalendarIcon,
  CheckCircle2,
  Trash2,
  Wand2,
  Settings,
  Anchor,
  Users,
  UserRound
} from 'lucide-react';
import { generateSchedule } from '../utils/scheduler';
import { format } from 'date-fns';
import { Division, ShiftRequirement, ShiftType, OPERATIONAL_ROLES } from '../types';

const ShiftRequests: React.FC = () => {
  const { employees, setSchedules, schedules: existingSchedules, shipName, setShipName } = useStore();
  
  // State for role totals: { [Role]: count }
  const [roleTotals, setRoleTotals] = useState<{ [role: string]: number }>({});

  const shiftCounts = useMemo(() => {
    const counts: { [id: string]: number } = {};
    existingSchedules.forEach(s => {
      counts[s.employeeId] = (counts[s.employeeId] || 0) + 1;
    });
    return counts;
  }, [existingSchedules]);

  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [duration, setDuration] = useState(1); // Default to 1 day for rekap usually
  const [generationResults, setGenerationResults] = useState<{ errors: string[], success: boolean } | null>(null);

  const requirements = useMemo(() => {
    const reqs: ShiftRequirement[] = [];
    const shifts: ShiftType[] = ['Shift 1', 'Shift 2', 'Shift 3'];

    (Object.entries(roleTotals) as [string, number][]).forEach(([role, totalCount]) => {
      if (totalCount > 0) {
        // Distribute totalCount across 3 shifts
        const base = Math.floor(totalCount / 3);
        const remainder = totalCount % 3;

        shifts.forEach((type, index) => {
          const count = base + (index < remainder ? 1 : 0);
          if (count > 0) {
            reqs.push({
              division: 'Operasional' as Division,
              type,
              count,
              role
            });
          }
        });
      }
    });
    return reqs;
  }, [roleTotals]);

  const handleGenerate = () => {
    if (requirements.length === 0) return;
    
    const result = generateSchedule(
      employees,
      requirements,
      startDate,
      duration,
      'Rotation',
      shipName,
      existingSchedules
    );

    if (result.errors.length > 0) {
      setGenerationResults({ errors: result.errors, success: false });
    } else {
      setSchedules([...existingSchedules, ...result.schedules]);
      setGenerationResults({ errors: [], success: true });
      // Clear totals and ship name after success
      setRoleTotals({});
      setShipName('');
    }
  };

  const updateCount = (role: string, delta: number) => {
    setRoleTotals(prev => ({
      ...prev,
      [role]: Math.max(0, (prev[role] || 0) + delta)
    }));
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5 sm:space-y-8 pb-20">
      {/* Vessel Info */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-6 md:p-8">
        <h3 className="text-base sm:text-xl font-black text-slate-800 flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
          <Anchor className="text-indigo-600 shrink-0" size={20} />
          Informasi Kapal
        </h3>
        <div className="space-y-2">
          <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
            Nama Kapal
          </label>
          <input
            type="text"
            className="w-full p-3 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-bold text-sm sm:text-base text-slate-700"
            placeholder="Masukkan nama kapal..."
            value={shipName}
            onChange={(e) => setShipName(e.target.value)}
          />
        </div>
      </div>

      {/* Operator Reference Bank (User Request) */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-6 md:p-8 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-1.5 sm:p-2 bg-indigo-50 text-indigo-600 rounded-lg sm:rounded-xl shrink-0">
              <Users size={16} className="sm:hidden" />
              <Users size={18} className="hidden sm:block" />
            </div>
            <div>
              <h4 className="text-slate-800 font-black text-xs sm:text-sm uppercase tracking-tighter">Daftar Semua Oprator</h4>
              <p className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Sesuai data di beranda</p>
            </div>
          </div>
          <div className="px-3 sm:px-4 py-1 sm:py-1.5 bg-white border border-slate-200 rounded-full text-[9px] sm:text-[10px] font-black text-slate-500 uppercase tracking-widest shadow-sm self-start sm:self-auto">
            Total: {employees.length}
          </div>
        </div>
        <div className="p-4 sm:p-6 md:p-8 bg-white">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-3">
            {[...employees]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((emp) => (
                <div 
                  key={emp.id} 
                  className="group relative p-2 sm:p-3 bg-slate-50 border border-slate-100 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center text-center gap-0.5 sm:gap-1 hover:border-indigo-200 hover:bg-indigo-50/30 hover:shadow-md transition-all cursor-default"
                  title={emp.name}
                >
                  <div className="p-1 sm:p-1.5 bg-white rounded-full text-slate-300 group-hover:text-indigo-400 shadow-sm transition-colors">
                    <UserRound size={10} className="sm:hidden" />
                    <UserRound size={12} className="hidden sm:block" />
                  </div>
                  <span className="text-[9px] sm:text-[10px] font-black text-slate-700 leading-tight truncate w-full group-hover:text-indigo-700">
                    {emp.name}
                  </span>
                  <span className="text-[7px] sm:text-[8px] font-bold text-slate-400 uppercase tracking-tighter opacity-70 hidden xs:inline">
                    OPERASIONAL
                  </span>
                <div className="mt-0.5 sm:mt-1 px-1.5 sm:px-2 py-0.5 bg-indigo-50 rounded-full border border-indigo-100/50">
                  <span className="text-[8px] sm:text-[9px] font-black text-indigo-600 whitespace-nowrap">
                    {shiftCounts[emp.id] || 0} Shift
                  </span>
                </div>
              </div>
            ))}
            {employees.length === 0 && (
              <div className="col-span-full py-4 sm:py-6 text-center bg-slate-50 rounded-xl sm:rounded-2xl border border-dashed border-slate-200">
                <p className="text-[10px] sm:text-xs font-bold text-slate-400">Belum ada data oprator di beranda</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Role Requirements */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-6 md:p-8 border-b border-slate-100 bg-slate-50/50">
          <h3 className="text-base sm:text-xl font-black text-slate-800 flex items-center gap-2 sm:gap-3">
            <Users className="text-indigo-600 shrink-0" size={20} />
            Permintaan Personel Operasional
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Tentukan total operator yang dibutuhkan. Sistem akan membagi rata ke 3 shift.</p>
        </div>
        
        <div className="p-4 sm:p-6 md:p-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
            {OPERATIONAL_ROLES.map((role) => (
              <div key={role} className="p-4 sm:p-6 bg-slate-50/50 rounded-2xl sm:rounded-3xl border border-slate-100 transition-all hover:bg-white hover:shadow-md hover:border-indigo-100 group">
                <div className="flex flex-col gap-3 sm:gap-4">
                  <div className="flex items-center justify-between">
                    <div className="px-2 sm:px-3 py-0.5 sm:py-1 bg-slate-800 text-white text-[9px] sm:text-[10px] font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] rounded-md sm:rounded-lg shadow-sm">
                      Operator
                    </div>
                    {(roleTotals[role] || 0) > 0 && (
                      <div className="text-[9px] sm:text-[10px] font-bold text-indigo-500 uppercase tracking-widest">
                        {Math.ceil((roleTotals[role] || 0) / 3)} orang / shift
                      </div>
                    )}
                  </div>
                  
                  <div>
                    <h4 className="font-black text-slate-800 text-base sm:text-lg leading-tight">{role}</h4>
                    <p className="text-[10px] sm:text-xs text-slate-400 font-medium">Beban kerja 3 shift</p>
                  </div>

                  <div className="flex items-center justify-between mt-1 sm:mt-2 pt-3 sm:pt-4 border-t border-slate-200/50">
                    <button
                      onClick={() => updateCount(role, -1)}
                      className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all font-bold shadow-sm active:scale-95 text-lg"
                    >
                      -
                    </button>
                    <div className="flex flex-col items-center">
                      <span className="text-xl sm:text-2xl font-black text-slate-800 leading-none">
                        {roleTotals[role] || 0}
                      </span>
                      <span className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase mt-0.5 sm:mt-1">Total</span>
                    </div>
                    <button
                      onClick={() => updateCount(role, 1)}
                      className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all font-bold shadow-sm active:scale-95 text-lg"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-6 md:p-8">
        <h4 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-wider mb-4 sm:mb-6 flex items-center gap-2">
          <Settings className="text-slate-400 shrink-0" size={16} />
          Set tanggal jadwal oprasional
        </h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="space-y-2">
            <label className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
              <CalendarIcon size={12} className="sm:hidden" />
              <CalendarIcon size={14} className="hidden sm:block" />
              Tanggal Mulai
            </label>
            <input
              type="date"
              className="w-full p-2.5 sm:p-3 bg-slate-50 border border-slate-200 rounded-lg sm:rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-bold text-sm sm:text-base text-slate-700"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
        </div>

        <div className="mt-6 sm:mt-8 pt-6 sm:pt-8 border-t border-slate-100">
          <button
            disabled={requirements.length === 0}
            onClick={handleGenerate}
            className="w-full py-3.5 sm:py-5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:cursor-not-allowed text-white font-black rounded-xl sm:rounded-2xl shadow-xl shadow-indigo-100 transition-all flex items-center justify-center gap-2 sm:gap-3 active:scale-[0.98] text-sm sm:text-base"
          >
            <Zap size={18} fill="currentColor" />
            BUAT JADWAL OTOMATIS
          </button>
        </div>
      </div>

      {generationResults && (
        <div className={`p-4 sm:p-6 rounded-2xl sm:rounded-3xl border animate-in slide-in-from-bottom-4 ${generationResults.success ? 'bg-emerald-50 border-emerald-100 text-emerald-800' : 'bg-rose-50 border-rose-100 text-rose-800'}`}>
          <div className="flex items-start gap-3 sm:gap-4">
            {generationResults.success ? <CheckCircle2 className="shrink-0" size={20} /> : <AlertCircle className="shrink-0" size={20} />}
            <div className="min-w-0">
              <h5 className="font-black text-base sm:text-lg">
                {generationResults.success ? 'Jadwal Berhasil Dibuat!' : 'Gagal Membuat Jadwal'}
              </h5>
              {generationResults.errors.length > 0 && (
                <ul className="mt-2 space-y-1 list-disc list-inside text-xs sm:text-sm font-medium opacity-80">
                  {generationResults.errors.map((err, i) => <li key={i}>{err}</li>)}
                </ul>
              )}
              {generationResults.success && (
                <div className="mt-2 text-xs sm:text-sm font-medium opacity-80 flex flex-col gap-1">
                  <p>Silakan cek menu Jadwal Kerja untuk melihat hasilnya.</p>
                  <p>Buka menu Rekap untuk melihat laporan harian operasional.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShiftRequests;
