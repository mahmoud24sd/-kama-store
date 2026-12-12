'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireOwner } from '@/lib/auth';

/** يمسح الصور اليتيمة (اللي مفيش منتج بيستخدمها) من Supabase Storage. للمالك بس */
export async function purgeOrphans() {
  const { supabase } = await requireOwner();
  let removed = 0;
  let failed = '';
  try {
    const { data, error } = await supabase.rpc('storage_orphans', { p_limit: 1000 });
    if (error) throw new Error(error.message);
    const names = ((data ?? []) as { name: string }[]).map((r) => r.name);
    for (let i = 0; i < names.length; i += 100) {
      const { error: e } = await supabase.storage.from('product-images').remove(names.slice(i, i + 100));
      if (e) { failed = e.message; break; }
      removed += Math.min(100, names.length - i);
    }
  } catch (e) {
    failed = e instanceof Error ? e.message : String(e);
  }
  revalidatePath('/admin/storage');
  const msg = failed ? `اتمسح ${removed} ملف. وقف بسبب: ${failed.slice(0, 120)}` : removed ? `اتمسح ${removed} ملف يتيم. دوس تاني لو لسه في.` : 'مفيش ملفات يتيمة.';
  redirect(`/admin/storage?msg=${encodeURIComponent(msg)}`);
}
