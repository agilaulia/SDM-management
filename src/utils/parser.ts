import { Division, ShiftRequirement, ShiftType } from '../types';

export const parseShiftRequest = (text: string): ShiftRequirement[] => {
  const requirements: ShiftRequirement[] = [];
  const lines = text.split(/,|\.|\n/);
  
  const divisions: Division[] = ['Operasional'];
  const shifts: ShiftType[] = ['Shift 1', 'Shift 2', 'Shift 3'];
  
  lines.forEach(line => {
    const trimmed = line.trim().toLowerCase();
    if (!trimmed) return;
    
    // Match pattern: "3 orang divisi Gudang shift pagi"
    // Also support simpler: "2 Admin malam"
    let count = 0;
    const countMatch = trimmed.match(/(\d+)/);
    if (countMatch) {
      count = parseInt(countMatch[1]);
    }
    
    let foundDivision: Division | null = null;
    divisions.forEach(div => {
      if (trimmed.includes(div.toLowerCase())) {
        foundDivision = div;
      }
    });
    
    let foundShift: ShiftType | null = null;
    shifts.forEach(sh => {
      if (trimmed.includes(sh.toLowerCase())) {
        foundShift = sh;
      }
    });
    
    if (count > 0 && foundDivision && foundShift) {
      requirements.push({
        division: foundDivision,
        type: foundShift,
        count: count,
        role: 'Operator'
      });
    }
  });
  
  return requirements;
};
