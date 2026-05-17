import { format } from 'date-fns';

export type Division = 'Operasional';

export type ShiftType = 'Shift 1' | 'Shift 2' | 'Shift 3';

export const OPERATIONAL_ROLES = [
  'Foreman',
  'Ass-Foreman',
  'Riger Gudang',
  'Checker Gudang',
  'Checker Dermaga',
  'Pet-Parkir'
] as const;

export type OperationalRole = typeof OPERATIONAL_ROLES[number];

export interface Employee {
  id: string;
  name: string;
  division: Division;
}

export interface ShiftRequirement {
  division: Division;
  type: ShiftType;
  count: number;
  role: string;
}

export interface ScheduleEntry {
  id: string;
  date: string; // YYYY-MM-DD
  shiftType: ShiftType;
  employeeId: string;
  employeeName: string;
  division: Division;
  role: string;
  shipName: string;
}

export interface ShiftSetting {
  type: ShiftType;
  startTime: string;
  endTime: string;
}

export interface AppState {
  employees: Employee[];
  schedules: ScheduleEntry[];
  shiftSettings: ShiftSetting[];
  holidays: string[]; // YYYY-MM-DD
  
  // Actions
  addEmployee: (employee: Employee) => void;
  updateEmployee: (employee: Employee) => void;
  deleteEmployee: (id: string) => void;
  
  setSchedules: (schedules: ScheduleEntry[]) => void;
  clearSchedules: () => void;
  
  updateShiftSetting: (setting: ShiftSetting) => void;
  toggleHoliday: (date: string) => void;
  
  backupData: () => void;
  restoreData: (data: string) => void;
}
