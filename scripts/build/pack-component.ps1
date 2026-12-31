[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$Source,
  [Parameter(Mandatory = $true)][string]$Output,
  [switch]$Xiapack
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
$root = (Resolve-Path -LiteralPath $Source).Path.TrimEnd('\')
if (-not (Test-Path -LiteralPath $root -PathType Container)) {
  throw 'Source must be a directory.'
}
$prefix = $root + [IO.Path]::DirectorySeparatorChar
$target = if ([IO.Path]::IsPathRooted($Output)) {
  [IO.Path]::GetFullPath($Output)
} else {
  [IO.Path]::GetFullPath((Join-Path (Get-Location).Path $Output))
}
if ($target.Equals($root, [StringComparison]::OrdinalIgnoreCase) -or
    $target.StartsWith($prefix, [StringComparison]::OrdinalIgnoreCase)) {
  throw 'Output must be outside the package source directory.'
}
if (Test-Path -LiteralPath $target) { throw 'Output already exists; choose a new name.' }
$entries = @(Get-ChildItem -LiteralPath $root -Force -Recurse)
if ($entries | Where-Object { $_.Attributes -band [IO.FileAttributes]::ReparsePoint }) {
  throw 'Links and junctions are not allowed in a package.'
}
if ($Xiapack) {
  $manifestPath = Join-Path $root 'manifest.json'
  if (-not (Test-Path -LiteralPath $manifestPath)) {
    throw 'Plugin manifest.json is missing.'
  }
  if (Test-Path -LiteralPath (Join-Path $root 'signature.ed25519')) {
    throw 'This example creates unsigned packages; remove signatures from this example source.'
  }
  $strictUtf8 = [Text.UTF8Encoding]::new($false, $true)
  $manifest = [IO.File]::ReadAllText($manifestPath, $strictUtf8) | ConvertFrom-Json
  if ($manifest.contributes.textTemplates) {
    # Read the definition referenced by the manifest. Static packs need no Node runtime.
    $schemaPath = Join-Path $PSScriptRoot '../../packages/xiapack-sdk/schemas/xiapack/authoring.schema.json'
    $schema = [IO.File]::ReadAllText($schemaPath, $strictUtf8) | ConvertFrom-Json
    $slot = $schema.'$defs'.textTemplates.items.properties.slot.const
    if ([string]::IsNullOrWhiteSpace($slot)) { throw 'XIAPACK_TEXT_TEMPLATE_SCHEMA_MISSING' }
    $textFiles = [Collections.Generic.Dictionary[string, IO.FileInfo]]::new([StringComparer]::Ordinal)
    foreach ($file in ($entries | Where-Object { -not $_.PSIsContainer })) {
      $textFiles.Add($file.FullName.Substring($prefix.Length).Replace('\', '/'), $file)
    }
    $checked = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
    foreach ($template in $manifest.contributes.textTemplates) {
      $asset = [string]$template.asset
      if ($template.slot -cne $slot -or -not $textFiles.ContainsKey($asset)) { throw 'XIAPACK_TEXT_TEMPLATE_INVALID' }
      if ($checked.Add($asset)) {
        $file = $textFiles[$asset]
        if ($file.Length -gt 1MB -or $strictUtf8.GetString([IO.File]::ReadAllBytes($file.FullName)).IndexOf([char]0) -ge 0) {
          throw 'XIAPACK_TEXT_TEMPLATE_INVALID'
        }
      }
    }
  }
  $hashes = [ordered]@{}
  foreach ($file in ($entries | Where-Object { -not $_.PSIsContainer } | Sort-Object FullName)) {
    $relative = $file.FullName.Substring($prefix.Length).Replace('\', '/')
    if ($relative -eq 'integrity.json') { continue }
    $hashes[$relative] = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
  }
  $integrity = [ordered]@{ schema = 'xia.extension.integrity.v1'; files = $hashes }
  [IO.File]::WriteAllText((Join-Path $root 'integrity.json'),
    ($integrity | ConvertTo-Json -Depth 8), [Text.UTF8Encoding]::new($false))
}
[IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target)) | Out-Null
$stream = [IO.File]::Open($target, [IO.FileMode]::CreateNew)
$zip = [IO.Compression.ZipArchive]::new($stream, [IO.Compression.ZipArchiveMode]::Create, $false)
try {
  foreach ($file in (Get-ChildItem -LiteralPath $root -File -Force -Recurse | Sort-Object FullName)) {
    $relative = $file.FullName.Substring($prefix.Length).Replace('\', '/')
    $entry = $zip.CreateEntry($relative, [IO.Compression.CompressionLevel]::Optimal)
    $input = [IO.File]::OpenRead($file.FullName)
    $outputStream = $entry.Open()
    try { $input.CopyTo($outputStream) }
    finally { $outputStream.Dispose(); $input.Dispose() }
  }
} finally { $zip.Dispose(); $stream.Dispose() }
Get-Item -LiteralPath $target | Select-Object FullName, Length
