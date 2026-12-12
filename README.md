# Arc Line Energy — Admin + Shop

Static HTML/CSS/JS site me admin panel aur chhota e-commerce flow add kiya gaya hai.

## Kaise chalayein

```bash
python -m http.server 3000
# browser me kholein: http://localhost:3000/index.html
```

> `file://` se kholne par kuch browsers localStorage block kar dete hain, isliye upar jaisa chhota server use karein.

## Admin panel

- URL: `admin.html`
- Public pages (store/services) par **Admin link nahi hai** — admin panel kholne ke liye browser me seedha `admin.html` ka URL type karein.
- Default password: `admin123` (Settings tab se change karein)
- Yahan se product **add / edit / delete** kar sakte hain. Image upload ya image URL dono support hain (upload ki image automatically resize ho kar save hoti hai).
- **Customers** tab me signup kiye hue users ka naam, **phone number**, email aur join date dikhti hai; WhatsApp button se seedha message bhej sakte hain.
- Cart notifications me bhi customer ka phone number show hota hai.
- Har product turant `index.html` ke **Shop** section me dikh jata hai (do tabs khule hon to bhi live sync hota hai).
- Category filter ab text buttons ki jagah **photo tiles** hain (`assets/img/cat-*.jpg`).

## Brands / Partner logos

- Admin panel → **Brands** tab me ja kar brand ka naam, logo (upload ya URL) aur optional website add karein.
- Logo upload PNG/JPG/SVG chalega; transparent PNG support hai aur logo automatically resize ho kar browser me save hota hai.
- Brand add karne par `index.html` par **Brands We Work With** section automatically show ho jata hai. Agar website address diya ho to logo par click karne se wo site khulti hai.
- Jitne brands add honge, wo grid me show honge; koi brand na ho to section chhup jata hai.

## About / Projects (PDF upload)

- Admin panel → **About** tab se project ka naam, short description aur **PDF file** upload karein (max 25MB).
- PDF browser ke IndexedDB me save hoti hai, is liye badi files bhi localStorage limit se bahar rah sakti hain.
- `index.html` par **About** section ke andar project cards show hote hain. Har card ka **View PDF** button PDF ko naye tab me kholta hai.
- Jitne projects add honge wo grid me show honge; koi project na ho to About section aur nav link chhup jate hain.

## Services / Booking

- `services.html` par installation, repair, battery, wiring aur maintenance ki services listed hain (har service ke saath photo).
- **Book This Service** par booking form khulta hai. Booking se pehle **login zaroori** hai; account na ho to wahi se **Sign Up** kar sakte hain.
- Form me name, phone, address, preferred date/time aur notes bharein. Booking admin panel ke *Notifications* tab me service booking ke tor par aa jati hai.
- Booking confirm hone par WhatsApp link bhi milta hai (agar number set ho).

## User flow

1. Header ke **Login / Sign Up** link se account banayein ya login karein. Sign up form me **phone number zaroori** hai taka admin baad me WhatsApp/message kar sake. Kisi product par click karne par bhi product detail ke saath **Login / Sign Up** box aata hai.
2. Login/signup ke baad **Add to Cart** button active hoga.
3. Service book karne ke liye bhi pehle login/signup karna hoga (services page ke booking form me).
4. Add-to-cart ya service booking ka turant notification:
   - **Admin panel** ke *Notifications* tab me (unread badge ke saath), aur
   - **WhatsApp** par (niche diye gaye tareeqon se).

Cart drawer nav me 🛒 button se khulta hai. Wahan quantity badal/remove aur "Place Order" bhi hai.

## WhatsApp setup (admin.html → Settings)

- **Admin WhatsApp Number**: country code ke saath, sirf digits, jaise `923001234567`.
- **WhatsApp Webhook URL (optional)**:
  - Agar URL diya gaya hai to har add-to-cart / service booking par `POST` JSON bheja jayega:
    ```json
    {
      "type": "new_cart | service_booking",
      "source": "Arc Line Energy",
      "order": { "id": "...", "customer": {...}, "items": [...], "total": 0, "createdAt": 0 },
      "message": "🛒 *New Cart Notification — Arc Line Energy* ..."
    }
    ```
  - Webhook server ko CORS allow karna padega (browser se request aati hai).
  - Webhook fail ya unset hone par bhi admin panel me har notification ke paas **"WhatsApp par bhejein"** button hai — wo `wa.me` link kholta hai with pre-filled message.
  - Automatic WhatsApp message chahiye to Meta WhatsApp Cloud API ya kisi webhook service (jaise n8n/Make/CallMeBot) ka endpoint yahan daalein.

## Pages

Site teen pages ki hai:

- `index.html` — store (category photo tiles, products, About projects, brands, cart)
- `services.html` — services list aur login-protected booking form
- `admin.html` — admin panel (products, customers, brands, About/PDFs, notifications, settings). Public pages par iska link nahi hai; direct URL se kholein.

Koi preloader, custom cursor, particles, scroll animation ya dark/light theme toggle nahi hai.

## Important limitation

Ye **demo/static** version hai: products, users, cart aur notifications current **browser ke localStorage** me rehte hain, aur project PDFs browser ke **IndexedDB** me. Do alag devices/users ke liye shared data chahiye to backend (Node/Express + database), PDF storage (S3/Cloudinary) aur real WhatsApp API webhook lagana hoga. Password hashing bhi demo-level hai; production ke liye secure auth use karein.
