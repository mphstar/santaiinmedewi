# Santai Inn Medewi

Static villa website in English. Run locally with `python -m http.server 8000`. In Vercel import this repository as Other, using the root with no build command.

The photo viewer uses Three.js r170 from jsDelivr. Native images and navigation stay available if the CDN or WebGL is unavailable or reduced motion is enabled. Use horizontal drag, swipe or arrow keys. Click the active photo for the full image.

The Maps link points to the Medewi area. Confirm the property pin and guest photo permissions before launch.

The opening image uses a curved Three.js surface for swipe transitions and a scroll-linked camera. Tap to enlarge. Reduced motion uses still photos and manual navigation.

## Local guide references

- [Medewi Beach](https://pariwisata.jembranakab.go.id/view-dtw/pantai-medewi)
- [Pura Rambut Siwi](https://pariwisata.jembranakab.go.id/view-dtw/pura-rambut-siwi)
- [Perancak](https://pariwisata.jembranakab.go.id/view-dtw/desa-perancak)

These are independent outings. The route starts at the beach, not at the property.

## Reservations and search
The enquiry form prepares a WhatsApp draft in the browser. Guests send it themselves. Direct WhatsApp links and the business telephone are in index.html. Dates use Bali time.

The canonical home page is https://santaiinmedewi.vercel.app/. If moving domains, change URLs in index.html, robots.txt and sitemap.xml together.

## Languages
The English page lives at / and Indonesian at /id/. Keep both HTML files in sync when editing contacts, navigation, metadata and content. They share main.js, style.css, photos and the logo. The language link preserves the current section. The reservation draft is composed in the selected language. Form entries stay in the current page until the guest continues to WhatsApp.

## Sample material
The room illustration, rates, room capacities, amenities in the estimator, example policies, suggested meeting point and fictional guestbook entry are for design review. Replace or remove them in both pages before treating them as property information. They are labelled and marked data-nosnippet. The estimator uses IDR per room per night, separately from the WhatsApp form. Do not add sample prices or reviews to structured data.
