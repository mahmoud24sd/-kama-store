-- تقرير المساحة وتنظيف الصور اليتيمة (للمالك فقط). شغّله مرة واحدة في Supabase → SQL Editor. آمن لو اتشغّل أكثر من مرة.
create or replace function public.storage_report() returns table (bucket text, files bigint, mb numeric)
language plpgsql security definer set search_path = public, storage as $$
begin
  if not public.is_owner() then raise exception 'owner only'; end if;
  return query
    select o.bucket_id::text, count(*), round(coalesce(sum((o.metadata->>'size')::numeric), 0) / 1048576, 1)
      from storage.objects o group by o.bucket_id order by 3 desc;
end $$;
grant execute on function public.storage_report() to authenticated;

-- صور في product-images مفيش أي منتج أو إعلان بيستخدمها (وأقدم من يومين، عشان ما نمسحش رفع شغال دلوقتي)
create or replace function public.storage_orphans(p_limit int default 500) returns table (name text, mb numeric)
language plpgsql security definer set search_path = public, storage as $$
begin
  if not public.is_owner() then raise exception 'owner only'; end if;
  return query
    select o.name::text, round(coalesce((o.metadata->>'size')::numeric, 0) / 1048576, 2)
      from storage.objects o
     where o.bucket_id = 'product-images'
       and o.created_at < now() - interval '2 days'
       and not exists (select 1 from public.product_images pi where pi.url like '%/product-images/' || o.name or pi.url like '%/product-images/' || replace(o.name, ' ', '%20'))
       and not exists (select 1 from public.site_ads a where a.media_url like '%/product-images/' || o.name)
     order by 2 desc
     limit greatest(1, least(p_limit, 1000));
end $$;
grant execute on function public.storage_orphans(int) to authenticated;
