import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Employee, ScheduleEntry, ShiftSetting, ShiftType, Division } from './types';

interface AppStore {
  employees: Employee[];
  schedules: ScheduleEntry[];
  shiftSettings: ShiftSetting[];
  holidays: string[];
  shipName: string;
  
  addEmployee: (employee: Employee) => void;
  updateEmployee: (employee: Employee) => void;
  deleteEmployee: (id: string) => void;
  
  setSchedules: (schedules: ScheduleEntry[]) => void;
  updateScheduleEntry: (id: string, updates: Partial<ScheduleEntry>) => void;
  clearSchedules: () => void;
  
  updateShiftSetting: (setting: ShiftSetting) => void;
  toggleHoliday: (date: string) => void;
  
  setShipName: (name: string) => void;
  restoreData: (data: Partial<AppStore>) => void;
}

export const useStore = create<AppStore>()(
  persist(
    (set) => ({
      employees: [],
      schedules: [],
      shiftSettings: [
        { type: 'Shift 1', startTime: '07:00', endTime: '15:00' },
        { type: 'Shift 2', startTime: '15:00', endTime: '23:00' },
        { type: 'Shift 3', startTime: '23:00', endTime: '07:00' },
      ],
      holidays: [],
      shipName: 'MV LAN HAI YUAN WANG',

      addEmployee: (employee) => 
        set((state) => ({ employees: [...state.employees, employee] })),
      
      updateEmployee: (employee) =>
        set((state) => ({
          employees: state.employees.map((e) => (e.id === employee.id ? employee : e)),
        })),
        
      deleteEmployee: (id) =>
        set((state) => ({
          employees: state.employees.filter((e) => e.id !== id),
        })),
        
      setSchedules: (schedules) => set({ schedules }),
      
      updateScheduleEntry: (id, updates) =>
        set((state) => ({
          schedules: state.schedules.map((s) => (s.id === id ? { ...s, ...updates } : s)),
        })),
      
      clearSchedules: () => set({ schedules: [] }),
      
      updateShiftSetting: (setting) =>
        set((state) => ({
          shiftSettings: state.shiftSettings.map((s) => 
            s.type === setting.type ? setting : s
          ),
        })),
        
      toggleHoliday: (date) =>
        set((state) => ({
          holidays: state.holidays.includes(date)
            ? state.holidays.filter((h) => h !== date)
            : [...state.holidays, date],
        })),
        
      setShipName: (shipName) => set({ shipName }),
      restoreData: (data) => set((state) => ({ ...state, ...data })),
    }),
    {
      name: 'shiftmaster-storage',
    }
  )
);
