import { Equipment } from '../types';

export interface EquipmentCategoryDef {
  id: 'mobility' | 'bedcare' | 'respiratory';
  order: number;
  name: string;
  shortName: string;
  description: string;
  badgeColor: string;
  headerBg: string;
  borderColor: string;
}

export const EQUIPMENT_CATEGORIES: EquipmentCategoryDef[] = [
  {
    id: 'mobility',
    order: 1,
    name: 'อุปกรณ์ช่วยเคลื่อนไหว',
    shortName: '1. อุปกรณ์ช่วยเคลื่อนไหว',
    description: 'ไม้ค้ำยัน, ไม้เท้า, เครื่องช่วยเดิน (Walker), รถเข็นนั่ง (Wheelchair), สามล้อโยกคนพิการ',
    badgeColor: 'bg-sky-600 text-white',
    headerBg: 'bg-sky-50/80',
    borderColor: 'border-sky-200',
  },
  {
    id: 'bedcare',
    order: 2,
    name: 'เตียงและอุปกรณ์ผู้ป่วยติดเตียง',
    shortName: '2. เตียงและอุปกรณ์ผู้ป่วยติดเตียง',
    description: 'เตียงผู้ป่วย, ที่นอนลมป้องกันแผลกดทับ, เก้าอี้สุขาผู้สูงอายุ',
    badgeColor: 'bg-teal-600 text-white',
    headerBg: 'bg-teal-50/80',
    borderColor: 'border-teal-200',
  },
  {
    id: 'respiratory',
    order: 3,
    name: 'อุปกรณ์ระบบทางเดินหายใจ',
    shortName: '3. อุปกรณ์ระบบทางเดินหายใจ',
    description: 'เครื่องผลิตออกซิเจน 5 ลิตร, เครื่องดูดเสมหะ, ชุดถังผลิตออกซิเจน',
    badgeColor: 'bg-indigo-600 text-white',
    headerBg: 'bg-indigo-50/80',
    borderColor: 'border-indigo-200',
  },
];

export const OTHER_CATEGORY_DEF: Omit<EquipmentCategoryDef, 'id'> & { id: 'other' } = {
  id: 'other',
  order: 99,
  name: 'ครุภัณฑ์การแพทย์อื่นๆ',
  shortName: 'ครุภัณฑ์การแพทย์อื่นๆ',
  description: 'อุปกรณ์และครุภัณฑ์เพิ่มเติมอื่นๆ ในคลัง',
  badgeColor: 'bg-slate-600 text-white',
  headerBg: 'bg-slate-50',
  borderColor: 'border-slate-200',
};

const RESPIRATORY_KEYWORDS = [
  'ออกซิเจน',
  'oxygen',
  'ดูดเสมหะ',
  'เสมหะ',
  'suction',
  'ทางเดินหายใจ',
  'พ่นยา',
  'ถังออกซิเจน',
];

const BEDCARE_KEYWORDS = [
  'เตียง',
  'ที่นอนลม',
  'ที่นอน',
  'เก้าอี้สุขา',
  'สุขา',
  'นั่งถ่าย',
];

const MOBILITY_KEYWORDS = [
  'ไม้ค้ำ',
  'ค้ำยัน',
  'ไม้เท้า',
  'walker',
  'ช่วยเดิน',
  'รถเข็น',
  'wheelchair',
  'สามล้อ',
];

/**
 * Resolves the canonical category name (1 of the 3 official categories or fallback)
 * for any Equipment item, handling legacy categories and name-based auto-grouping.
 */
export function resolveEquipmentCategory(equipment: Pick<Equipment, 'name' | 'category'>): string {
  const rawCategory = (equipment.category || '').trim();
  const nameLower = (equipment.name || '').toLowerCase();

  // If explicitly set to one of the 2 newly-named categories, honor it directly
  if (
    rawCategory === 'เตียงและอุปกรณ์ผู้ป่วยติดเตียง' ||
    rawCategory === 'อุปกรณ์ระบบทางเดินหายใจ'
  ) {
    return rawCategory;
  }

  // Name-based classification so existing Firestore items (including ones added under default category)
  // are automatically pulled into the exact requested category
  if (RESPIRATORY_KEYWORDS.some((kw) => nameLower.includes(kw))) {
    return 'อุปกรณ์ระบบทางเดินหายใจ';
  }
  if (BEDCARE_KEYWORDS.some((kw) => nameLower.includes(kw))) {
    return 'เตียงและอุปกรณ์ผู้ป่วยติดเตียง';
  }
  if (MOBILITY_KEYWORDS.some((kw) => nameLower.includes(kw))) {
    return 'อุปกรณ์ช่วยเคลื่อนไหว';
  }

  // Legacy category mapping fallback
  if (rawCategory === 'อุปกรณ์ดูแลบนเตียง' || rawCategory === 'อุปกรณ์สุขอนามัย') {
    return 'เตียงและอุปกรณ์ผู้ป่วยติดเตียง';
  }
  if (rawCategory === 'อุปกรณ์ช่วยหายใจ') {
    return 'อุปกรณ์ระบบทางเดินหายใจ';
  }
  if (rawCategory === 'อุปกรณ์ช่วยเคลื่อนไหว' || rawCategory === 'อุปกรณ์กายภาพบำบัด') {
    return 'อุปกรณ์ช่วยเคลื่อนไหว';
  }

  return rawCategory || 'ครุภัณฑ์การแพทย์อื่นๆ';
}

function getSortWeight(name: string): number {
  const n = name.toLowerCase();
  // Mobility order
  if (n.includes('ไม้ค้ำ')) return 10;
  if (n.includes('ก้านร่ม')) return 20;
  if (n.includes('หัวค้อน') || n.includes('3 ขา')) return 30;
  if (n.includes('ไม้เท้า')) return 35;
  if (n.includes('walker') || n.includes('ช่วยเดิน')) return 40;
  if (n.includes('รถเข็น') && n.includes('อบจ')) return 50;
  if (n.includes('รถเข็น') && n.includes('ธาตุทอง')) return 60;
  if (n.includes('รถเข็น') || n.includes('wheelchair')) return 65;
  if (n.includes('สามล้อ')) return 70;

  // Bedcare order
  if (n.includes('เตียง')) return 10;
  if (n.includes('ที่นอนลม') || n.includes('ที่นอน')) return 20;
  if (n.includes('เก้าอี้สุขา') || n.includes('สุขา')) return 30;

  // Respiratory order
  if (n.includes('เครื่องผลิตออกซิเจน')) return 10;
  if (n.includes('ดูดเสมหะ')) return 20;
  if (n.includes('ชุดถัง') || n.includes('ถัง')) return 30;

  return 100;
}

export interface GroupedCategorySection {
  def: EquipmentCategoryDef | (Omit<EquipmentCategoryDef, 'id'> & { id: 'other' });
  items: Equipment[];
  totalUnits: number;
  availableUnits: number;
  borrowedUnits: number;
  repairUnits: number;
}

export function groupEquipmentsByCategory(equipments: Equipment[]): GroupedCategorySection[] {
  const buckets = new Map<string, Equipment[]>();

  EQUIPMENT_CATEGORIES.forEach((c) => buckets.set(c.name, []));

  equipments.forEach((eq) => {
    const resolved = resolveEquipmentCategory(eq);
    if (!buckets.has(resolved)) {
      buckets.set(resolved, []);
    }
    buckets.get(resolved)!.push(eq);
  });

  const sections: GroupedCategorySection[] = [];

  const buildSection = (
    def: EquipmentCategoryDef | (Omit<EquipmentCategoryDef, 'id'> & { id: 'other' }),
    rawItems: Equipment[]
  ): GroupedCategorySection => {
    const sortedItems = [...rawItems].sort((a, b) => {
      const diff = getSortWeight(a.name) - getSortWeight(b.name);
      if (diff !== 0) return diff;
      return a.name.localeCompare(b.name, 'th');
    });

    const totalUnits = sortedItems.reduce(
      (s, eq) => s + (Array.isArray(eq.units) ? eq.units.length : Number(eq.totalUnits) || 0),
      0
    );
    const availableUnits = sortedItems.reduce(
      (s, eq) => s + (Array.isArray(eq.units) ? eq.units.filter((u) => u.status === 'available').length : 0),
      0
    );
    const borrowedUnits = sortedItems.reduce(
      (s, eq) => s + (Array.isArray(eq.units) ? eq.units.filter((u) => u.status === 'borrowed').length : 0),
      0
    );
    const repairUnits = sortedItems.reduce(
      (s, eq) => s + (Array.isArray(eq.units) ? eq.units.filter((u) => u.status === 'repair').length : 0),
      0
    );

    return {
      def,
      items: sortedItems,
      totalUnits,
      availableUnits,
      borrowedUnits,
      repairUnits,
    };
  };

  EQUIPMENT_CATEGORIES.forEach((cat) => {
    sections.push(buildSection(cat, buckets.get(cat.name) || []));
    buckets.delete(cat.name);
  });

  // Any remaining custom categories
  buckets.forEach((items, catName) => {
    if (items.length > 0) {
      sections.push(
        buildSection(
          {
            ...OTHER_CATEGORY_DEF,
            name: catName,
            shortName: catName,
          },
          items
        )
      );
    }
  });

  return sections;
}
