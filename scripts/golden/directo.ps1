# Golden -> app en 1 minuto (Tito, 30/12/2026). Solo LEE Golden. Manda los albaranes nuevos o cambiados de los ultimos 14 dias
# a la funcion golden_directo de Supabase (migracion 20261276a). Sin acentos a proposito: PowerShell 5 los rompe sin BOM.
# Instalar: INSTALAR.cmd (lleva un codigo de un solo uso). Copia en el PC: %USERPROFILE%\ClaudeGolden\directo.ps1
param([string]$instalar, [switch]$una, [string]$api = 'https://hvydnjaswdexttogsyen.supabase.co', [string]$llave = 'sb_publishable_B6ZWPBp54OT62yXU3khygQ_eIm6UnVq',
  [string]$cadena = 'Server=192.168.1.30,1434;Database=NET_FJS;Integrated Security=true;Connect Timeout=15;Application Name=GoldenDirecto',
  [string]$dir = "$env:USERPROFILE\ClaudeGolden")
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$fClave = Join-Path $dir 'directo-clave.txt'; $fEstado = Join-Path $dir 'directo-estado.txt'
$consulta = @'
set nocount on; set lock_timeout 5000;
declare @d date = dateadd(day, -14, getdate());
select l.* into #l from (select Contador, Serie, Numero, Linea, Producto, Descripcion, [Uds Servidas], [PVP de la Unidad], [% IVA], [Importe Neto] from [Lineas Facturacion] where Tipo = 'A') l
  join [Cabecera Facturacion] h on h.Tipo = 'A' and h.Serie = l.Serie and h.Numero = l.Numero and h.Fecha >= @d;
select h.Contador, cast(isnull(h.Facturado, 0) as int) facturado, convert(varchar(10), @d, 23) desde,
 (select h.Contador contador, h.Serie serie, cast(h.Numero as varchar(20)) numero, convert(varchar(10), h.Fecha, 23) fecha, h.[Cliente Proveedor] cliente,
    h.[Nombre Fiscal] fiscal, h.NombreComercial comercial, cast(h.[Base IRPF] as decimal(18,2)) base, cast(h.[Total Factura] as decimal(18,2)) total,
    cast(h.[F Pago] as varchar(20)) pago, cast(isnull(h.[Importe a cuenta], 0) as decimal(18,2)) a_cuenta, cast(h.Observaciones as nvarchar(max)) obs,
    (select l.Contador contador, l.Linea orden, l.Producto producto, l.Descripcion descripcion, cast(l.[Uds Servidas] as decimal(18,6)) cantidad,
       cast(l.[PVP de la Unidad] as decimal(18,6)) precio, cast(isnull(l.[% IVA], 0) as decimal(9,2)) iva, cast(l.[Importe Neto] as decimal(18,6)) neto
     from #l l where l.Serie = h.Serie and l.Numero = h.Numero order by l.Linea for json path, include_null_values) lineas
  for json path, include_null_values, without_array_wrapper) j
from [Cabecera Facturacion] h where h.Tipo = 'A' and h.Fecha >= @d and h.[Cliente Proveedor] not like 'NULA%' order by h.Contador;
'@
function Llamar($funcion, $json) {
  $r = Invoke-WebRequest -UseBasicParsing -Method Post -Uri "$api/rest/v1/rpc/$funcion" -Headers @{ apikey = $llave } -ContentType 'application/json; charset=utf-8' -Body ([Text.Encoding]::UTF8.GetBytes($json)) -TimeoutSec 30
  $r.Content
}
function Leer {
  $c = New-Object System.Data.SqlClient.SqlConnection $cadena
  try { $c.Open(); $dt = New-Object System.Data.DataTable; $a = New-Object System.Data.SqlClient.SqlDataAdapter($consulta, $c); [void]$a.Fill($dt); , $dt } finally { $c.Dispose() }
}
function Vuelta($clave) {
  $dt = Leer; if ($dt.Rows.Count -eq 0) { return 'Golden no tiene albaranes en 14 dias' }
  $vivos = @($dt.Rows | ForEach-Object { $_.Contador }) -join ','; $desde = $dt.Rows[0].desde
  $nuevos = @($dt.Rows | Where-Object { $_.facturado -eq 0 -and $script:visto["$($_.Contador)"] -cne $_.j })
  $i = 0
  do {
    $tanda = @($nuevos | Select-Object -Skip $i -First 50); $i += 50
    $quitar = if ($i -ge $nuevos.Count) { ',"p_vivos":[' + $vivos + '],"p_desde":"' + $desde + '"' } else { '' }
    $r = Llamar 'golden_directo' ('{"p_clave":"' + $clave + '","p_albaranes":[' + (@($tanda | ForEach-Object { $_.j }) -join ',') + ']' + $quitar + '}')
    foreach ($f in $tanda) { $script:visto["$($f.Contador)"] = $f.j }
  } while ($i -lt $nuevos.Count)
  "$($nuevos.Count) mandados; $r"
}
if ($instalar) {
  try {
    New-Item -ItemType Directory -Force $dir | Out-Null
    'Mirando si se puede leer Golden...'; $t = Get-Date; $n = (Leer).Rows.Count; "  Bien: $n albaranes de 14 dias en $([int]((Get-Date) - $t).TotalMilliseconds) ms"
    $b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); $clave = -join ($b | ForEach-Object { $_.ToString('x2') })
    'Conectando con la app...'
    if ((Llamar 'golden_directo_alta' ('{"p_codigo":"' + $instalar + '","p_clave":"' + $clave + '"}')) -ne 'true') { throw 'El codigo de instalacion ya se ha usado o ha caducado. Pide otro a Claude.' }
    Set-Content $fClave $clave -Encoding ASCII
    $yo = Join-Path $dir 'directo.ps1'; if ($PSCommandPath -ne $yo) { Copy-Item $PSCommandPath $yo -Force }
    $script:visto = @{}; "  Bien: $(Vuelta $clave)"
    # La tarea se lanza cada 5 min, pero solo hay una a la vez: si se para, vuelve sola. El .vbs es para que no salga ninguna ventana.
    $vbs = Join-Path $dir 'directo.vbs'
    Set-Content $vbs ('CreateObject("WScript.Shell").Run "powershell -NoProfile -ExecutionPolicy Bypass -File ""' + $yo + '""", 0, True') -Encoding Unicode
    $ac = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument "`"$vbs`""
    $tr = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 5) -RepetitionDuration (New-TimeSpan -Days 3650)
    $aj = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit ([TimeSpan]::Zero) -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
    Stop-ScheduledTask 'Golden directo a la app' -ErrorAction SilentlyContinue
    Register-ScheduledTask 'Golden directo a la app' -Action $ac -Trigger $tr -Settings $aj -Force | Out-Null
    Start-ScheduledTask 'Golden directo a la app'
    ''; 'LISTO. Ya puedes cerrar esta ventana.'
  } catch { ''; "NO SE HA PODIDO: $($_.Exception.Message)"; 'Haz una foto a esta ventana y mandasela a Claude.'; exit 1 }
  exit 0
}
$clave = (Get-Content $fClave -TotalCount 1).Trim(); $script:visto = @{}; $v = 0
do {
  try { $m = 'BIEN ' + (Vuelta $clave) } catch { $m = 'FALLO ' + $_.Exception.Message }
  "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $m" | Set-Content $fEstado -Encoding UTF8
  if (++$v % 60 -eq 0) { $script:visto = @{} }   # cada hora, todo otra vez: arregla solo cualquier despiste
  if (-not $una) { Start-Sleep 60 }
} until ($una)
if ($una) { $m }
