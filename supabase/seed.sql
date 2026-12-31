-- Reference data for development. NOTHING HERE IS VERIFIED: the band
-- coefficients are invented placeholders and the quotas come from secondary
-- sources. Replace both from official MHRSD decisions before real use.

insert into public.nitaqat_sector_rules (activity_code, name_en, name_ar, band, m, c, effective_from, source)
select s.code, s.name_en, s.name_ar, b.band::public.nitaqat_band, 1.0, s.base + b.step, date '2026-01-01', 'placeholder'
from (values
  ('construction', 'Construction', 'المقاولات', 4.0),
  ('retail', 'Retail', 'التجزئة', 18.0),
  ('it', 'Information Technology', 'تقنية المعلومات', 16.0),
  ('hospitality', 'Hospitality', 'الضيافة', 17.0),
  ('healthcare', 'Healthcare', 'الرعاية الصحية', 20.0),
  ('manufacturing', 'Manufacturing', 'الصناعة', 12.0)
) as s (code, name_en, name_ar, base)
cross join (values ('low_green', 0), ('medium_green', 5), ('high_green', 10), ('platinum', 18)) as b (band, step);

insert into public.profession_quotas
  (profession_key, name_en, name_ar, min_percentage, min_wage, min_headcount, effective_from, source)
values
  ('accounting', 'Accounting', 'المحاسبة', 50, 4500, 5, '2026-10-27', 'secondary sources'),
  ('engineering', 'Engineering', 'الهندسة', 30, 8000, 5, '2026-06-30', 'secondary sources'),
  ('community_pharmacy', 'Community Pharmacy', 'صيدلية المجتمع', 35, 7000, 5, '2025-07-27', 'secondary sources');
