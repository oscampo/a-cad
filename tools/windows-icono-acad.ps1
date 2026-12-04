# Pone el icono de A-CAD a los archivos .acad en Windows (Chrome o Edge con A-CAD instalada como app).
# Por qué hace falta: Chrome registra el tipo .acad pero deja vacío su DefaultIcon (error de Chromium 542665426),
# y el Explorador muestra el icono genérico. Este script copia el icono de la app, que sí está bien registrado.
# Solo toca HKCU (tu usuario). Uso:  powershell -ExecutionPolicy Bypass -File tools\windows-icono-acad.ps1
# Si Chrome reinstala o actualiza la app y el icono vuelve a desaparecer, se vuelve a correr.
$ext = 'HKCU:\Software\Classes\.acad\OpenWithProgids'
if (-not (Test-Path $ext)) { Write-Host 'No hay ningun programa registrado para .acad. Instala A-CAD como app y abre un .acad una vez.'; exit 1 }
$arregladas = 0
foreach ($progId in (Get-Item $ext).Property) {
  $base = "HKCU:\Software\Classes\$progId"
  if (-not (Test-Path "$base\Application")) { continue }
  $icono = (Get-ItemProperty "$base\Application" -ErrorAction SilentlyContinue).ApplicationIcon
  $actual = (Get-ItemProperty "$base\DefaultIcon" -ErrorAction SilentlyContinue).'(default)'
  if (-not $icono) { continue }
  if ($actual -and $actual -notmatch '^,') { Write-Host "$progId ya tiene icono: $actual"; continue }
  if (-not (Test-Path "$base\DefaultIcon")) { New-Item "$base\DefaultIcon" -Force | Out-Null }
  Set-ItemProperty "$base\DefaultIcon" -Name '(default)' -Value $icono
  Write-Host "$progId -> $icono"
  $arregladas++
}
if ($arregladas) {
  # avisa al Explorador para que vuelva a leer los iconos
  Add-Type -Namespace W -Name N -MemberDefinition '[System.Runtime.InteropServices.DllImport("shell32.dll")] public static extern void SHChangeNotify(int e, int f, System.IntPtr a, System.IntPtr b);'
  [W.N]::SHChangeNotify(0x08000000, 0, [System.IntPtr]::Zero, [System.IntPtr]::Zero)
  Write-Host "Listo: $arregladas registro(s) corregido(s). Si el icono no cambia de inmediato, cierra y abre la carpeta."
} else { Write-Host 'Nada que corregir.' }
