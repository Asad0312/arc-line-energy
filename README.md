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
- Default password: `admin123` (Settings tab se change karein)
- Yahan se product **add / edit / delete** kar sakte hain. Image upload ya image URL dono support hain (upload ki image automatically resize ho kar save hoti hai).
- Har product turant `index.html` ke **Shop** section me dikh jata hai (do tabs khule hon to bhi live sync hota hai).

## Brands / Partner logos

- Admin panel → **Brands** tab me ja kar brand ka naam, logo (upload ya URL) aur optional website add karein.
- Logo upload PNG/JPG/SVG chalega; transparent PNG support hai aur logo automatically resize ho kar browser me save hota hai.
- Brand add karne par `index.html` par **Brands We Work With** section automatically show ho jata hai. Agar website address diya ho to logo par click karne se wo site khulti hai.
- Jitne brands add honge, wo grid me show honge; koi brand na ho to section chhup jata hai.

## User flow

1. Koi product par click karein → product detail ke saath **Login / Sign Up** box aayega.
2. Login/signup ke baad **Add to Cart** button active hoga.
3. Add-to-cart ka turant notification:
   - **Admin panel** ke *Notifications* tab me (unread badge ke saath), aur
   - **WhatsApp** par (niche diye gaye tareeqon se).

Cart drawer nav me 🛒 button se khulta hai. Wahan quantity badal/remove aur "Place Order" bhi hai.

## WhatsApp setup (admin.html → Settings)

- **Admin WhatsApp Number**: country code ke saath, sirf digits, jaise `923001234567`.
- **WhatsApp Webhook URL (optional)**:
  - Agar URL diya gaya hai to har add-to-cart par `POST` JSON bheja jayega:
    ```json
    {
      "type": "new_cart",
      "source": "Arc Line Energy",
      "order": { "id": "...", "customer": {...}, "items": [...], "total": 0, "createdAt": 0 },
      "message": "🛒 *New Cart Notification — Arc Line Energy* ..."
    }
    ```
  - Webhook server ko CORS allow karna padega (browser se request aati hai).
  - Webhook fail ya unset hone par bhi admin panel me har notification ke paas **"WhatsApp par bhejein"** button hai — wo `wa.me` link kholta hai with pre-filled message.
  - Automatic WhatsApp message chahiye to Meta WhatsApp Cloud API ya kisi webhook service (jaise n8n/Make/CallMeBot) ka endpoint yahan daalein.

## Scrolling fix

- `index.html` ke `<body style="overflow: hidden;">` ko hata diya gaya (ye scroll rok deta tha).
- Purana custom wheel-interceptor hata diya: ab native smooth scrolling (`scroll-behavior: smooth`) use hoti hai, wheel/touch smooth aur responsive hai. Fixed navbar ke liye `scroll-padding-top: 90px` hai.

## Important limitation

Ye **demo/static** version hai: products, users, cart aur notifications current **browser ke localStorage** me rehte hain. Do alag devices/users ke liye shared data chahiye to backend (Node/Express + database) aur real WhatsApp API webhook lagana hoga. Password hashing bhi demo-level hai; production ke liye secure auth use karein.
