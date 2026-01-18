# PowerShell script to update all blue color references to blue
# This script will systematically replace all blue-* classes with blue-* classes

Write-Host "🔄 Starting color scheme update from blue to blue..." -ForegroundColor Cyan

# Define the color mappings
$colorMappings = @{
    'blue-50' = 'blue-50'
    'blue-100' = 'blue-100'
    'blue-200' = 'blue-200'
    'blue-300' = 'blue-300'
    'blue-400' = 'blue-400'
    'blue-500' = 'blue-500'
    'blue-600' = 'blue-600'
    'blue-700' = 'blue-700'
    'blue-800' = 'blue-800'
    'blue-900' = 'blue-900'
    'text-blue-50' = 'text-blue-50'
    'text-blue-100' = 'text-blue-100'
    'text-blue-200' = 'text-blue-200'
    'text-blue-300' = 'text-blue-300'
    'text-blue-400' = 'text-blue-400'
    'text-blue-500' = 'text-blue-500'
    'text-blue-600' = 'text-blue-600'
    'text-blue-700' = 'text-blue-700'
    'text-blue-800' = 'text-blue-800'
    'text-blue-900' = 'text-blue-900'
    'bg-blue-50' = 'bg-blue-50'
    'bg-blue-100' = 'bg-blue-100'
    'bg-blue-200' = 'bg-blue-200'
    'bg-blue-300' = 'bg-blue-300'
    'bg-blue-400' = 'bg-blue-400'
    'bg-blue-500' = 'bg-blue-500'
    'bg-blue-600' = 'bg-blue-600'
    'bg-blue-700' = 'bg-blue-700'
    'bg-blue-800' = 'bg-blue-800'
    'bg-blue-900' = 'bg-blue-900'
    'border-blue-50' = 'border-blue-50'
    'border-blue-100' = 'border-blue-100'
    'border-blue-200' = 'border-blue-200'
    'border-blue-300' = 'border-blue-300'
    'border-blue-400' = 'border-blue-400'
    'border-blue-500' = 'border-blue-500'
    'border-blue-600' = 'border-blue-600'
    'border-blue-700' = 'border-blue-700'
    'border-blue-800' = 'border-blue-800'
    'border-blue-900' = 'border-blue-900'
    'ring-blue-50' = 'ring-blue-50'
    'ring-blue-100' = 'ring-blue-100'
    'ring-blue-200' = 'ring-blue-200'
    'ring-blue-300' = 'ring-blue-300'
    'ring-blue-400' = 'ring-blue-400'
    'ring-blue-500' = 'ring-blue-500'
    'ring-blue-600' = 'ring-blue-600'
    'ring-blue-700' = 'ring-blue-700'
    'ring-blue-800' = 'ring-blue-800'
    'ring-blue-900' = 'ring-blue-900'
    'shadow-blue-50' = 'shadow-blue-50'
    'shadow-blue-100' = 'shadow-blue-100'
    'shadow-blue-200' = 'shadow-blue-200'
    'shadow-blue-300' = 'shadow-blue-300'
    'shadow-blue-400' = 'shadow-blue-400'
    'shadow-blue-500' = 'shadow-blue-500'
    'shadow-blue-600' = 'shadow-blue-600'
    'shadow-blue-700' = 'shadow-blue-700'
    'shadow-blue-800' = 'shadow-blue-800'
    'shadow-blue-900' = 'shadow-blue-900'
    'hover:bg-blue-50' = 'hover:bg-blue-50'
    'hover:bg-blue-100' = 'hover:bg-blue-100'
    'hover:bg-blue-200' = 'hover:bg-blue-200'
    'hover:bg-blue-300' = 'hover:bg-blue-300'
    'hover:bg-blue-400' = 'hover:bg-blue-400'
    'hover:bg-blue-500' = 'hover:bg-blue-500'
    'hover:bg-blue-600' = 'hover:bg-blue-600'
    'hover:bg-blue-700' = 'hover:bg-blue-700'
    'hover:bg-blue-800' = 'hover:bg-blue-800'
    'hover:bg-blue-900' = 'hover:bg-blue-900'
    'hover:text-blue-50' = 'hover:text-blue-50'
    'hover:text-blue-100' = 'hover:text-blue-100'
    'hover:text-blue-200' = 'hover:text-blue-200'
    'hover:text-blue-300' = 'hover:text-blue-300'
    'hover:text-blue-400' = 'hover:text-blue-400'
    'hover:text-blue-500' = 'hover:text-blue-500'
    'hover:text-blue-600' = 'hover:text-blue-600'
    'hover:text-blue-700' = 'hover:text-blue-700'
    'hover:text-blue-800' = 'hover:text-blue-800'
    'hover:text-blue-900' = 'hover:text-blue-900'
    'hover:border-blue-50' = 'hover:border-blue-50'
    'hover:border-blue-100' = 'hover:border-blue-100'
    'hover:border-blue-200' = 'hover:border-blue-200'
    'hover:border-blue-300' = 'hover:border-blue-300'
    'hover:border-blue-400' = 'hover:border-blue-400'
    'hover:border-blue-500' = 'hover:border-blue-500'
    'hover:border-blue-600' = 'hover:border-blue-600'
    'hover:border-blue-700' = 'hover:border-blue-700'
    'hover:border-blue-800' = 'hover:border-blue-800'
    'hover:border-blue-900' = 'hover:border-blue-900'
    'focus:ring-blue-50' = 'focus:ring-blue-50'
    'focus:ring-blue-100' = 'focus:ring-blue-100'
    'focus:ring-blue-200' = 'focus:ring-blue-200'
    'focus:ring-blue-300' = 'focus:ring-blue-300'
    'focus:ring-blue-400' = 'focus:ring-blue-400'
    'focus:ring-blue-500' = 'focus:ring-blue-500'
    'focus:ring-blue-600' = 'focus:ring-blue-600'
    'focus:ring-blue-700' = 'focus:ring-blue-700'
    'focus:ring-blue-800' = 'focus:ring-blue-800'
    'focus:ring-blue-900' = 'focus:ring-blue-900'
    'focus:border-blue-50' = 'focus:border-blue-50'
    'focus:border-blue-100' = 'focus:border-blue-100'
    'focus:border-blue-200' = 'focus:border-blue-200'
    'focus:border-blue-300' = 'focus:border-blue-300'
    'focus:border-blue-400' = 'focus:border-blue-400'
    'focus:border-blue-500' = 'focus:border-blue-500'
    'focus:border-blue-600' = 'focus:border-blue-600'
    'focus:border-blue-700' = 'focus:border-blue-700'
    'focus:border-blue-800' = 'focus:border-blue-800'
    'focus:border-blue-900' = 'focus:border-blue-900'
    'focus-within:ring-blue-50' = 'focus-within:ring-blue-50'
    'focus-within:ring-blue-100' = 'focus-within:ring-blue-100'
    'focus-within:ring-blue-200' = 'focus-within:ring-blue-200'
    'focus-within:ring-blue-300' = 'focus-within:ring-blue-300'
    'focus-within:ring-blue-400' = 'focus-within:ring-blue-400'
    'focus-within:ring-blue-500' = 'focus-within:ring-blue-500'
    'focus-within:ring-blue-600' = 'focus-within:ring-blue-600'
    'focus-within:ring-blue-700' = 'focus-within:ring-blue-700'
    'focus-within:ring-blue-800' = 'focus-within:ring-blue-800'
    'focus-within:ring-blue-900' = 'focus-within:ring-blue-900'
    'shadow-blue-300/20' = 'shadow-blue-300/20'
    'shadow-blue-300/50' = 'shadow-blue-300/50'
    'shadow-blue-500/20' = 'shadow-blue-500/20'
    'shadow-blue-500/50' = 'shadow-blue-500/50'
}

# Get all TypeScript and TSX files
$files = Get-ChildItem -Path "src" -Recurse -Include "*.tsx", "*.ts", "*.jsx", "*.js" | Where-Object { $_.FullName -notlike "*node_modules*" }

$totalFiles = $files.Count
$processedFiles = 0
$totalReplacements = 0

Write-Host "📁 Found $totalFiles files to process..." -ForegroundColor Yellow

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $originalContent = $content
    $fileReplacements = 0
    
    # Apply all color mappings
    foreach ($mapping in $colorMappings.GetEnumerator()) {
        $oldColor = $mapping.Key
        $newColor = $mapping.Value
        
        if ($content -match $oldColor) {
            $content = $content -replace $oldColor, $newColor
            $fileReplacements++
        }
    }
    
    # If changes were made, write the file back
    if ($content -ne $originalContent) {
        Set-Content -Path $file.FullName -Value $content -NoNewline
        $processedFiles++
        $totalReplacements += $fileReplacements
        Write-Host "✅ Updated $($file.Name) ($fileReplacements replacements)" -ForegroundColor Green
    }
}

Write-Host "`n🎉 Color update completed!" -ForegroundColor Cyan
Write-Host "📊 Summary:" -ForegroundColor Yellow
Write-Host "   • Files processed: $processedFiles/$totalFiles" -ForegroundColor White
Write-Host "   • Total replacements: $totalReplacements" -ForegroundColor White
Write-Host "   • All blue colors changed to blue" -ForegroundColor White

Write-Host "`n💡 Next steps:" -ForegroundColor Cyan
Write-Host "   1. Restart your development server" -ForegroundColor White
Write-Host "   2. Hard refresh your browser (Ctrl+F5)" -ForegroundColor White
Write-Host "   3. Check that all colors are now blue" -ForegroundColor White 