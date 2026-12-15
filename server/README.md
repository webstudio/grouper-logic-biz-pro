# Grouper Logic Biz Pro – with MongoDB database

This is the Biz Pro app plus a small Node.js server that saves all data in **MongoDB**.
Everyone signs in, and everything is shared and synced across all computers and phones.

## What is in this folder

| File | What it does |
|---|---|
| `server.js` | Starts the server and connects to MongoDB |
| `app.js` | API: sign-in, users, data sync, photos |
| `public/index.html` | The Biz Pro app (same app you use now, with sign-in and sync added) |
| `public/sw.js` | Lets the app open even when the internet drops |
| `public/team/` | **Biz Pro Team** – the mobile app for technicians and field staff |
| `.env.example` | Settings template – copy to `.env` |
| `ecosystem.config.js` | pm2 settings (keeps the app running) |
| `Dockerfile` | Optional, for Docker hosting |

## How the data is stored in MongoDB

Database `bizpro` (name can be changed in `.env`):

- **users** – login accounts. Passwords are stored as bcrypt hashes, never as plain text.
- **records** – one document per quotation, invoice, client, job, team member, report, certificate, vendor bill,
  journal entry and so on. Each document has handy fields for searching: `path` (e.g. `quotes`, `invoices`, `psr.reports`),
  `companyId`, `no`, `name`, `status`, `date`, plus `updatedAt` and `updatedByName` (who saved it last).
  The full record is in the `json` field. Deleted records are kept as `deleted: true` so other devices learn about the deletion.
- **media** – inspection photos, scanned service report copies and other images.
- **tickets** – technical support tickets with all messages.
- **meta** – counters used for syncing and ticket numbers.

## How syncing works

- Every change is saved on the device first, then sent to MongoDB about one second later.
  The small badge in the bottom-right corner shows **Saved to database**, **Saving…** or **Offline – will sync**.
- Every 15 seconds each device fetches changes made by others. Lists refresh by themselves; if you are in the
  middle of editing, the app waits until you finish.
- If the internet drops, keep working. Changes are sent automatically when the connection comes back
  (also after closing and reopening the app).
- If two people edit **the same record** at the same moment, the last save wins. Records added at the same time
  by different people are all kept.

## Who sees what (roles)

| Role | Office web app (`/`) | Mobile / customer app (`/team`) |
|---|---|---|
| **Admin** | Everything, incl. Manage users | All jobs (switch *My jobs / All jobs*), reports, support |
| **Team / Staff** | Everything except Manage users | Only jobs assigned to their linked team member, reports, support |
| **Customer** | No access (sent to the customer app) | Only **their own** services, service reports, invoices and support tickets |

Customers are checked on the server: they can never download other clients' data, internal job notes, or other files.
Create logins in **Manage users** – for a customer pick the **client** the login belongs to; for team members pick their **team member**.

## Technical Support (tickets)

Available for admins, team and customers – on the web and on the phone.
- Anyone can open a **ticket** (subject, category, priority, related job) and attach **photos, PDFs or other files** (up to 10 MB each). Phones can take a photo with the camera directly.
- Conversation thread with messages and attachments; new replies show a red badge on **🎧 Support**.
- Office (sidebar **Support → Technical Support**): filter Active / Unread / by status, search, change **status** and **priority**,
  **assign** to a staff member, reply, **🔒 internal notes** (never shown to the customer), *Reply & resolve*.
- Statuses: Open → In Progress → Waiting on customer → Resolved → Closed. A customer reply re-opens a resolved ticket automatically.
- Tickets are stored in the MongoDB collection **tickets**; attachments in **media**.

## Biz Pro Team – mobile app for your team

Open **`https://your-domain/team`** on any Android phone or iPhone. It uses the same logins and the same MongoDB data.

**Install it like an app:** Android (Chrome) – tap **Install** in the app or ⋮ → *Install app*. iPhone (Safari) – Share → *Add to Home Screen*.
Installing needs **https** (your domain with SSL, or `localhost`). On plain office Wi-Fi (`http://192.168…`) it still works in the browser.

**What the team can do**
- **My jobs** – jobs assigned to them, split into *Now*, *Upcoming* and *Done*, with search.
- **Job page** – client, phone (Call / WhatsApp), site address (Google Maps directions), work description.
- **Start job / Check in & Check out** – saves the time and GPS location; status changes to *In Progress*.
- **Checklist** – tick tasks; progress updates in the office.
- **Photos** – take site photos with the camera; they appear on the job in the office app.
- **Notes for the office**.
- **Service report** – the same Pest Control Service Report as the office (visit type, building, pests, treatments, chemicals, recommendations, customer + technician signatures). The office can print or send the PDF straight away.
- **Complete job** – completion note and customer signature; status changes to *Completed*.
- Works with weak or no signal: changes and photos are kept on the phone and sent automatically later.

**Link each user to a team member:** office app → badge (bottom-right) → **Manage users** → choose the *Team member* for each login.
Then that person sees only the jobs assigned to them. The office sees everything the team did in a
**📱 From the team app** box on the job page (visits with map links, photos, customer sign-off, service reports).

## 1. Create the MongoDB database (MongoDB Atlas – free tier)

1. Go to <https://www.mongodb.com/cloud/atlas/register> and create an account.
2. Create a **free M0 cluster** (choose a region near you, e.g. Mumbai or Bahrain).
3. **Database Access** → Add database user → username + strong password (read and write).
4. **Network Access** → Add IP address → your server's IP address
   (use `0.0.0.0/0` only for testing).
5. **Connect → Drivers** → copy the connection string. It looks like
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`

You can also use your own MongoDB server (version 5 or newer) – just put its connection string in `.env`.

## 2. Run it on your server (Hostinger VPS / any Ubuntu VPS)

```bash
# Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm i -g pm2

# upload this folder to the server (e.g. /var/www/bizpro), then:
cd /var/www/bizpro
npm install --omit=dev
cp .env.example .env
nano .env        # paste MONGODB_URI, set JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
pm2 start ecosystem.config.js
pm2 save && pm2 startup
```

Make a JWT secret with:
`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

The app now runs on port 3000. Put it on your domain with Nginx + free SSL:

```nginx
server {
    server_name app.grouperlogic.com;
    client_max_body_size 60M;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo apt install -y nginx certbot python3-certbot-nginx
sudo nano /etc/nginx/sites-available/bizpro      # paste the block above
sudo ln -s /etc/nginx/sites-available/bizpro /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d app.grouperlogic.com
```

Point the domain's DNS **A record** to the VPS IP first. Always use **https** – logins must not go over plain http.

Other hosts that run Node.js (Render, Railway, DigitalOcean App Platform) work too:
set the same environment variables there and use `npm start`.

## 3. First sign-in

- If you filled `ADMIN_EMAIL` and `ADMIN_PASSWORD`, sign in with them.
- If you left them empty, the first visit shows **Create admin account**.

Click the badge in the bottom-right corner for **Manage users** (admins only), **Change password**, **Sync now** and **Log out**.
Staff users can use the whole app; only admins can manage users.
Logging out clears the copy on that device – the data stays safe in MongoDB.

## 4. Move your current data into MongoDB

Your current data lives in the browser where you used the claude.ai version.

1. In the claude.ai version: **Settings → Data → Backup** – a `QuotePro_Backup_….json` file downloads (photos included).
2. Open your new server address and sign in as admin.
3. **Settings → Data → Choose backup file** and pick that file.
4. Wait until the badge shows **Saved to database**. Everything – including photos – is now in MongoDB.

## Backups of the database

- Atlas: enable **Backup** on the cluster (paid tiers), or export with
  `mongodump --uri="YOUR_MONGODB_URI" --out=backup-$(date +%F)`
- The app's own **Backup** button still works and downloads everything as one file.

## Security notes

- Keep `.env` private; never commit it to Git.
- Use a long random `JWT_SECRET`. Changing it signs everybody out.
- Sign-in is limited to 8 wrong attempts per 15 minutes per IP address.
- Restrict Atlas **Network Access** to your server's IP address.
