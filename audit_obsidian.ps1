# Script de Auditoria do Obsidian (PowerShell) - Versão Corrigida
$targetDir = Get-Location
Write-Host "🔍 Analisando notas em: $targetDir" -ForegroundColor Cyan

# Ignorar pastas de sistema
$excludeFolders = @('.git', 'node_modules', '.obsidian')

$files = Get-ChildItem -Path $targetDir -Recurse -Filter "*.md" | Where-Object {
    $path = $_.FullName
    $exclude = $false
    foreach ($folder in $excludeFolders) {
        if ($path -match [regex]::Escape($folder)) { $exclude = $true; break }
    }
    -not $exclude
}

$linksMap = @{}
$fileContents = @{}

# 1. Ler conteúdo e mapear links
foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw -ErrorAction SilentlyContinue
    if (-not $content) { continue }
    
    $fileContents[$file.Name] = $content
    
    # Encontrar links [[...]]
    try {
        $matches = [regex]::Matches($content, '\[\[(.*?)\]\]')
        foreach ($match in $matches) {
            $linkedNote = $match.Groups[1].Value
            # Limpar nome se tiver |
            if ($linkedNote -match '\|') { $linkedNote = ($linkedNote -split '\|')[0] }
            
            if (-not $linksMap.ContainsKey($linkedNote)) { $linksMap[$linkedNote] = @() }
            $linksMap[$linkedNote] += $file.Name
        }
    } catch { continue }
}

# 2. Identificar Órfãos
$orphans = @()
foreach ($file in $files) {
    if (-not $fileContents.ContainsKey($file.Name)) { continue }
    
    $content = $fileContents[$file.Name]
    $hasOutgoing = $content -match '\[\[.*?\]\]'
    $hasIncoming = $linksMap.ContainsKey($file.Name) -and $linksMap[$file.Name].Count -gt 0

    if (-not $hasOutgoing -and -not $hasIncoming) {
        $orphans += $file.Name
    }
}

# 3. Gerar Relatório
$reportPath = Join-Path $targetDir "obsidian_audit_report.txt"
Set-Content -Path $reportPath -Value "=== RELATÓRIO DE AUDITORIA OBSIDIAN ==="
Add-Content -Path $reportPath -Value "Total de Notas Válidas: $($fileContents.Count)"
Add-Content -Path $reportPath -Value "Notas Órfãs (Sem conexões): $($orphans.Count)"
Add-Content -Path $reportPath -Value "----------------------------------------"
Add-Content -Path $reportPath -Value "LISTA DE NOTAS ÓRFÃS:"
Add-Content -Path $reportPath -Value $orphans

Write-Host "✅ Auditoria concluída!" -ForegroundColor Green
Write-Host "📊 Total de notas válidas analisadas: $($fileContents.Count)" -ForegroundColor Yellow
Write-Host "⚠️ Notas Órfãs encontradas: $($orphans.Count)" -ForegroundColor Red
Write-Host "💾 Relatório salvo em: $reportPath" -ForegroundColor Cyan
