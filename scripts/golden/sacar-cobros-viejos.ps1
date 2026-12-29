$out=Get-PSDrive -PSProvider FileSystem | %{"$($_.Root).shortcut-targets-by-id\1xagWKvuh1k8aCcW56Ux2csjBN3OBOq6f\Claude Golden\golden_sql"; "$($_.Root)Mi unidad\Claude Golden\golden_sql"} | ?{Test-Path $_} | select -First 1
if(-not $out){ "FALLO: no encuentro la carpeta de Drive" } else {
$todo=@(); $mal=@()
foreach($y in 11..25){ try {
  $c=New-Object System.Data.SqlClient.SqlConnection "Server=192.168.1.30,1434;Database=NET_FJS$y;Integrated Security=true;Connect Timeout=15"; $c.Open()
  $dt=New-Object System.Data.DataTable; (New-Object System.Data.SqlClient.SqlDataAdapter("select * from [Tesoreria] where Tipo='C'",$c)).Fill($dt)|Out-Null; $c.Close()
  $todo+=@($dt | select @{n='Ano';e={"20$y"}},Contador,Estado,Serie,Numero,'Fecha Factura','Fecha Vencimiento',Total,'Cliente Proveedor','Nombre Fiscal',CIF,Domicilio,Poblacion,'Codigo Postal','Descripcion Corta',FechaCobroPago)
} catch { $mal+="20$y" } }
# Todo junto pesa 32 MB y el conector de Drive solo baja 10: van las no cobradas (y sus repetidas en otros años) y todo 2025, en trozos.
$p=@{}; $todo | ?{$_.Estado -ne 'CO'} | %{$p["$($_.Serie)/$($_.Numero)"]=1}
$s=@($todo | ?{$p["$($_.Serie)/$($_.Numero)"] -or ($_.'Fecha Factura' -is [datetime] -and $_.'Fecha Factura'.Year -ge 2025)})
$todo | group Ano,Estado | select Name,Count | Export-Csv "$out\Resumen cobros viejos.csv" -NoTypeInformation -Encoding UTF8 -Delimiter ';'
for($i=0;$i -lt $s.Count;$i+=25000){ $s | select -Skip $i -First 25000 | Export-Csv "$out\Pendientes viejos $($i/25000+1).csv" -NoTypeInformation -Encoding UTF8 -Delimiter ';' }
"BIEN: $($todo.Count) cobros sacados. Anos que no se han podido leer: $($mal -join ', ')" }
