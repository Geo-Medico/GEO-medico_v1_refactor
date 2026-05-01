$file = "C:\Myproject\geo_medmain\frontend\src\pages\CarePlanAdmin.jsx"
$content = [System.IO.File]::ReadAllText($file, [System.Text.Encoding]::UTF8)

# Find OLD providers section: starts at first occurrence of {activeNav === 'providers'
# ...and ends just before the second occurrence (the new one we already added)
$marker = "{activeNav === 'providers'"
$first = $content.IndexOf($marker)
$second = $content.IndexOf($marker, $first + 1)

if ($second -eq -1) {
    Write-Host "Only one providers section found — nothing to remove."
    exit 0
}

Write-Host "Old section starts at: $first"
Write-Host "New section starts at: $second"

# The old section ends just before the comment/whitespace preceding the new section
# We want to remove from $first back to the preceding comment/whitespace
# Find the comment marker before the old section
$commentMarker = "{/* " + [char]0x2554
$commentBefore = $content.LastIndexOf($commentMarker, $first)
$altComment = $content.LastIndexOf("PROVIDERS", $first)

# Actually find the start of the line containing {activeNav === 'providers' (first occurrence)
# We want to remove from the comment line before old section to just before the comment before new section
$commentBeforeNew = $content.LastIndexOf("{/*", $second)
Write-Host "Comment before new section at: $commentBeforeNew"

# Keep: everything up to $commentBeforeNew, then new section onward
$before = $content.Substring(0, $commentBeforeNew).TrimEnd()
$after  = $content.Substring($commentBeforeNew)

$updated = $before + "`n`n        " + $after.TrimStart()

[System.IO.File]::WriteAllText($file, $updated, [System.Text.Encoding]::UTF8)
Write-Host "Fixed! File length: $($updated.Length)"

# Verify
$verify = [System.IO.File]::ReadAllText($file, [System.Text.Encoding]::UTF8)
$count = 0
$idx = 0
while (($idx = $verify.IndexOf($marker, $idx)) -ne -1) { $count++; $idx++ }
Write-Host "providers sections remaining: $count"
Write-Host "has providers.slice: $($verify.Contains('providers.slice(0, 100)'))"
Write-Host "has adminProvList: $($verify.Contains('adminProvList.length'))"
