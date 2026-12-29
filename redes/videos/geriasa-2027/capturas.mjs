import { createRequire } from 'module'; import http from 'http'; import fs from 'fs';
const { chromium } = createRequire('/home/user/ferjusanz-app/scripts/claude-entra.mjs')('playwright');
const P='/home/user/ferjusanz-app/public';
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=P+(u==='/'?'/index.html':u);if(!fs.existsSync(f)){r.writeHead(404);return r.end();}
 r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.js')?'text/javascript':f.endsWith('.png')?'image/png':'application/octet-stream'});r.end(fs.readFileSync(f));}).listen(8123);
const r2=n=>Math.round(n*100)/100;
// nombre, cantidad, unidad, precio de EJEMPLO
const PR=[['Patata Agria',50,'kg',.7],['Cebolla',25,'kg',.9],['Zanahoria',10,'kg',.95],['Calabacín',8,'kg',1.9],['Puerro',5,'kg',1.8],['Tomate pera',6,'kg',1.9],['Manzana Golden',18,'kg',1.5],['Pera conferencia',12,'kg',1.8],['Clementina',20,'kg',1.9],['Naranja de mesa',20,'kg',1.4]];
const cli={id:'g1',codigo:'GERIASA',nombre:'Geriatría y Sanidad, S.A.',nombre_comercial:'Geriasa',localidad:'Brunete',forma_pago:'credito',activo:true};
const lin=k=>PR.map(p=>({nombre:p[0],cantidad_pedida:p[1],unidad_pedida:'kg',peso_real:r2(p[1]*k),unidad_precio:'kg',precio:p[3],iva:4,iva_producto:4}));
const alb=(num,fecha,k)=>({ok:true,serie:'F',numero:num,fecha,entregado_at:fecha+'T07:42:00',cliente:cli,lineas:lin(k)});
const base=k=>r2(lin(k).reduce((t,l)=>t+r2(l.peso_real*l.precio),0)), tot=k=>r2(base(k)*1.04);
const ALB=[alb(1204,'2027-03-08',1),alb(1131,'2027-03-01',.9)];
const mk=(numero,fecha,FE,x)=>{const lineas=FE.flatMap(a=>lin(a[2]).map(l=>({albaran:`Alb. F/${a[0]} de ${a[1].split('-').reverse().join('/')}`,descripcion:l.nombre,cantidad:l.peso_real,precio:l.precio,iva:4,neto:r2(l.peso_real*l.precio)})));
 const b=r2(lineas.reduce((t,l)=>t+l.neto,0)),total=r2(b*1.04);
 return {det:{ok:true,numero,fecha,cliente:'Geriasa',cliente_datos:{nombre:cli.nombre,localidad:'Brunete'},total,lineas,iva:[{tipo:4,base:b,cuota:r2(b*.04)}]},
 f:{numero,fecha,total,estado:'pendiente',pend:total,cobros:[],albs:FE.map(a=>({numero:'F/'+a[0],fecha:a[1],total:tot(a[2])})),albaranes:FE.map(a=>'F/'+a[0]).join(', '),...x}};};
const F2=mk('P/27.102','2027-02-28',[['1058','2027-02-22',1],['0987','2027-02-15',.9],['0912','2027-02-08',1]]);
const F1=mk('P/27.031','2027-01-31',[['0835','2027-01-25',1],['0761','2027-01-18',1]],{estado:'pagada',pend:0,pagada_el:'2027-02-15',cobros:[{forma:'transferencia'}]});
const FAC={ok:true,nif_empresa:'B87446670',debe:F2.f.total,facturas:[F2.f,F1.f],albaranes:[]};const detF=F2.det;
fs.writeFileSync('datos.json',JSON.stringify({PR,total:tot(1),base:base(1),fac:detF.total}));
const b=await chromium.launch();
const nuevo=async()=>{const c=await b.newContext({viewport:{width:412,height:860},deviceScaleFactor:2,locale:'es-ES',timezoneId:'Europe/Madrid',serviceWorkers:'block',acceptDownloads:true});const p=await c.newPage();await p.clock.setFixedTime(new Date('2027-03-08T08:05:00+01:00'));p.on('pageerror',e=>console.log('ERR',e.message.slice(0,200)));
 return p;};
const solo=process.argv[2];
if(!solo||solo==='portal'){
 for(const [suf,F] of [['',FAC]]){
 const p=await nuevo();
 await p.route(/supabase\.co/,async r=>{const u=r.request().url();const f=u.includes('portal_facturas')?F:u.includes('portal_factura')?detF:u.includes('portal_cliente')?{ok:true,cliente:cli,limite:null,albaranes:ALB}:u.includes('portal_albaran')?ALB[0]:null;
  if(!f&&!/portal_seg/.test(u))console.log('?',u.slice(0,140));await r.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'},contentType:'application/json',body:JSON.stringify(f)});});
 await p.goto('http://localhost:8123/?c='+'c0c0c0c0'.repeat(4));await p.waitForTimeout(2500);
 await p.screenshot({path:`cap/portal${suf}.png`,fullPage:true});
 if(!suf){const f=p.locator('button.pub-fila',{hasText:'Factura P/27.102'}).first();await f.click();await p.waitForTimeout(900);await p.screenshot({path:'cap/factura.png',fullPage:true});
  const[d]=await Promise.all([p.waitForEvent('download'),p.getByText('Descargar la factura (PDF)').click()]);await d.saveAs('cap/factura.pdf');
  await p.goBack().catch(()=>{});await p.waitForTimeout(500);await p.goto('http://localhost:8123/?c='+'c0c0c0c0'.repeat(4));await p.waitForTimeout(2000);
  await p.locator('button.pub-fila',{hasText:/F 0*1204/}).first().click();await p.waitForTimeout(900);await p.screenshot({path:'cap/albaran_pub.png',fullPage:true});
  await p.getByText('Ver albarán').first().click();await p.waitForTimeout(700);await p.screenshot({path:'cap/albaran_papel.png',fullPage:false});}
 }}
if(!solo||solo==='app'){
 const p=await nuevo();await p.route(/supabase\.co/,r=>r.abort());
 await p.addInitScript(()=>{localStorage.setItem('fj_practica','1');localStorage.setItem('fj_practica_cfg',JSON.stringify({nombre:'Ferjusanz',rol:'admin'}));});
 await p.goto('http://localhost:8123/');await p.waitForTimeout(3000);await p.screenshot({path:'cap/inicio.png'});
 await p.evaluate(({PR,cli})=>{const D=window.__DB;D.clientes=[cli];D.productos=PR.map((x,i)=>({id:'q'+i,codigo:String(100+i),nombre:x[0],unidad_venta:'kg',unidad_precio:'kg',iva:4,activo:true}));
  D.pedidos=[{id:'og',cliente_id:'g1',fecha_entrega:'2027-03-08',estado:'pendiente',notas:'',preparador_id:null}];
  D.lineas_pedido=PR.map((x,i)=>({id:'k'+i,pedido_id:'og',producto_id:'q'+i,cantidad_pedida:x[1],unidad_pedida:'kg',peso_real:i<6?x[1]:null,unidad_precio:'kg',precio:x[3],iva:4,estado:i<6?'hecha':'pendiente',version:1}));
  D.whatsapp_pedidos=[{id:'w1',estado:'nuevo',tipo:'text',created_at:'2027-03-06T16:20:00Z',telefono:'34600000000',nombre_contacto:'Cocina',cliente_id:'g1',clientes:cli,fecha_entrega:'2027-03-08',lineas:PR.map((x,i)=>({cantidad:x[1],unidad:'kg',producto:x[0],producto_id:'q'+i})),texto_original:'Hola, para el lunes'}];
 },{PR,cli});

 await p.addStyleTag({content:'#banner,.banner,.practica-ban{display:none!important}'});
 const limpia=()=>p.evaluate(()=>{const quita=/^(Salir|🆘|SOS|A\+|🌙|☀️|← Volver|🗑|Anular|Archivar|📝 Ver historial|Eliminar)/;
  document.querySelectorAll('body *').forEach(e=>{const s=getComputedStyle(e);if(s.position==='fixed')e.style.display='none';const t=(e.textContent||'').trim();
   if(/^MODO PR/.test(t)&&t.length<120)e.style.display='none';if(e.tagName==='BUTTON'&&/Borrar|Eliminar|Anular|Archivar|historial|Guardar este|Descartar|Apuntar uno|Poner \/ cambiar|cómo queda/.test(t))e.style.display='none';
   if(e.className==='aviso-card'&&/Todos los pedidos que llegan/.test(t))e.style.display='none';});});
 await p.evaluate(()=>go('whatsapp',{}));await p.waitForTimeout(1200);await limpia();await p.screenshot({path:'cap/entrante.png',fullPage:true});
 for(const n of [0,3,6,10]){await p.evaluate(n=>{window.__DB.lineas_pedido.forEach((l,i)=>{l.estado=i<n?'hecha':'pendiente';l.peso_real=i<n?l.cantidad_pedida:null;});go('inicio');},n);await p.waitForTimeout(400);await p.evaluate(()=>go('pedido',{id:'og'}));await p.waitForTimeout(1200);await limpia();await p.screenshot({path:`cap/pesar${n}.png`,fullPage:true});}
}
await b.close();srv.close();
