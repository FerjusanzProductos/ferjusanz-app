# Cruza cobros pendientes de Golden con los ingresos del banco por importe exacto (factura sola o varias del mismo cliente), hasta 150 días después.
# El Excel de CaixaBank corta el concepto a 17 letras (sin nombre del que paga) y algunas fechas vienen con día y mes cambiados.
import openpyxl, json, datetime as dt, itertools, collections
import sys  # uso: python3 -I scripts/banco/cruce-cobros.py <movimientos.xlsx de CaixaBank> <pendientes.json de golden_tesoreria>
rows=list(openpyxl.load_workbook(sys.argv[1],read_only=True).active.iter_rows(values_only=True))[3:]
def fecha(v):
    if isinstance(v,dt.datetime): return dt.date(v.year, v.day, v.month)  # Excel giró día y mes
    d,m,y=map(int,v.split('/')); return dt.date(y,m,d)
inc=[(r[0],fecha(r[1]),round(r[2],2)) for r in rows if isinstance(r[2],(int,float)) and r[2]>0]
pen=json.load(open(sys.argv[2]))
por=collections.defaultdict(list)
for p in pen: p['f']=dt.date.fromisoformat(p['fecha_factura']); p['r']=float(p['resto']); por[p['codigo']].append(p)
usados=set(); out=[]
def buscar(imp,desde):
    return [(k,x) for k,x in enumerate(inc) if k not in usados and abs(x[2]-imp)<0.005 and desde<=x[1]<=desde+dt.timedelta(days=150)]
for cod,ps in por.items():
    grupos=[(p,) for p in ps]+[c for n in range(2,len(ps)+1) for c in itertools.combinations(ps,n)]
    hechos=set()
    for g in grupos:
        if any(p['contador'] in hechos for p in g): continue
        imp=round(sum(p['r'] for p in g),2); m=buscar(imp,max(p['f'] for p in g))
        if m:
            k,x=m[0]; usados.add(k); hechos.update(p['contador'] for p in g)
            out.append((cod,g[0]['nombre'],[f"{p['serie']}/{p['numero']} {p['f']:%d/%m} {p['r']:.2f}" for p in g],imp,x,len(m)))
for o in out: print(o[0],'|',o[1],'|',', '.join(o[2]),'| =',o[3],'| banco:',o[4][0],o[4][1].strftime('%d/%m/%Y'),'| candidatos',o[5])
print(len(out),'grupos;',sum(len(o[2]) for o in out),'facturas;',round(sum(o[3] for o in out),2),'€')
