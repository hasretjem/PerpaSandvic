-- Perpa Sandviç web sipariş — yeni Supabase projesi kurulumu (tek seferde çalıştırılır)
-- Müşteri sitesi sadece: menüyü okur (web_menu_oku), sipariş bırakır (siparis_ver), kendi siparişinin durumunu sorar (siparis_durum).
-- Hippos (kasa) diğer işlemleri gizli kasa anahtarıyla yapar.

create extension if not exists pgcrypto;

-- Gizli ayarlar (kasa anahtarı). Hiçbir role doğrudan erişim verilmez.
create table if not exists public.web_gizli (
  id int primary key default 1 check (id = 1),
  kasa_anahtari text not null
);
alter table public.web_gizli enable row level security;
revoke all on public.web_gizli from anon, authenticated;
insert into public.web_gizli (id, kasa_anahtari) values (1, '__KASA_ANAHTARI__')
  on conflict (id) do update set kasa_anahtari = excluded.kasa_anahtari;

-- Hippos'un yayınladığı menü (tek satır, JSON)
create table if not exists public.web_menu (
  id int primary key default 1 check (id = 1),
  veri jsonb not null default '{}'::jsonb,
  guncellendi timestamptz not null default now()
);
alter table public.web_menu enable row level security;
revoke all on public.web_menu from anon, authenticated;
insert into public.web_menu (id) values (1) on conflict do nothing;

-- Ürünlerin web ayarları (Hippos'taki "Web Menü" sayfasından girilir)
create table if not exists public.web_urun_ayar (
  anahtar text primary key,
  ayar jsonb not null default '{}'::jsonb,
  guncellendi timestamptz not null default now()
);
alter table public.web_urun_ayar enable row level security;
revoke all on public.web_urun_ayar from anon, authenticated;

-- Web siparişleri
create table if not exists public.web_siparisler (
  id uuid primary key default gen_random_uuid(),
  kod int generated always as identity,
  created_at timestamptz not null default now(),
  durum text not null default 'bekliyor' check (durum in ('bekliyor','onaylandi','reddedildi')),
  musteri jsonb not null,
  odeme text not null,
  not_metni text not null default '',
  kalemler jsonb not null,
  toplam numeric(10,2) not null,
  red_sebebi text,
  karar_zamani timestamptz
);
alter table public.web_siparisler enable row level security;
revoke all on public.web_siparisler from anon, authenticated;
create index if not exists web_siparisler_durum_idx on public.web_siparisler (durum, created_at);

create or replace function public._kasa_mi(p_anahtar text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from web_gizli where id = 1 and kasa_anahtari = p_anahtar);
$$;
revoke all on function public._kasa_mi(text) from public, anon, authenticated;

-- ===== Müşteri tarafı =====
create or replace function public.web_menu_oku() returns jsonb
language sql stable security definer set search_path = public as $$
  select veri || jsonb_build_object('guncellendi', guncellendi) from web_menu where id = 1;
$$;

create or replace function public.siparis_ver(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  m jsonb := p->'musteri';
  v_kat int;
  v_id uuid; v_kod int;
  son_dk int;
begin
  if coalesce(trim(m->>'ad'),'') = '' then raise exception 'Ad gerekli'; end if;
  if (m->>'blok') not in ('A','B') then raise exception 'Blok A veya B olmalı'; end if;
  v_kat := (m->>'kat')::int;
  if v_kat < 1 or v_kat > 13 then raise exception 'Kat 1-13 arası olmalı'; end if;
  if length(regexp_replace(coalesce(m->>'telefon',''), '\D', '', 'g')) < 10 then raise exception 'Telefon eksik'; end if;
  if jsonb_typeof(p->'kalemler') <> 'array' or jsonb_array_length(p->'kalemler') = 0 or jsonb_array_length(p->'kalemler') > 60 then
    raise exception 'Sepet geçersiz';
  end if;
  if length(p::text) > 30000 then raise exception 'Sipariş çok uzun'; end if;
  -- Aynı telefondan 1 dakikada en fazla 3 sipariş
  select count(*) into son_dk from web_siparisler
   where musteri->>'telefon' = m->>'telefon' and created_at > now() - interval '1 minute';
  if son_dk >= 3 then raise exception 'Çok sık sipariş, lütfen biraz bekleyin'; end if;

  insert into web_siparisler (musteri, odeme, not_metni, kalemler, toplam)
  values (
    jsonb_build_object('ad', left(trim(m->>'ad'),60), 'telefon', left(m->>'telefon',20), 'blok', m->>'blok', 'kat', v_kat, 'daire', left(coalesce(m->>'daire',''),12)),
    left(coalesce(p->>'odeme',''),40), left(coalesce(p->>'not',''),300), p->'kalemler', coalesce((p->>'toplam')::numeric,0)
  ) returning id, kod into v_id, v_kod;
  return jsonb_build_object('id', v_id, 'kod', v_kod);
end $$;

create or replace function public.siparis_durum(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('durum', durum, 'red_sebebi', red_sebebi) from web_siparisler where id = p_id;
$$;

-- ===== Kasa (Hippos) tarafı — kasa anahtarı ister =====
create or replace function public.kasa_menu_yayinla(p_anahtar text, p_veri jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not _kasa_mi(p_anahtar) then raise exception 'Yetkisiz'; end if;
  update web_menu set veri = p_veri, guncellendi = now() where id = 1;
end $$;

create or replace function public.kasa_ayarlar(p_anahtar text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not _kasa_mi(p_anahtar) then raise exception 'Yetkisiz'; end if;
  return coalesce((select jsonb_object_agg(anahtar, ayar) from web_urun_ayar), '{}'::jsonb);
end $$;

create or replace function public.kasa_ayar_kaydet(p_anahtar text, p_urun text, p_ayar jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not _kasa_mi(p_anahtar) then raise exception 'Yetkisiz'; end if;
  insert into web_urun_ayar (anahtar, ayar, guncellendi) values (p_urun, p_ayar, now())
  on conflict (anahtar) do update set ayar = excluded.ayar, guncellendi = now();
end $$;

create or replace function public.kasa_bekleyenler(p_anahtar text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not _kasa_mi(p_anahtar) then raise exception 'Yetkisiz'; end if;
  return coalesce((select jsonb_agg(to_jsonb(s) order by s.created_at) from web_siparisler s where s.durum = 'bekliyor'), '[]'::jsonb);
end $$;

create or replace function public.kasa_karar(p_anahtar text, p_id uuid, p_durum text, p_sebep text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not _kasa_mi(p_anahtar) then raise exception 'Yetkisiz'; end if;
  if p_durum not in ('onaylandi','reddedildi') then raise exception 'Geçersiz durum'; end if;
  -- Sadece hâlâ bekleyen sipariş karara bağlanır (iki kasa aynı anda basarsa ikincisi false alır)
  update web_siparisler set durum = p_durum, red_sebebi = p_sebep, karar_zamani = now()
   where id = p_id and durum = 'bekliyor';
  get diagnostics n = row_count;
  return n = 1;
end $$;

-- Uyku modunu engellemek için günlük ziyaret (cron-job.org bunu çağırır)
create or replace function public.uyan() returns text language sql stable as $$ select 'ok'::text $$;

-- 90 günden eski kararlı siparişler temizlenir
create or replace function public.kasa_temizle(p_anahtar text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not _kasa_mi(p_anahtar) then raise exception 'Yetkisiz'; end if;
  delete from web_siparisler where durum <> 'bekliyor' and created_at < now() - interval '90 days';
end $$;

-- Çağırma izinleri (yeni Supabase kuralı: izinler açıkça verilmeli)
revoke all on function public.web_menu_oku() from public;
revoke all on function public.siparis_ver(jsonb) from public;
revoke all on function public.siparis_durum(uuid) from public;
revoke all on function public.kasa_menu_yayinla(text, jsonb) from public;
revoke all on function public.kasa_ayarlar(text) from public;
revoke all on function public.kasa_ayar_kaydet(text, text, jsonb) from public;
revoke all on function public.kasa_bekleyenler(text) from public;
revoke all on function public.kasa_karar(text, uuid, text, text) from public;
revoke all on function public.kasa_temizle(text) from public;
grant execute on function public.web_menu_oku() to anon, authenticated;
grant execute on function public.siparis_ver(jsonb) to anon, authenticated;
grant execute on function public.siparis_durum(uuid) to anon, authenticated;
grant execute on function public.uyan() to anon, authenticated;
grant execute on function public.kasa_menu_yayinla(text, jsonb) to anon, authenticated;
grant execute on function public.kasa_ayarlar(text) to anon, authenticated;
grant execute on function public.kasa_ayar_kaydet(text, text, jsonb) to anon, authenticated;
grant execute on function public.kasa_bekleyenler(text) to anon, authenticated;
grant execute on function public.kasa_karar(text, uuid, text, text) to anon, authenticated;
grant execute on function public.kasa_temizle(text) to anon, authenticated;

-- 2. adım: zili bir kasada susturunca tüm kasalarda susması
alter table public.web_siparisler add column if not exists susturuldu boolean not null default false;
create or replace function public.kasa_sustur(p_anahtar text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not _kasa_mi(p_anahtar) then raise exception 'Yetkisiz'; end if;
  update web_siparisler set susturuldu = true where durum = 'bekliyor' and not susturuldu;
end $$;
revoke all on function public.kasa_sustur(text) from public;
grant execute on function public.kasa_sustur(text) to anon, authenticated;

-- 3. adım: onaylanmadan satış ekranında açılan siparişin hangi pakette olduğu
alter table public.web_siparisler add column if not exists acik_paket text;
create or replace function public.kasa_paket_ac(p_anahtar text, p_id uuid, p_paket text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not _kasa_mi(p_anahtar) then raise exception 'Yetkisiz'; end if;
  update web_siparisler set acik_paket = left(p_paket, 40) where id = p_id and durum = 'bekliyor';
end $$;
revoke all on function public.kasa_paket_ac(text, uuid, text) from public;
grant execute on function public.kasa_paket_ac(text, uuid, text) to anon, authenticated;
