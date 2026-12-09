-- Placar do dia: cada pessoa do time lança os próprios números (coleção 'placar').
-- Vendas, atendimento, social e análise podem gravar; leitura e cliente só leem/nem veem.
insert into public.role_grants(org_id, role, collection, perms)
select null, g.role, 'placar', g.perms from (values
  ('social', 'rw'), ('sales', 'rw'), ('support', 'rw'), ('analyst', 'rw')
) as g(role, perms)
where not exists (select 1 from public.role_grants r where r.org_id is null and r.role = g.role and r.collection = 'placar');
