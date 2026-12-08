-- Aplicar no banco que contém as RPCs start_simulado, save_simulado_draft e submit_simulado.
-- O prazo começa quando o servidor cria a tentativa. Após o prazo a RPC pode
-- finalizar e pontuar as respostas que o servidor já havia recebido.
begin;
create or replace function public.guard_simulado_deadline()
returns trigger language plpgsql set search_path = pg_catalog as $$
begin
  if tg_op = 'INSERT' then
    if new.status = 'in_progress' then new.started_at := clock_timestamp(); end if;
    return new;
  end if;
  if old.status = 'in_progress' then
    if new.started_at is distinct from old.started_at
       or new.time_limit_minutes is distinct from old.time_limit_minutes then
      raise exception 'O prazo de uma tentativa em andamento é fixo';
    end if;
    if old.time_limit_minutes > 0
       and clock_timestamp() >= old.started_at + old.time_limit_minutes * interval '1 minute'
       and to_jsonb(new.answers) is distinct from to_jsonb(old.answers) then
      raise exception using message = 'SIMULADO_PRAZO_ENCERRADO';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists simulado_deadline on public.student_attempts;
create trigger simulado_deadline before insert or update on public.student_attempts
for each row execute function public.guard_simulado_deadline();
commit;
