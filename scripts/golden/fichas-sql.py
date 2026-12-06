#!/usr/bin/env python3
# Golden -> SQL que RELLENA HUECOS (nunca cambia lo escrito) en clientes y proveedores de la app, por código.
# Uso: python3 -I scripts/golden/fichas-sql.py <carpeta_csv> > salida.sql
# Lee Clientes.csv, Direcciones.csv, Personas.csv, Proveedores.csv, DireccionesProv.csv, PersonasProv.csv.
import glob, csv, sys, re, json
G = sys.argv[1]
rd = lambda f: list(csv.DictReader(open(f'{G}/{f}', encoding='utf-8-sig'), delimiter=';'))
s = lambda v: (v or '').strip()
CAMPOS = ['nif', 'direccion', 'codigo_postal', 'localidad', 'telefono', 'email']
NOMBRES = {}
RE_MAIL = re.compile(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+')
assert RE_MAIL.search('Web: Info@Bar.es ').group(0) == 'Info@Bar.es' and not RE_MAIL.search('www.bar.es')
def fichas(maestro, dirs_f, pers_f, ref):
    m = {r['Contador']: r for r in rd(maestro)}
    dirs, mails = {}, {}
    for d in rd(dirs_f): dirs.setdefault(d[ref], []).append(d)
    for p in rd(pers_f):
        if s(p['EMail']): mails.setdefault(p[ref], s(p['EMail']))
    # Tito, 6/12/2026: en Golden muchos correos están escritos en «Pagina Web», «Fax», «Horario» o «Telefono2» de la ficha o la dirección
    def correo(*filas):
        for r in filas:
            for k in ('Pagina Web', 'Fax', 'Horario', 'Telefono2', 'Telefono1'):
                x = RE_MAIL.search(s(r.get(k)))
                if x: return x.group(0).lower()
        return ''
    out = []
    for c, g in m.items():
        ds = sorted(dirs.get(c, []), key=lambda d: (d['Fiscal'] != 'True', not s(d['Domicilio'])))
        f = ds[0] if ds else {}
        tel = next((s(d['Telefono1']) or s(d['Telefono2']) for d in ds if s(d['Telefono1']) or s(d['Telefono2'])), '')
        cp = s(f.get('C Postal'))
        if ref == 'Cliente': NOMBRES[s(g['Codigo'])] = (s(g['Nombre Fiscal']), s(f.get('Nombre Comercial')))
        out.append({'codigo': s(g['Codigo']), 'nif': s(g['CIF']), 'direccion': s(f.get('Domicilio')).replace(';', ', '),
                    'codigo_postal': cp if re.fullmatch(r'\d{5}', cp) else '', 'localidad': s(f.get('Poblacion')),
                    'telefono': tel, 'email': mails.get(c, '') or correo(g, *ds)})
    return [{k: (v or None) for k, v in x.items()} for x in out if x['codigo']]
def sql(tabla, filas):
    j = json.dumps(filas, ensure_ascii=False).replace("'", "''")
    sets = ', '.join(f"{c}=coalesce(nullif(trim(t.{c}),''),v.{c})" for c in CAMPOS)
    cond = ' or '.join(f"(coalesce(trim(t.{c}),'')='' and v.{c} is not null)" for c in CAMPOS)
    return (f"u_{tabla} as (update {tabla} t set {sets} from json_to_recordset('{j}') as v(codigo text,{','.join(c+' text' for c in CAMPOS)}) "
            f"where t.codigo=v.codigo and ({cond}) returning 1)")
cl, pv = fichas('Clientes.csv', 'Direcciones.csv', 'Personas.csv', 'Cliente'), fichas('Proveedores.csv', 'DireccionesProv.csv', 'PersonasProv.csv', 'Proveedor')
assert cl and pv and all(set(x) == {'codigo', *CAMPOS} for x in cl + pv)
# Tito, 2/12/2026 («Arréglalos»): los clientes que Carmen da de alta en Golden no llegaban a la app (solo se rellenaban huecos).
# Ahora, para los clientes con factura o albarán en los últimos 45 días («Reciente Cabecera…»):
#  - si en la app ya hay UNA ficha con su mismo NIF pero otro código, se le pone el código de Golden (el viejo queda en «alias»);
#  - si no hay ninguna, se da de alta con los datos de Golden. Nunca se borra nada.
recientes = {s(r['Cliente Proveedor']) for f in glob.glob(f'{G}/*Reciente Cabecera Facturacion*.csv') for r in csv.DictReader(open(f, encoding='utf-8-sig'), delimiter=';') if r.get('Tipo') in ('A', 'F')}
nuevos = [dict(x, nombre=NOMBRES[x['codigo']][0] or x['codigo'], nombre_comercial=NOMBRES[x['codigo']][1] or None) for x in cl if x['codigo'] in recientes and x['codigo'] in NOMBRES]
jn = json.dumps(nuevos, ensure_ascii=False).replace("'", "''")
norm = lambda c: f"upper(regexp_replace(coalesce({c},''),'[^A-Za-z0-9]','','g'))"
extra = (f"n as (select * from json_to_recordset('{jn}') as v(codigo text,nombre text,nombre_comercial text,{','.join(c+' text' for c in CAMPOS)})), "
         f"r_clientes as (update clientes t set codigo = n.codigo, alias = array_append(t.alias, t.codigo) from n where {norm('n.nif')} <> '' and {norm('t.nif')} = {norm('n.nif')} "
         f"and not exists (select 1 from clientes x where x.codigo = n.codigo) and (select count(*) from clientes y where {norm('y.nif')} = {norm('n.nif')}) = 1 returning 1), "
         f"a_clientes as (insert into clientes (codigo, nombre, nombre_comercial, {', '.join(CAMPOS)}, notas) select n.codigo, n.nombre, n.nombre_comercial, {', '.join('n.'+c for c in CAMPOS)}, "
         f"'Alta automática desde Golden (' || to_char(now() at time zone 'Europe/Madrid', 'DD/MM/YYYY') || ')' from n "
         f"where not exists (select 1 from clientes x where x.codigo = n.codigo or ({norm('n.nif')} <> '' and {norm('x.nif')} = {norm('n.nif')})) returning 1)")
print(f"with {sql('clientes', cl)}, {sql('proveedores', pv)}, {extra} select (select count(*) from u_clientes) clientes_completados, (select count(*) from u_proveedores) proveedores_completados, (select count(*) from r_clientes) clientes_enlazados_por_nif, (select count(*) from a_clientes) clientes_nuevos")
