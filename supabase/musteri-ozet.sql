-- Hippos'ta müşteri bilgi kartı: telefon numarasına göre sipariş sayıları
-- (reddedilenler sayılmaz). Numara son 10 haneyle eşleşir (0532…, +90 532… aynı kişi).
-- buAy: bu ayın başından şu ana kadar · gecenAy: geçen ayın başından geçen ayın aynı gün/saatine kadar.
create or replace function public.kasa_musteri_ozet(p_anahtar text, p_telefonlar text[]) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  simdi timestamp := (now() at time zone 'Europe/Istanbul');
  bu_ay timestamp := date_trunc('month', simdi);
  gecen_ay timestamp := date_trunc('month', simdi) - interval '1 month';
  gecen_son timestamp := least(date_trunc('month', simdi) - interval '1 month' + (simdi - date_trunc('month', simdi)), date_trunc('month', simdi));
begin
  if not _kasa_mi(p_anahtar) then raise exception 'Yetkisiz'; end if;
  return coalesce((
    select jsonb_object_agg(t, jsonb_build_object('toplam', toplam, 'buAy', bu, 'gecenAy', gecen))
    from (
      select right(regexp_replace(coalesce(musteri->>'telefon', ''), '\D', '', 'g'), 10) as t,
             count(*) as toplam,
             count(*) filter (where (created_at at time zone 'Europe/Istanbul') >= bu_ay) as bu,
             count(*) filter (where (created_at at time zone 'Europe/Istanbul') >= gecen_ay
                               and (created_at at time zone 'Europe/Istanbul') < gecen_son) as gecen
        from web_siparisler
       where durum <> 'reddedildi'
         and right(regexp_replace(coalesce(musteri->>'telefon', ''), '\D', '', 'g'), 10) = any(p_telefonlar)
       group by 1
    ) x
  ), '{}'::jsonb);
end $$;
revoke all on function public.kasa_musteri_ozet(text, text[]) from public;
grant execute on function public.kasa_musteri_ozet(text, text[]) to anon, authenticated;

-- "Bugüne kadarki sipariş sayısı" doğru kalsın: eski siparişler 90 gün yerine 2 yıl saklanır
create or replace function public.kasa_temizle(p_anahtar text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not _kasa_mi(p_anahtar) then raise exception 'Yetkisiz'; end if;
  delete from web_siparisler where durum <> 'bekliyor' and created_at < now() - interval '730 days';
end $$;
