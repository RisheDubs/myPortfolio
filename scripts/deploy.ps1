<#
Deploys the portfolio: creates or updates the stack (private S3 bucket + CloudFront),
uploads site/ with the right content types, removes files that no longer exist,
and refreshes the CloudFront cache.

Usage:  powershell -ExecutionPolicy Bypass -File scripts\deploy.ps1
        powershell -ExecutionPolicy Bypass -File scripts\deploy.ps1 -Profile myprofile
#>
param(
  [string]$StackName = "rishekesh-portfolio",
  [string]$Region = "us-east-1",
  [string]$Profile = ""
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$site = Join-Path $root "site"
$common = @("--region", $Region)
if ($Profile) { $common += @("--profile", $Profile) }

function Invoke-Aws {
  $out = & aws @args @common
  if ($LASTEXITCODE -ne 0) { throw "aws $($args -join ' ') failed (exit $LASTEXITCODE)" }
  return $out
}

Write-Host "Checking AWS sign-in..."
$who = Invoke-Aws sts get-caller-identity --query Account --output text
Write-Host "Signed in to account $who"

Write-Host "Deploying stack $StackName (the first run takes about 5 minutes)..."
Invoke-Aws cloudformation deploy --template-file (Join-Path $root "infra\template.yaml") --stack-name $StackName --no-fail-on-empty-changeset | Out-Host

$q = "Stacks[0].Outputs[?OutputKey=='{0}'].OutputValue"
$bucket = Invoke-Aws cloudformation describe-stacks --stack-name $StackName --query ($q -f "SiteBucketName") --output text
$distId = Invoke-Aws cloudformation describe-stacks --stack-name $StackName --query ($q -f "DistributionId") --output text
$url = Invoke-Aws cloudformation describe-stacks --stack-name $StackName --query ($q -f "SiteUrl") --output text

# Content types are set by hand because Windows can report .js as text/plain.
$types = @{
  ".html" = "text/html; charset=utf-8"; ".css" = "text/css; charset=utf-8"; ".js" = "application/javascript; charset=utf-8"
  ".json" = "application/json"; ".svg" = "image/svg+xml"; ".png" = "image/png"; ".jpg" = "image/jpeg"; ".webp" = "image/webp"
  ".woff2" = "font/woff2"; ".txt" = "text/plain; charset=utf-8"; ".ico" = "image/x-icon"; ".xml" = "application/xml"; ".pdf" = "application/pdf"
}
$tmp = Join-Path ([System.IO.Path]::GetTempPath()) "portfolio-index.html"
$keys = @()
foreach ($f in Get-ChildItem -Path $site -Recurse -File) {
  $key = $f.FullName.Substring($site.Length + 1).Replace("\", "/")
  $keys += $key
  $ext = $f.Extension.ToLower()
  $type = $types[$ext]; if (-not $type) { $type = "application/octet-stream" }
  $cache = "public, max-age=604800"
  if ($ext -eq ".html") { $cache = "no-cache" } elseif ($ext -eq ".css" -or $ext -eq ".js") { $cache = "public, max-age=600" }
  $src = $f.FullName
  if ($ext -eq ".html" -and $key -notmatch "/" -and $key -ne "404.html") {
    $pageUrl = "$url/"; if ($key -ne "index.html") { $pageUrl = "$url/$key" }
    # Link previews need absolute addresses, which are only known after the stack exists.
    $html = [System.IO.File]::ReadAllText($src)
    $html = $html.Replace('content="assets/img/og.jpg"', "content=`"$url/assets/img/og.jpg`"")
    $html = $html.Replace('<meta property="og:type" content="website">', "<meta property=`"og:type`" content=`"website`">`n<meta property=`"og:url`" content=`"$pageUrl`">`n<link rel=`"canonical`" href=`"$pageUrl`">")
    [System.IO.File]::WriteAllText($tmp, $html, (New-Object System.Text.UTF8Encoding($false)))
    $src = $tmp
  }
  Invoke-Aws s3 cp $src "s3://$bucket/$key" --content-type $type --cache-control $cache --only-show-errors | Out-Null
  Write-Host "Uploaded $key"
}

# Remove anything in the bucket that is no longer in site/
$remote = Invoke-Aws s3api list-objects-v2 --bucket $bucket --query "Contents[].Key" --output json | ConvertFrom-Json
foreach ($k in $remote) {
  if ($keys -notcontains $k) { Invoke-Aws s3 rm "s3://$bucket/$k" --only-show-errors | Out-Null; Write-Host "Removed $k" }
}

Invoke-Aws cloudfront create-invalidation --distribution-id $distId --paths "/*" --query "Invalidation.Id" --output text | Out-Null
Write-Host ""
Write-Host "CloudFront cache refresh started (takes about a minute)."
Write-Host "Live site: $url"
