# Set TINYFISH_API_KEY in your local environment BEFORE running this script.
if (-not $env:TINYFISH_API_KEY) { throw "Set TINYFISH_API_KEY in this PowerShell session." }
$env:AI_PROVIDER = "tinyfish"
Push-Location $PSScriptRoot
try { mvn spring-boot:run } finally { Pop-Location }
