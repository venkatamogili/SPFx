# People Search - SPFx Web Part

A SharePoint Framework (SPFx) web part that lets employees search for colleagues by name, email, or department using Microsoft Graph API. Displays profile photos, job title, department, office location, and contact links (email, Teams chat, phone). Supports a dual-mode layout: a compact search widget on the home page that opens a full results page in a new tab.



## Features
- Search by first name, last name, or email
- Displays photo, job title, department, office location
- Email, chat, and phone contact links
- Responsive design (desktop, tablet, mobile)
- Dual-mode: search widget (home page) + full results page
- Prevents SharePoint global search interference (`?psq=` parameter)

## Prerequisites
- Node.js 18.x or 20.x
- SharePoint Framework 1.23.2

## Setup
```bash
npm install
npm run build
```

## Deploy
Upload `sharepoint/solution/people-search.sppkg` to the SharePoint App Catalog.
Step 1 — Build the package

Output: people-search.sppkg
Step 2 — Upload to App Catalog

Go to your SharePoint App Catalog:
https://<tenant>.sharepoint.com/sites/appcatalog/AppCatalog
Click Upload → select people-search.sppkg
Check ✓ "Make this solution available to all sites"
Click Deploy
Step 3 — Approve Graph API Permissions

Go to SharePoint Admin Center → Advanced → API access
Approve the pending requests:
User.Read.All
People.Read
Presence.Read.All
Step 4 — Add Web Part to Pages

Results page (e.g. /sites/YourSite/SitePages/searchresults.aspx):

Edit page → Add web part → search "People Search"
Leave Results Page URL property empty
Home page search widget:

Add the "People Search" web part
In web part properties, set Results Page URL to the results page URL above

## Microsoft Graph Permissions Required
- `User.Read.All`
- `People.Read`
- `Presence.Read.All`
