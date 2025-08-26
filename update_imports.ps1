# Update import paths in TypeScript/JavaScript files

# Get all TypeScript files recursively
$tsFiles = Get-ChildItem -Path "src" -Recurse -Include "*.ts", "*.tsx", "*.js", "*.jsx"

# Replacement patterns
$replacements = @(
    # Components imports
    @{
        Old = 'from\s+["'']~/components/'
        New = 'from "@/components/'
    },
    @{
        Old = 'from\s+["'']\.\.\/\.\.\/components\/'
        New = 'from "@/components/'
    },
    @{
        Old = 'from\s+["'']\.\.\/components\/'
        New = 'from "@/components/'
    },
    @{
        Old = 'from\s+["'']components\/'
        New = 'from "@/components/'
    },
    
    # Lib imports
    @{
        Old = 'from\s+["'']~/lib/'
        New = 'from "@/lib/'
    },
    @{
        Old = 'from\s+["'']\.\.\/\.\.\/lib\/'
        New = 'from "@/lib/'
    },
    @{
        Old = 'from\s+["'']\.\.\/lib\/'
        New = 'from "@/lib/'
    },
    @{
        Old = 'from\s+["'']lib\/'
        New = 'from "@/lib/'
    },
    
    # App imports
    @{
        Old = 'from\s+["'']~/app/'
        New = 'from "@/app/'
    },
    @{
        Old = 'from\s+["'']\.\.\/\.\.\/app\/'
        New = 'from "@/app/'
    },
    @{
        Old = 'from\s+["'']\.\.\/app\/'
        New = 'from "@/app/'
    },
    @{
        Old = 'from\s+["'']app\/'
        New = 'from "@/app/'
    }
)

# Function to update imports in a file
function Update-Imports {
    param (
        [string]$filePath
    )
    
    $content = Get-Content -Path $filePath -Raw
    $originalContent = $content
    $modified = $false
    
    foreach ($replacement in $replacements) {
        $newContent = [regex]::Replace($content, $replacement.Old, $replacement.New, [System.Text.RegularExpressions.RegexOptions]::Multiline)
        
        if ($newContent -ne $content) {
            $content = $newContent
            $modified = $true
        }
    }
    
    if ($modified) {
        Write-Host "Updating imports in $filePath"
        Set-Content -Path $filePath -Value $content
    }
}

# Process each file
foreach ($file in $tsFiles) {
    Update-Imports -filePath $file.FullName
}

Write-Host "Import paths updated in TypeScript/JavaScript files." 