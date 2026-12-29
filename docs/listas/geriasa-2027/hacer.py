# Tarifa de Geriasa en PDF, JPG y Excel. Cambiar precios en tarifa.json y lanzar: python3 hacer.py <carpeta de salida>
# nota que empieza por «!» = aviso de precio alto (fila en naranja).
# precio null = «precio del día». foto "" = comparte la foto de la fila de arriba.
import json,os,subprocess,sys,html
D=os.path.dirname(os.path.abspath(__file__)); O=os.path.abspath(sys.argv[1]); os.makedirs(O,exist_ok=True)
T=json.load(open(D+'/tarifa.json')); I=D+'/../../../redes/videos/geriasa-2027/img/'
W='www.ferjusanz-frutas-verduras.es'; NOTA=f'{T["fecha"]}. Precios sin IVA (4 %).'
CRED='Foto de la lechuga: Rasbak, Wikimedia Commons, CC BY-SA 3.0 (recortada).'   # obligatorio mientras se use esa foto
hay=lambda f:os.path.exists(f'{D}/fotos/{f}.jpg')   # sin archivo, la fila va sin foto
DESDE='Según la clase'   # con esta nota, el precio sale como «desde»
e=html.escape; eur=lambda p:f'{p:.2f}'.replace('.',',')
def tabla(gs):
    s=''
    for t,fs in gs:
        s+=f'<table><colgroup><col class=c1><col class=c2><col class=c3><col class=c4></colgroup><tr class=h><th colspan=2>{e(t)}<th>Cómo nos viene a nosotros<th class=r>Precio</tr>'
        for i,(f,n,no,fo,p,u) in enumerate(fs):
            k=1
            while i+k<len(fs) and not fs[i+k][0]: k+=1
            s+=('<tr class=ojo>' if no[:1]=='!' else '<tr>')+(f'<td class=f rowspan={k}>'+(f'<img src="fotos/{f}.jpg" alt="">' if hay(f) else '') if f else '')+f'<td><b>{e(n)}</b>'+(f'<i>{e(no.lstrip("!"))}</i>' if no else '')+f'<td>{e(fo)}<td class=r>'+(f'{"desde " if no==DESDE else ""}<strong>{eur(p)} €</strong><i>{"por kilo" if u=="kg" else "la "+u}</i>' if p is not None else '<em>Precio del día</em>')+'</tr>'
        s+='</table>'
    return s
G=T['grupos']; pie=f'<footer>Fernando Sanz · 609 567 354 &nbsp;·&nbsp; Pedidos 609 100 690 &nbsp;·&nbsp; {W}</footer>'
sec=lambda c,x,cl='':f'<section class="{cl}">{x}{pie}</section>'
con=T['condiciones']; yo=T['contacto']
p1=f'<header><div><h1>Tarifa para Geriasa</h1><p>{NOTA}</p></div><img src="{I}logo-oscuro.png" alt="Ferjusanz"></header><div class=pro><b>{e(con[0][0])}</b><span>{e(con[0][1])}</span></div>'+tabla(G[:1]+G[4:])+f'<p class=n>{e(con[1][0])}. {e(con[1][1])}</p>'
p4='<h2>Sugerencias que podéis probar</h2><p class=sub>Son cosas que ya funcionan bien en otros clientes nuestros.</p><div class=des>'+''.join(f'<div><img src="fotos/{f}.jpg" alt=""><h3>{e(t)}</h3><p>{e(x)}'+(f' Más información en la web: <a href="https://{l}">{l.split("/")[0]}, patata pelada</a>.' if l else '')+'</p></div>' for f,t,x,l in T['destacados'])+'</div>'
p5='<h2>Cómo trabajamos</h2><div class=con><div class=ph>'+''.join(f'<img src="{x}.jpg" alt="">' for x in ('fotos/_bascula',I+'camion',I+'furgoneta'))+'</div><ul>'+''.join(f'<li><b>{e(a)}</b>{e(b)}' for a,b in con)+'</ul></div>'+f'<div class="pro yo"><b>{e(yo[0])}</b><p>{e(yo[1])}</p><p>{e(yo[2])}</p></div>'+'<p class=n>La fruta y la verdura cambian con el mercado. Si algún precio cambia, os lo decimos antes de servirlo.<br>FERJUSANZ PRODUCTOS HORTOFRUTÍCOLAS S.L. · Madrid<br><small>'+CRED+'</small></p>'
H=f'''<!doctype html><html lang=es><meta charset=utf-8><title>Tarifa para Geriasa</title><style>
@font-face{{font-family:BC;font-weight:700;src:url({I}barlow-condensed-latin-700-normal.woff2)}}@font-face{{font-family:B;src:url({I}barlow-latin-500-normal.woff2)}}
@page{{size:210mm 297mm;margin:0}}*{{box-sizing:border-box;margin:0;padding:0}}body{{font:12.5pt/1.25 B;color:#12291c;-webkit-print-color-adjust:exact}}
section{{position:relative;width:210mm;height:297mm;padding:10mm 11mm;background:#fff;overflow:hidden;break-after:page}}section:last-child{{break-after:auto}}
h1,h2,h3,th,strong,.pro b{{font-family:BC;font-weight:700;line-height:1}}header{{margin:-10mm -11mm 6mm;padding:9mm 11mm;background:#0c2417;color:#fff;display:flex;justify-content:space-between;align-items:center}}header img{{width:58mm}}h1{{font-size:38pt;margin-bottom:2mm}}
.pro{{background:#f28a1e;color:#1b120a;border-radius:3mm;padding:4.5mm 6mm;margin-bottom:5mm}}.pro b{{display:block;font-size:23pt;margin-bottom:1.5mm}}
.yo{{font-size:13pt;line-height:1.35}}.yo p+p{{margin-top:2mm}}
table{{width:100%;border-collapse:collapse;table-layout:fixed;margin-bottom:4mm}}.c1{{width:23mm}}.c3{{width:60mm}}.c4{{width:34mm}}th{{background:#0f5132;color:#fff;text-align:left;font-size:15pt;padding:2mm 3mm}}th:first-child{{font-size:19pt}}
td{{border-bottom:.25mm solid #d5dbd5;padding:1mm 3mm;vertical-align:middle;height:var(--r)}}td.f{{padding:1mm 0}}td.f img{{display:block;width:20mm;height:15mm;object-fit:cover;border-radius:2mm}}.r{{text-align:right}}.ojo td:not(.f){{background:#fdecd6}}.ojo td i{{color:#8a3f00}}i{{display:block;font-style:normal;font-size:10.5pt;color:#56655b}}td b{{font-weight:400;font-size:13.5pt}}strong{{font-size:20pt;color:#0f5132}}em{{font-style:normal;color:#8a4a06}}
.a{{--r:17.4mm}}.b{{--r:17.4mm}}.c{{--r:16.2mm}}.c td.f img{{height:14mm}}.n{{font-size:11.5pt;color:#33443a}}footer{{position:absolute;left:11mm;right:11mm;bottom:5.5mm;border-top:.3mm solid #0f5132;padding-top:2mm;font-size:10.5pt;color:#0f5132;text-align:center}}
h2{{font-size:32pt;color:#0f5132;margin-bottom:3mm}}h3{{font-size:19pt;color:#0f5132;margin:2.5mm 0 1mm}}.sub{{font-size:14pt}}.des{{margin-top:4mm;font-size:13pt;line-height:1.3}}.des>div{{display:grid;grid-template-columns:37mm 1fr;grid-template-rows:auto 1fr;column-gap:7mm;margin-bottom:3.5mm;align-items:start}}.des img{{grid-row:1/3;width:37mm;height:37mm;object-fit:cover;border-radius:2.5mm;display:block}}.des a{{color:#0f5132}}
.con{{display:flex;gap:7mm;margin:5mm 0 6mm}}.ph{{width:58mm;display:flex;flex-direction:column;gap:4mm}}.ph img{{width:100%;height:48mm;object-fit:cover;border-radius:2.5mm}}ul{{flex:1;list-style:none;font-size:13pt;line-height:1.35}}li{{margin-bottom:5mm}}li b{{display:block;font:700 19pt/1.15 BC;color:#0f5132}}
</style>{sec(0,p1,'a')}{sec(0,tabla(G[1:2]),'b')}{sec(0,tabla(G[2:4]),'c')}{sec(0,p4)}{sec(0,p5)}</html>'''
open(D+'/_tarifa.html','w').write(H); N=O+'/Ferjusanz-Tarifa-Geriasa-2027'
js='''const{chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:794,height:1123},deviceScaleFactor:2});await p.goto('file://'+process.argv[1]);await p.evaluate(()=>document.fonts.ready);
const s=await p.$$('section');for(let i=0;i<s.length;i++){const x=await s[i].evaluate(e=>{const f=e.querySelector('footer').getBoundingClientRect().top,m=Math.max(...[...e.children].filter(c=>c.tagName!='FOOTER').map(c=>c.getBoundingClientRect().bottom));return Math.round(f-m)});if(x<0)throw Error('la hoja '+(i+1)+' se sale '+x);console.log('hoja',i+1,'sobra',x);await s[i].screenshot({path:process.argv[2]+'-'+(i+1)+'.jpg',type:'jpeg',quality:88})}
await p.pdf({path:process.argv[2]+'.pdf',preferCSSPageSize:true,printBackground:true});await b.close()})().catch(e=>{console.error(e);process.exit(1)})'''
subprocess.run(['node','-e',js,D+'/_tarifa.html',N],check=True); os.remove(D+'/_tarifa.html')
from openpyxl import Workbook
from openpyxl.drawing.image import Image
from openpyxl.styles import Font,PatternFill,Alignment,Border,Side
wb=Workbook(); w=wb.active; w.title='Tarifa'; ver=PatternFill('solid',fgColor='0F5132'); cen=Alignment(vertical='center',wrap_text=True)
for c,a in zip('ABCDE',(17,36,30,18,12)): w.column_dimensions[c].width=a
w.append(['Tarifa para Geriasa · Ferjusanz']); w['A1'].font=Font(name='Calibri',bold=True,size=20,color='0F5132'); w.row_dimensions[1].height=30
w.append([NOTA+' Fernando Sanz, 609 567 354']); w.append([con[0][0]+'. '+con[0][1]]); w.merge_cells('A3:E3'); w['A3'].alignment=cen; w['A3'].fill=PatternFill('solid',fgColor='F9C98F'); w.row_dimensions[3].height=36
w.append(['Foto','Producto','Cómo nos viene a nosotros','Precio','Por']); w.freeze_panes='A5'
for c in w[4]: c.font=Font(name='Calibri',bold=True,color='FFFFFF'); c.fill=ver
lin=Border(bottom=Side(style='thin',color='D5DBD5'))
for t,fs in G:
    w.append([t]); r=w.max_row; w.row_dimensions[r].height=22
    for c in w[r]: c.fill=PatternFill('solid',fgColor='E9F0EA'); c.font=Font(name='Calibri',bold=True,size=14,color='0F5132')
    for f,n,no,fo,p,u in fs:
        w.append([None,n+(f'\n{no.lstrip("!")}' if no else ''),fo,p if p is not None else 'del día',u]); r=w.max_row; w.row_dimensions[r].height=54
        for c in w[r]: c.alignment=cen; c.border=lin
        if no[:1]=='!':
            for c in w[r][1:]: c.fill=PatternFill('solid',fgColor='FDECD6')
        w.cell(r,4).alignment=Alignment(horizontal='right',vertical='center'); w.cell(r,4).number_format=('"desde "' if no==DESDE else '')+'0.00 "€"'; w.cell(r,4).font=Font(name='Calibri',bold=True,size=13)
        if f and hay(f): im=Image(f'{D}/fotos/{f}.jpg'); im.width,im.height=90,67; w.add_image(im,f'A{r}')
w.page_setup.orientation='portrait'; w.page_setup.paperSize=9; w.page_setup.fitToWidth=1; w.page_setup.fitToHeight=0; w.sheet_properties.pageSetUpPr.fitToPage=True; w.print_title_rows='4:4'
q=wb.create_sheet('Cómo trabajamos'); q.page_setup.orientation='landscape'; q.page_setup.paperSize=9; q.page_setup.fitToWidth=1; q.page_setup.fitToHeight=0; q.sheet_properties.pageSetUpPr.fitToPage=True; q.column_dimensions['A'].width=36; q.column_dimensions['B'].width=85
for a,b in con+[[yo[0],yo[1]+' '+yo[2]]]+[['Sugerencias que podéis probar','Son cosas que ya funcionan bien en otros clientes nuestros.']]+[[t,x+(' Más información: https://'+l if l else '')] for _,t,x,l in T['destacados']]+[['Si cambia algún precio','La fruta y la verdura cambian con el mercado. Si algún precio cambia, os lo decimos antes de servirlo.'],['Créditos',CRED]]:
    q.append([a,b]); r=q.max_row; q.row_dimensions[r].height=50 if len(b)<260 else 100
    for c in q[r]: c.alignment=cen; c.border=lin
    q.cell(r,1).font=Font(name='Calibri',bold=True,color='0F5132',size=12)
wb.save(N+'.xlsx')
