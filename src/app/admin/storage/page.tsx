import type { Metadata } from 'next';
import Link from 'next/link';
import { purgeOrphans } from '@/app/actions/storage';
import { requireOwner } from '@/lib/auth';
import { ui } from '@/lib/ui';

export const metadata: Metadata = { title: 'مساحة التخزين' };
export const dynamic = 'force-dynamic';

export default async function StoragePage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { supabase } = await requireOwner();
  const sp = await searchParams;
  const rep = await supabase.rpc('storage_report');
  const orp = await supabase.rpc('storage_orphans', { p_limit: 1000 });
  const buckets = (rep.data ?? []) as { bucket: string; files: number | string; mb: number | string }[];
  const orphans = (orp.data ?? []) as { name: string; mb: number | string }[];
  const orphanMb = orphans.reduce((s, o) => s + Number(o.mb), 0);
  const total = buckets.reduce((s, b) => s + Number(b.mb), 0);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold">💾 مساحة التخزين</h1>
      {sp.msg && <p className={ui.alertOk}>{sp.msg}</p>}
      {rep.error ? (
        <p className={ui.alertError}>شغّل ملف SQL رقم 038 في Supabase الأول (التقرير مش شغال لسه).</p>
      ) : (
        <>
          <section className="rounded-xl border border-gray-200 bg-white p-4 text-sm">
            <p className="mb-2 font-bold">المستخدم دلوقتي: {total.toFixed(0)} ميجا من 1024 (الحد المجاني)</p>
            <table className="w-full">
              <thead><tr className="border-b border-gray-200"><th className={ui.th}>المجلد</th><th className={ui.th}>عدد الملفات</th><th className={ui.th}>الحجم (ميجا)</th></tr></thead>
              <tbody>{buckets.map((b) => (<tr key={b.bucket} className="border-b border-gray-100"><td className={ui.td}>{b.bucket}</td><td className={ui.td}>{Number(b.files)}</td><td className={ui.td}>{Number(b.mb)}</td></tr>))}</tbody>
            </table>
          </section>

          <section className="space-y-2 rounded-xl border border-gray-200 bg-white p-4 text-sm">
            <h2 className="font-bold">1) الصور اليتيمة</h2>
            <p className="text-gray-600">صور مرفوعة بس مفيش أي منتج أو إعلان بيستخدمها (متروكة من حذف أو استيراد قديم). مسحها آمن.</p>
            <p>لقينا <b>{orphans.length}</b> ملف ≈ <b>{orphanMb.toFixed(1)} ميجا</b>{orphans.length >= 1000 ? ' (أول 1000، كرر المسح)' : ''}.</p>
            {orphans.length > 0 && (
              <form action={purgeOrphans}><button className={ui.btnDanger}>امسح الصور اليتيمة ({orphanMb.toFixed(0)} ميجا)</button></form>
            )}
          </section>

          <section className="space-y-2 rounded-xl border border-gray-200 bg-white p-4 text-sm">
            <h2 className="font-bold">2) المهملات</h2>
            <p className="text-gray-600">تفريغ المهملات نهائيًا بيمسح صور المنتجات المحذوفة كمان.</p>
            <Link href="/admin/trash" className={ui.btnOutline}>روح المهملات ←</Link>
          </section>

          <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">لو المشروع لسه موقوف (خطأ 402) المسح ممكن ما يشتغلش لحد ما Supabase يفك الإيقاف.</p>
        </>
      )}
    </div>
  );
}
