# NMI People Search - SPFx Web Part

SharePoint Framework web part for searching people by name, email, or department using Microsoft Graph API.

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
Upload `sharepoint/solution/nmi-people-search.sppkg` to the SharePoint App Catalog.

## Microsoft Graph Permissions Required
- `User.Read.All`
- `People.Read`
- `Presence.Read.All`
