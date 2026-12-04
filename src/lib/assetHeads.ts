/**
 * Fewer heads than the original 18 flat categories.
 * Existing category documents are not rewritten; known names are grouped here for display.
 * scripts/group-asset-categories.mjs can persist parentId later. Do not run it from the app.
 */
export interface AssetHead {
  id: string;
  name: string;
  legacyNames: string[];
}

export const ASSET_HEADS: AssetHead[] = [
  { id: 'it', name: 'তথ্যপ্রযুক্তি', legacyNames: ['ANIS IT & Electronics', 'ANIS Audio Visual', 'ANIS Electrical Appliances'] },
  { id: 'furniture', name: 'আসবাব ও শ্রেণিকক্ষ', legacyNames: ['ANIS Furniture', 'ANIS Classroom Materials'] },
  { id: 'lab', name: 'গবেষণাগার ও গ্রন্থাগার', legacyNames: ['ANIS Laboratory Equipment', 'ANIS Library & Books'] },
  { id: 'sports', name: 'খেলাধুলা', legacyNames: ['ANIS Sports Equipment', 'ANIS Playground Equipment', 'ANIS Musical Instruments'] },
  { id: 'property', name: 'ভবন ও যানবাহন', legacyNames: ['ANIS Building & Property', 'ANIS Vehicles'] },
  { id: 'office', name: 'অফিস ও অন্যান্য', legacyNames: ['ANIS Office Equipment', 'ANIS Security Equipment', 'ANIS Kitchen & Canteen', 'ANIS Medical & First Aid', 'ANIS Cleaning Equipment', 'ANIS Others'] },
];

export function headForCategoryName(name?: string | null): AssetHead {
  const value = (name ?? '').trim().toLowerCase();
  return (
    ASSET_HEADS.find((head) => head.name.toLowerCase() === value || head.legacyNames.some((legacy) => legacy.toLowerCase() === value))
    ?? ASSET_HEADS[ASSET_HEADS.length - 1]
  );
}

export function headIdForCategory(category: { name?: string; parentId?: string; headId?: string }): string {
  if (category.headId && ASSET_HEADS.some((head) => head.id === category.headId)) return category.headId;
  if (category.parentId && ASSET_HEADS.some((head) => head.id === category.parentId)) return category.parentId;
  return headForCategoryName(category.name).id;
}
