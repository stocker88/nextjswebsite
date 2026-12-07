#!/usr/bin/env node

const crypto = require('node:crypto');

const siteUrl = process.env.GSC_SITE_URL || 'sc-domain:stockstobuynow.ai';
const sitemapUrl = process.env.GSC_SITEMAP_URL || 'https://www.stockstobuynow.ai/news-sitemap.xml';
const credentialsJson = process.env.GSC_SERVICE_ACCOUNT_JSON || process.env.GSC_OAUTH_JSON;

function base64Url(value) {
  return Buffer.from(value).toString('base64url');
}

async function main() {
  if (!credentialsJson) {
    console.log('Search Console submission skipped: no Google credential is configured.');
    return;
  }

  const sitemapResponse = await fetch(sitemapUrl, { redirect: 'follow' });
  if (!sitemapResponse.ok) {
    throw new Error(`The live sitemap is unavailable (${sitemapResponse.status}): ${sitemapUrl}`);
  }

  const sitemap = await sitemapResponse.text();
  const requiredNamespace = sitemapUrl.endsWith('/news-sitemap.xml') ? 'xmlns:news=' : sitemapUrl.endsWith('/video-sitemap.xml') ? 'xmlns:video=' : 'http://www.sitemaps.org/schemas/sitemap/0.9';
  if (!(sitemap.includes('<urlset') || (process.env.GSC_ALLOW_SITEMAP_INDEX === '1' && sitemap.includes('<sitemapindex'))) || !sitemap.includes(requiredNamespace)) {
    throw new Error(`The live file is not the expected XML sitemap: ${sitemapUrl}`);
  }

  let credentials;
  try {
    credentials = JSON.parse(credentialsJson);
  } catch {
    throw new Error('GSC_SERVICE_ACCOUNT_JSON is not valid JSON.');
  }

  const tokenUri = credentials.token_uri || 'https://oauth2.googleapis.com/token';
  let tokenRequest;

  if (credentials.client_email && credentials.private_key) {
    const now = Math.floor(Date.now() / 1000);
    const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const claim = base64Url(JSON.stringify({
      iss: credentials.client_email,
      scope: 'https://www.googleapis.com/auth/webmasters',
      aud: tokenUri,
      iat: now,
      exp: now + 3600,
    }));
    const unsignedJwt = `${header}.${claim}`;
    const signature = crypto.sign('RSA-SHA256', Buffer.from(unsignedJwt), credentials.private_key).toString('base64url');
    tokenRequest = {
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsignedJwt}.${signature}`,
    };
  } else if (credentials.client_id && credentials.client_secret && credentials.refresh_token) {
    tokenRequest = {
      grant_type: 'refresh_token',
      client_id: credentials.client_id,
      client_secret: credentials.client_secret,
      refresh_token: credentials.refresh_token,
    };
  } else {
    throw new Error('The Google credential must be a service-account key or authorized-user OAuth JSON.');
  }

  const tokenResponse = await fetch(tokenUri, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(tokenRequest),
  });
  const tokenPayload = await tokenResponse.json();
  if (!tokenResponse.ok || !tokenPayload.access_token) {
    throw new Error(`Google OAuth failed (${tokenResponse.status}): ${tokenPayload.error_description || tokenPayload.error || 'unknown error'}`);
  }

  const fs=require('fs');
  const rows=JSON.parse(fs.readFileSync('data/option-result-previews.json')),day=rows.map(r=>r.sessionDay).sort().at(-1),checks=[];
  for(const r of rows.filter(r=>r.sessionDay===day)){
    const url='https://www.stockstobuynow.ai/results/'+r.id.toLowerCase().replaceAll('_','-')+'/';
    const response=await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect',{method:'POST',headers:{authorization:'Bearer '+tokenPayload.access_token,'content-type':'application/json'},body:JSON.stringify({inspectionUrl:url,siteUrl,languageCode:'en-US'})});
    const body=await response.json();
    checks.push({id:r.id,url,httpStatus:response.status,...(response.ok?{indexStatus:body.inspectionResult?.indexStatusResult,inspectionLink:body.inspectionResult?.inspectionResultLink}:{error:body.error?.message})});
  }
  fs.writeFileSync('option-results-google-index-status.json',JSON.stringify({checkedAt:new Date().toISOString(),checks},null,2));
  console.log(JSON.stringify(checks.map(c=>({url:c.url,status:c.indexStatus?.coverageState,verdict:c.indexStatus?.verdict,error:c.error}))));
}
main().catch(error=>{console.error(error.message);process.exitCode=1});
