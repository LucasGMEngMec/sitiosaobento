# Sitio Sao Bento

Primeiro esboco de um sistema web para gestao rural do Sitio Sao Bento.

## Como abrir

Abra o arquivo `index.html` no navegador. O sistema funciona localmente e salva os dados no `localStorage` do proprio navegador.

## Modulos do MVP

- Painel financeiro com receitas, gastos e resultado.
- Aba de gastos setorizada: equipamentos, manutencao, insumos e documentacao.
- Edicao e exclusao de lancamentos de gastos.
- Cadastro de equipamentos com controle por km, horas, viagens ou manutencao.
- Cadastro de insumos com controle por kg, litros, unidades ou sacos.
- Cadastro em guias para equipamentos, insumos, mao de obra, fornecedores e clientes.
- Edicao e exclusao de cadastros.
- Programacao de entregas com edicao, exclusao e registro automatico de receita prevista.
- Relatorios simples de operacao e resultado financeiro.
- Exportacao CSV compativel com Excel.
- Camada preparada para salvar o estado no Supabase.

## Supabase

Execute o arquivo `supabase-schema.sql` no SQL Editor do Supabase ou crie a tabela abaixo:

```sql
create table app_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz default now()
);
```

Depois preencha `SUPABASE_URL` e `SUPABASE_ANON_KEY` no arquivo `supabaseClient.js`.

## Proximos passos sugeridos

- Adicionar login.
- Criar filtros por periodo, talhao, safra e categoria.
- Exportar relatorios em PDF ou Excel.
- Controlar manutencao preventiva por km/hora.
- Registrar colheita por area plantada e produtividade.
