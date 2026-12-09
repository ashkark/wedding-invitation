# Reference Platform Analysis & Feature Comparison (`chungdoi.com`)

**Reference Audited Live:** `https://chungdoi.com/edit/...?template=jasmine_green`, `/en/templates`, `/en/templates/collections`, `/en/templates/jasmine-green/demo`, `/dashboard`, `/en/pricing`  
**Target Platform:** **Pranaya Studio**

---

## 1. Live Audit Findings from `chungdoi.com`

### A. Guest-First No-Login Editing & Local Storage
- Users can click **Create** on any template and enter `/edit/<uuid>?template=<slug>` immediately without logging in.
- Every edit auto-saves locally in browser storage; a 4-step onboarding tour explains auto-save, `Edit | Preview` switching, template switching without data loss, and publishing.
- When logged out:
  - `/dashboard` displays a prominent blue banner: *"Log in to protect your invitation — Your invitation is currently saved on this device only. Log in to access it from anywhere and prevent data loss."* + **Log In Now** CTA.
  - Inside the **Review Your Details** pre-publish modal, an info notice warns the invitation is saved on this device only and triggers contextual login upon **Publish Anyway**.

### B. Editor Action Bar & 15+ Sections
- Sticky top bar: Back to `/dashboard`, Template Switcher (`Thumbnail + Name`), Settings `⚙` (**Card Language** up to 22 languages with reorder/primary/reset; **Members** co-edit email invite + copy/regenerate invite link), **Edit | Preview** segmented switch, and **Publish** -> **Share** CTA (plus `X/20 free guests` trial counter).
- Sections & options:
  1. **Basic Information:** Opening words (`Default` vs `Custom`), Groom/Bride Full & Short Name + `Reset to default`, Birth Order (`Groom`/`Bride`), Display Order (`Groom's family first` | `Bride's family first`).
  2. **Hero Photo** *(template-conditional on photo-cover designs like Minimalism)*.
  3. **Family Information:** Parent Title (`Mr. & Mrs.`), Father, Mother, Address for both families.
  4. **Announcement:** Custom wording multiline (adapts to Engagement preset).
  5. **Ceremony:** Dynamic repeatable ceremonies with Title, Date + Clear, Time + Clear.
  6. **Photo Gallery:** Layouts **Grid** | **Collage** | **3D** (coverflow), up to 20 uploads at once.
  7. **Wedding Reception:** Presets (**Wedding Reception** | **Celebration Party** | **Engagement Party**), Event Date/Time, `24-hour` / `AM/PM`, `Welcome & reception times` detail toggle, Countdown toggle, Venue + Address, Map toggle + override (`address / coordinates / Google or Apple Maps link`) + video guide.
  8. **RSVP:** Display style (**Button** modal | **Inline**), Party limit (**Guest chooses** | **Set a limit** stepper), Custom questions (**Yes/No** | **Text answer**).
  9. **Dress Code:** Colors from suggestions (`Black`, `White`, `Beige`, `Sage`, `Dusty Blue`) + Custom Hex picker.
  10. **Wedding Day Schedule:** 5 default timeline items (`Welcome`, `Reception`, `Toasts & Cake`, `Main Course`, `Farewell`) with reorder/time clear.
  11. **Guestbook:** Wishes link + live feed + **AI Wish Generator (`🪄`)** with Relationship & Tone filters.
  12. **Gift Box:** Editable title, 15 gift methods (`PayPal`, `Wise`, `Venmo`, `Gift registry`, `QR image`, `Cash App`, `Revolut`, `Zelle`, `SEPA`, `Pix`, `Bank`, `VietQR`, `Taiwan bank`, `LINE Pay`, `Message`) with international banking fields, Display modes (`Gift Box` | `Envelope` | `Show QR Codes Directly`), QR generator + `Save QR`.
  13. **Thank You Note**, 14. **Background Music** (58 searchable songs + Audio Segment Trimmer + custom URL), 15. **Envelope Greeting** & **Social Share Preview** (`Envelope` vs `Your photo`).

### C. Free Trial, Checklist & Pricing
- Pre-publish **Review Your Details** completion % ring (5 Required + 4 Optional items).
- Publishing activates a **3-day + 20-free-guests trial**; expired trials preserve data and show a blurred locked guest state until paid.
- 103 template styles across 12 collections (`Red`, `Green`, `Blue`, `Gold`, `Dragon Phoenix`, `Traditional`, `Minimalist`, `Floral`, `Garden`, `Royal European`, `Arabic`, `Boho`).

---

## 2. Features We Implement & Enhance in Pranaya Studio

1. **Full Guest-First No-Login Local Drafting + Seamless Cloud Sync:** Zero-friction local editing with persistent `"Saved on this device"` status, 4-step onboarding tour, dashboard protection banner, and automatic backend migration upon sign-in.
2. **All 15+ Editor Sections, Presets & Preview Features:** Including 3D coverflow gallery, Calendar grid + Add to Google Calendar, Dress Code swatches, Wedding Day Schedule timeline, 15-method Gift Box + QR download, 58-track Music Library + Segment Trimmer, AI Wish Suggestions (`🪄`), Invitation Members co-edit links, and 22-language card translation slots.
3. **Free Multi-Provider Login Options:** Google OAuth 2.0 (free), Facebook Login (free), Email 6-Digit OTP (free), Email/Password (free), and Mobile Number + Password (free) alongside a pluggable OTP flow (with clear transparency on paid carrier SMS fees).
4. **Combined Template Catalog (180+ Templates):** All 105 Kerala/South Indian/Pan-Indian/Religious/Western templates + original Pranaya Studio interpretations of all 75+ ChungDoi template families & color palettes (`Jasmine`, `Minimalism`, `Mahal`, `Mandap`, `Royal`, `Baroque`, `Chateau`, `Lotus`, `Silk Ribbon`, `Glass Garden`, `Porcelain`, `Qasr`, `Saraya`, `Double Happiness`, `Dragon Phoenix`, `Santorini`, `Florence`, etc.) + all 12 color/style collections.
5. **Pranaya Studio Differentiators:** Unlimited multi-day ceremonies with per-event Google Maps & per-event RSVPs, Bespoke Artist-Crafted Wedding Video Marketplace with 14-stage production pipeline, Razorpay + UPI + GST + Coupons + Webhook idempotency, and RBAC Admin CMS.
