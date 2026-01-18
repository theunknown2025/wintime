# Simple script to update remaining blue references to blue

Write-Host "🔄 Updating remaining blue references to blue..." -ForegroundColor Cyan

# Get all files with blue references
$files = Get-ChildItem -Path "src" -Recurse -Include "*.tsx", "*.ts", "*.jsx", "*.js" | Where-Object { 
    $content = Get-Content $_.FullName -Raw
    $content -match "blue-"
}

Write-Host "📁 Found $($files.Count) files with blue references..." -ForegroundColor Yellow

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $originalContent = $content
    
    # Replace all blue variants with blue
    $content = $content -replace "blue-50", "blue-50"
    $content = $content -replace "blue-100", "blue-100"
    $content = $content -replace "blue-200", "blue-200"
    $content = $content -replace "blue-300", "blue-300"
    $content = $content -replace "blue-400", "blue-400"
    $content = $content -replace "blue-500", "blue-500"
    $content = $content -replace "blue-600", "blue-600"
    $content = $content -replace "blue-700", "blue-700"
    $content = $content -replace "blue-800", "blue-800"
    $content = $content -replace "blue-900", "blue-900"
    
    # If changes were made, write the file back
    if ($content -ne $originalContent) {
        Set-Content -Path $file.FullName -Value $content -NoNewline
        Write-Host "✅ Updated $($file.Name)" -ForegroundColor Green
    }
}

Write-Host "`n🎉 Color update completed!" -ForegroundColor Cyan 