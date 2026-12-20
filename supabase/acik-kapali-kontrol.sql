-- Perpa Sandviç — sipariş alımı açık/kapalı kontrolü SUNUCUDA da yapılır.
-- Site zaten telefonda kontrol ediyor; bu, eski açık kalmış bir sekmeden ya da sayfayı atlayan
-- doğrudan istekten kapalıyken sipariş düşmesini engeller.
-- Ayarlar Hippos › Web Menü › Site ayarları'ndan gelir (web_menu.veri->'site').
-- Supabase › SQL Editor'de bir kez çalıştırılır; tekrar çalıştırmak zararsızdır.
--
-- Zarar vermemek için yumuşak kurallar:
--  * Ayar yoksa / saat okunamıyorsa / açılış = kapanış ise sipariş KABUL edilir (sitedeki mantıkla aynı).
--  * Saat sınırlarında 5 dakika tolerans var: müşteri 16:59'da "Gönder"e bastıysa geri çevrilmez.
--  * siparis_ver fonksiyonuna dokunulmaz; kontrol web_siparisler tablosuna eklenmeden hemen önce (tetikleyici) yapılır.

-- "15:30", "15.30", "15,30", "1530", "15" → dakika; okunamazsa null (sitedeki saatDk ile aynı)
create or replace function public._saat_dk(s text) returns int
language plpgsql immutable as $$
declare
  t text := trim(coalesce(s, ''));
  m text[];
  sa int; dk int;
begin
  m := regexp_match(t, '^(\d{1,2})\s*[:.,]\s*(\d{1,2})$');
  if m is null then m := regexp_match(t, '^(\d{1,2})(\d{2})$'); end if;
  if m is null then
    m := regexp_match(t, '^(\d{1,2})$');
    if m is not null then m := array[m[1], '0']; end if;
  end if;
  if m is null then return null; end if;
  sa := m[1]::int; dk := m[2]::int;
  if sa > 24 or dk > 59 or (sa = 24 and dk > 0) then return null; end if;
  return sa * 60 + dk;
end $$;

-- Sipariş alınmıyorsa müşteriye gösterilecek yazı, alınıyorsa null. Saatler her zaman İstanbul saatiyle.
create or replace function public._siparis_kapali(p_simdi timestamptz default now()) returns text
language plpgsql stable security definer set search_path = public as $$
declare
  tolerans constant int := 5;
  s jsonb; g jsonb;
  yerel timestamp := p_simdi at time zone 'Europe/Istanbul';
  gun int := extract(isodow from yerel)::int - 1;          -- 0 = Pazartesi … 6 = Pazar
  dk int := extract(hour from yerel)::int * 60 + extract(minute from yerel)::int;
  a int; k int; acik boolean;
begin
  select veri->'site' into s from web_menu where id = 1;
  if s is null or jsonb_typeof(s) <> 'object' then return null; end if;

  -- 1) Elle kapatma
  if s->'siparisAcik' = 'false'::jsonb then
    return coalesce(nullif(trim(s->>'kapaliMesaj'), ''), 'Şu an sipariş alamıyoruz, anlayışınız için teşekkür ederiz 🙏');
  end if;

  -- 2) O gün kapalı mı
  if jsonb_typeof(s->'gunler') = 'array' then g := s->'gunler'->gun; end if;
  if jsonb_typeof(g) = 'object' and g->'acik' = 'false'::jsonb then
    return 'Bugün sipariş almıyoruz 🙏';
  end if;

  -- 3) Açılış–kapanış saati (gün satırı yoksa genel saat)
  a := _saat_dk(coalesce(nullif(g->>'acilis', ''), s->>'acilis'));
  k := _saat_dk(coalesce(nullif(g->>'kapanis', ''), s->>'kapanis'));
  if a is null or k is null or a = k then return null; end if;
  if a < k then
    acik := dk >= a - tolerans and dk < k + tolerans;
  else -- gece yarısını geçen saatler (ör. 18:00–02:00)
    acik := dk >= a - tolerans or dk < k + tolerans;
  end if;
  if acik then return null; end if;
  return coalesce(nullif(trim(s->>'kapaliMesaj'), ''), 'Şu an sipariş saatlerimiz dışındayız, bekleriz 🙏');
end $$;

revoke all on function public._siparis_kapali(timestamptz) from public, anon, authenticated;

-- Yeni sipariş tabloya yazılmadan hemen önce bakılır. Kapalıysa sipariş hiç oluşmaz;
-- site "KAPALI: …" ile başlayan hatayı görüp yazıyı müşteriye gösterir.
create or replace function public._siparis_acik_kontrol() returns trigger
language plpgsql security definer set search_path = public as $$
declare mesaj text := _siparis_kapali();
begin
  if mesaj is not null then raise exception 'KAPALI: %', mesaj; end if;
  return new;
end $$;

drop trigger if exists siparis_acik_kontrol on public.web_siparisler;
create trigger siparis_acik_kontrol before insert on public.web_siparisler
  for each row execute function public._siparis_acik_kontrol();
