# Ficha y condiciones en PDF rellenable, para firmar con certificado (Autofirma). Uso: python3 docs/clientes/residencia-san-jose/ficha.py
import os
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor as H, white
from reportlab.lib.utils import simpleSplit
D=os.path.dirname(os.path.abspath(__file__)); L=os.path.join(D,'../../../marca/logo/logo-principal-fondo-oscuro.png')
c=canvas.Canvas(D+'/Ferjusanz - Ficha y condiciones - Residencia San Jose.pdf',pagesize=(595,842)); c.setTitle('Ficha de cliente y condiciones de suministro'); c.setAuthor('Ferjusanz Productos Hortofrutícolas S.L.')
G,T,M=H('#7a1f1f'),H('#2b1a14'),H('#6d5348'); X,A=40,515; y=0
def cab(t):
    global y
    c.setFillColor(H('#4a1212')); c.rect(0,762,595,80,0,1); c.drawImage(L,32,772,180,60,mask='auto')
    c.setFillColor(white); c.setFont('Helvetica-Bold',13); c.drawRightString(555,806,t[0]); c.setFont('Helvetica',10); c.drawRightString(555,789,t[1]); y=738
def sec(t):
    global y
    c.setFillColor(G); c.setFont('Helvetica-Bold',12.5); c.drawString(X,y,t); y-=17
def txt(t,b=False,x=X,s=10,w=None):
    global y
    c.setFillColor(T); f='Helvetica-Bold' if b else 'Helvetica'; c.setFont(f,s)
    for l in simpleSplit(t,f,s,w or A-(x-X)): c.drawString(x,y,l); y-=s*1.36
def par(a,b):
    global y
    c.setFillColor(M); c.setFont('Helvetica',10); c.drawString(X,y,a); txt(b,x=160); y-=2
def campo(n,t,x,w,v='',h=19,tip=None):
    c.setFillColor(M); c.setFont('Helvetica',9); c.drawString(x,y,t)
    c.acroForm.textfield(name=n,tooltip=tip or t,value=v,x=x,y=y-h-4,width=w,height=h,fontName='Helvetica',fontSize=10,borderWidth=.7,borderColor=H('#c9ab95'),fillColor=H('#fdf6ee'),textColor=T,forceBorder=True,fieldFlags='multiline' if h>25 else '')
def fila(*cs):
    global y
    w=(A-15*(len(cs)-1))/len(cs)
    for i,(n,t,v) in enumerate(cs): campo(n,t,X+i*(w+15),w,v)
    y-=37
cab(('Ficha de cliente y condiciones de suministro','Residencia San José, Chinchón'))
sec('1. Las partes')
par('Proveedor','FERJUSANZ PRODUCTOS HORTOFRUTÍCOLAS S.L. · NIF B87446670 · C/ Carare, 2, 3.º D, 28033 Madrid · 91 763 21 86')
par('Su contacto','Fernando Sanz · 609 567 354')
par('Cliente','ANTONIO PAEZ S.L.U. (Residencia San José) · NIF B84947118')
par('Entrega','C/ Teniente Ortiz de Zárate, 56 · 28370 Chinchón (Madrid)'); y-=8
sec('2. Datos del cliente (puede escribir en las casillas y corregir lo que haga falta)')
fila(('contacto','Persona de contacto','Irene González'),('movil','Móvil de contacto','657 015 399'))
fila(('telefono','Teléfono de la residencia','91 894 00 39'),('correo','Correo para las facturas','info@residencia3edadsanjose.es'))
fila(('cocina','Responsable de cocina',''),('movil_cocina','Móvil de cocina',''))
fila(('pagos','Quién lleva los pagos',''),('tel_pagos','Teléfono de quien lleva los pagos',''))
fila(('dias','Día de reparto','Lunes'),('horario','Horario para recibir el género','Entre las 8:00 y las 13:00'))
campo('observaciones','Observaciones (acceso, dónde dejar el género, quién recibe)',X,A,h=48); y-=72
sec('3. Datos bancarios para el pago')
par('Titular','FERJUSANZ PRODUCTOS HORTOFRUTÍCOLAS S.L.'); par('Cuenta','CaixaBank · IBAN ES63 2100 2441 8802 0016 4501 · BIC CAIXESBBXXX')
c.setFont('Helvetica',8.5); c.setFillColor(M); c.drawRightString(555,28,'Página 1 de 2'); c.showPage()
cab(('Condiciones y firmas','Residencia San José, Chinchón'))
sec('4. Condiciones')
for a,b in [('Suministro.','Patatas, frutas, verduras, huevos, setas, champiñones y legumbres.'),('Pedidos.','Por teléfono o WhatsApp al 609 567 354 (Fernando Sanz) o al 609 100 690.'),
 ('Albarán.','Cada entrega lleva su albarán con el detalle de lo servido.'),('Factura mensual.','A final de mes se emite una factura con todos los albaranes servidos ese mes y se envía por correo electrónico.'),
 ('Pago a mes vencido.','La factura de cada mes se paga al mes siguiente, por transferencia bancaria, como muy tarde el día indicado abajo y poniendo en el concepto el número de factura.'),
 ('Importe variable.','Cada mes se paga solo lo entregado ese mes, según sus albaranes. Este documento vale para todos los meses; no hace falta firmar uno nuevo cada vez.'),
 ('Incidencias.','Cualquier incidencia con el género se comunica en el momento de la entrega o el mismo día, para resolverla cuanto antes.')]:
    txt(a,True); txt(b); y-=5
y-=4; campo('dia_pago','Día límite de pago (del mes siguiente)',X,190); y-=42
campo('otras','Otras condiciones acordadas (si las hay)',X,A,h=58); y-=86
sec('5. Conformidad y firmas'); txt('Ambas partes están de acuerdo con estos datos y condiciones.'); y-=8
fila(('firmante','Nombre y apellidos de quien firma por el cliente',''),('dni','DNI',''))
fila(('cargo','Cargo (administrador, apoderado…)',''),('fecha','Fecha',''))
y-=2
for x,t,s in [(X,'Firma por ANTONIO PAEZ S.L.U.','Firma electrónica con certificado'),(X+265,'Firma por FERJUSANZ','Fernando Sanz')]:
    c.setStrokeColor(H('#c9ab95')); c.rect(x,y-112,250,112); c.setFillColor(T); c.setFont('Helvetica-Bold',10); c.drawString(x+8,y-15,t); c.setFillColor(M); c.setFont('Helvetica',9); c.drawString(x+8,y-28,s)
y-=128; c.setFont('Helvetica',9); c.setFillColor(M)
for l in simpleSplit('Para firmar: rellene primero todas las casillas, guarde el PDF y fírmelo después con Autofirma. Una vez firmado no se debe cambiar nada. Devuélvanos el mismo archivo PDF.','Helvetica',9,A): c.drawString(X,y,l); y-=12
assert y>40,y
c.setFont('Helvetica',8.5); c.drawRightString(555,28,'Página 2 de 2'); c.save()
