-- Vídeo da aula no Google Drive (ID do arquivo). Tem prioridade sobre tella e youtube_id.
alter table public.lessons add column if not exists drive text;

do $$
begin
  if to_regclass('public.lesson_overrides') is not null then
    alter table public.lesson_overrides add column if not exists drive text;
  end if;
end $$;
