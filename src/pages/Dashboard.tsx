import React, { useState } from 'react';
import { useStore } from '../store';
import { UserPlus, Trash2, Users } from 'lucide-react';

const Dashboard: React.FC = () => {
  const { employees, addEmployee, deleteEmployee } = useStore();
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const namesArray = name.split(',')
      .map(n => n.trim())
      .filter(n => n !== '');

    namesArray.forEach(n => {
      addEmployee({
        id: crypto.randomUUID(),
        name: n,
        division: 'Operasional'
      });
    });
    
    setName('');
  };

  return (
    <div className="space-y-5 sm:space-y-8 max-w-4xl mx-auto">
      {/* Employee Input Form */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-6 md:p-8 transition-all hover:shadow-md">
        <div className="flex items-start sm:items-center gap-3 mb-4 sm:mb-6">
          <div className="p-2 sm:p-2.5 bg-indigo-50 text-indigo-600 rounded-lg sm:rounded-xl shrink-0">
            <UserPlus size={20} className="sm:hidden" />
            <UserPlus size={24} className="hidden sm:block" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-xl font-black text-slate-800 tracking-tight">Input Data Karyawan</h3>
            <p className="text-xs sm:text-sm text-slate-500 font-medium leading-tight">Tambahkan anggota tim (pisahkan dengan koma jika lebih dari satu)</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 sm:gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Budi, Susi, Andi..."
            className="flex-1 px-4 sm:px-5 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-medium text-sm sm:text-base text-slate-700 placeholder:text-slate-300"
          />
          <button
            type="submit"
            className="px-6 sm:px-8 py-2.5 sm:py-3 bg-indigo-600 text-white rounded-xl sm:rounded-2xl font-bold hover:bg-indigo-700 active:scale-95 transition-all shadow-lg shadow-indigo-200 flex items-center justify-center gap-2 text-sm sm:text-base"
          >
            Simpan
          </button>
        </form>
      </div>

      {/* Employee List */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-6 md:p-8 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 sm:p-2.5 bg-slate-50 text-slate-600 rounded-lg sm:rounded-xl shrink-0">
              <Users size={18} className="sm:hidden" />
              <Users size={20} className="hidden sm:block" />
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-800 tracking-tight">Daftar Nama Karyawan</h3>
          </div>
          <div className="flex items-center gap-4">
            <span className="px-3 sm:px-4 py-1 sm:py-1.5 bg-indigo-50 text-indigo-700 text-[10px] sm:text-xs font-black uppercase tracking-widest rounded-full border border-indigo-100 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
              JUMLAH {employees.length}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-slate-50/50 text-left border-b border-slate-200">
                <th className="px-4 sm:px-8 py-3 sm:py-4 text-[10px] sm:text-xs font-black text-slate-400 uppercase tracking-[0.15em] sm:tracking-[0.2em]">NAMA - OPERASIONAL</th>
                <th className="px-4 sm:px-8 py-3 sm:py-4 text-[10px] sm:text-xs font-black text-slate-400 uppercase tracking-[0.15em] sm:tracking-[0.2em] text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.length > 0 ? (
                [...employees]
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((emp) => (
                    <tr key={emp.id} className="group hover:bg-slate-50 transition-colors">
                      <td className="px-4 sm:px-8 py-3 sm:py-5">
                        <div className="font-bold text-sm sm:text-base text-slate-700 group-hover:text-indigo-600 transition-colors">{emp.name}</div>
                        <div className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-widest">OPERASIONAL</div>
                      </td>
                      <td className="px-4 sm:px-8 py-3 sm:py-5 text-right">
                        <button
                          onClick={() => deleteEmployee(emp.id)}
                          className="p-2 sm:p-2.5 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg sm:rounded-xl transition-all sm:opacity-0 sm:group-hover:opacity-100"
                          title="Hapus Karyawan"
                        >
                          <Trash2 size={16} className="sm:hidden" />
                          <Trash2 size={18} className="hidden sm:block" />
                        </button>
                      </td>
                    </tr>
                  ))
              ) : (
                <tr>
                  <td colSpan={2} className="px-4 sm:px-8 py-12 sm:py-20 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-12 h-12 sm:w-16 sm:h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
                        <Users size={24} className="sm:hidden" />
                        <Users size={32} className="hidden sm:block" />
                      </div>
                      <div className="text-sm sm:text-base text-slate-400 font-bold">Belum ada karyawan yang terdaftar</div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
