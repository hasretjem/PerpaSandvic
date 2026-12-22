-- Perpa Sandviç — Perpa dışı adres (tabela adı + açık adres).
-- Perpa'nın Supabase'inde (perpa-sandvic) SQL Editor'de bir kez çalıştırılır; tekrar çalıştırmak zararsızdır.
-- Çalışınca sitede "Perpa dışı" düğmesi kendiliğinden görünür. A/B blok siparişleri aynen devam eder.

create or replace function public.siparis_ver(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  m jsonb := p->'musteri';
  v_kat int;
  v_id uuid; v_kod int;
  son_dk int;
  v_dis boolean := coalesce((m->'dis') = 'true'::jsonb, false);
begin
  if coalesce(trim(m->>'ad'),'') = '' then raise exception 'Ad gerekli'; end if;
  if v_dis then
    if length(trim(coalesce(m->>'tabela',''))) < 2 then raise exception 'Tabela adı gerekli'; end if;
    if length(trim(coalesce(m->>'adres',''))) < 8 then raise exception 'Adres gerekli'; end if;
  else
    if coalesce(m->>'blok','') not in ('A','B') then raise exception 'Blok A veya B olmalı'; end if;
    v_kat := (m->>'kat')::int;
    if v_kat is null or v_kat < 1 or v_kat > 13 then raise exception 'Kat 1-13 arası olmalı'; end if;
  end if;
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
    jsonb_build_object('ad', left(trim(m->>'ad'),60), 'telefon', left(m->>'telefon',20))
      || case when v_dis
           then jsonb_build_object('dis', true, 'tabela', left(trim(m->>'tabela'),60), 'adres', left(trim(m->>'adres'),160))
           else jsonb_build_object('blok', m->>'blok', 'kat', v_kat, 'daire', left(coalesce(m->>'daire',''),12))
         end,
    left(coalesce(p->>'odeme',''),40), left(coalesce(p->>'not',''),300), p->'kalemler', coalesce((p->>'toplam')::numeric,0)
  ) returning id, kod into v_id, v_kod;
  return jsonb_build_object('id', v_id, 'kod', v_kod);
end $$;

-- Site bu fonksiyona bakıp düğmeyi açar
create or replace function public.site_ozellik() returns jsonb
language sql stable as $$ select '{"perpaDisi": true}'::jsonb $$;
grant execute on function public.site_ozellik() to anon, authenticated;

notify pgrst, 'reload schema';
