import { Employee, ScheduleEntry, ShiftRequirement, ShiftType } from '../types';
import { format, addDays } from 'date-fns';

export type SchedulingMode = 'Random' | 'Rotation';

export const generateSchedule = (
  employees: Employee[],
  requirements: ShiftRequirement[],
  startDate: string,
  days: number,
  mode: SchedulingMode,
  shipName: string,
  existingSchedules: ScheduleEntry[] = []
): { schedules: ScheduleEntry[], errors: string[] } => {
  const newSchedules: ScheduleEntry[] = [];
  const errors: string[] = [];
  
  // Track shift counts for fairness
  const shiftCounts: Record<string, number> = {};
  employees.forEach(e => {
    shiftCounts[e.id] = existingSchedules.filter(s => s.employeeId === e.id).length;
  });

  // Track the last assigned shift for each employee
  const lastAssignedShift = new Map<string, ShiftType | undefined>();
  employees.forEach(e => {
    const employeeSchedules = [...existingSchedules, ...newSchedules]
      .filter(s => s.employeeId === e.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    if (employeeSchedules.length > 0) {
      lastAssignedShift.set(e.id, employeeSchedules[0].shiftType);
    }
  });

  for (let i = 0; i < days; i++) {
    const currentDate = format(addDays(new Date(startDate), i), 'yyyy-MM-dd');
    const assignedToday = new Set<string>();
    const todaysAssignments = new Map<string, ShiftType>();

    // Process requirements in order: Shift 1 -> Shift 2 -> Shift 3
    const sortedReqs = [...requirements].sort((a, b) => {
      const order: Record<ShiftType, number> = { 'Shift 1': 0, 'Shift 2': 1, 'Shift 3': 2 };
      return (order[a.type] || 0) - (order[b.type] || 0);
    });

    sortedReqs.forEach(req => {
      const candidates = employees.filter(e => e.division === req.division);
      
      for (let c = 0; c < req.count; c++) {
        // Rotation Logic based on user request:
        // S1: (S2 preferred, S1 blocked)
        // S2: (S3 preferred, S2/S1 blocked)
        // S3: (New/Off only)
        let available = candidates.filter(e => {
          if (assignedToday.has(e.id)) return false;

          const prevShift = lastAssignedShift.get(e.id);

          // HARD CONSTRAINTS (Safety)
          if (req.type === 'Shift 1' && (prevShift === 'Shift 1' || prevShift === 'Shift 3')) return false;
          if (req.type === 'Shift 2' && prevShift === 'Shift 2') return false;
          if (req.type === 'Shift 3' && prevShift === 'Shift 3') return false;

          // PHYSICAL CONSTRAINT: S3 finishes at 07:00, S1 starts 07:00. Strictly forbidden.
          // Note: "prevShift" is from the previous date in the loop or existing history.
          
          return true;
        });

        // Scoring system for preferred rotation: S3 -> S2 -> S1 -> Off -> S3
        available.sort((a, b) => {
          const prevA = lastAssignedShift.get(a.id);
          const prevB = lastAssignedShift.get(b.id);
          
          const getRotationScore = (current: ShiftType, prev?: ShiftType) => {
            if (current === 'Shift 1') {
              if (prev === 'Shift 2') return 100; // Perfect: S2 to S1
              if (!prev) return 50; // Good: Off to S1
              return 0;
            }
            if (current === 'Shift 2') {
              if (prev === 'Shift 3') return 100; // Perfect: S3 to S2
              if (!prev) return 50; // Good: Off to S2
              return 0;
            }
            if (current === 'Shift 3') {
              if (!prev) return 100; // Perfect: Off to S3 (Orang Baru)
              if (prev === 'Shift 1') return 50; // Acceptable fallback (32h gap)
              return 0;
            }
            return 0;
          };

          const scoreA = getRotationScore(req.type, prevA);
          const scoreB = getRotationScore(req.type, prevB);
          
          if (scoreA !== scoreB) return scoreB - scoreA;
          
          // Tie-break with total shift counts for fairness (kebagian rata)
          return (shiftCounts[a.id] || 0) - (shiftCounts[b.id] || 0);
        });

        if (available.length > 0) {
          const selected = available[0];
          newSchedules.push({
            id: crypto.randomUUID(),
            date: currentDate,
            shiftType: req.type,
            employeeId: selected.id,
            employeeName: selected.name,
            division: selected.division,
            role: req.role,
            shipName: shipName
          });
          assignedToday.add(selected.id);
          todaysAssignments.set(selected.id, req.type);
          shiftCounts[selected.id] = (shiftCounts[selected.id] || 0) + 1;
        } else {
          errors.push(`Karyawan tidak cukup untuk ${currentDate} ${req.role} Shift ${req.type} (berdasarkan batasan rotasi)`);
        }
      }
    });

    // Update lastAssignedShift for the next iteration
    employees.forEach(e => {
      if (assignedToday.has(e.id)) {
        lastAssignedShift.set(e.id, todaysAssignments.get(e.id));
      } else {
        lastAssignedShift.set(e.id, undefined); 
      }
    });
  }

  return { schedules: newSchedules, errors: Array.from(new Set(errors)) };
};
