# Safal Vidyalaya — Master Photo & Video Placement Guide

> **Purpose:** When the social media manager sends the unorganized Google Drive photo dump, use this master guide to filter, rename, and drop each file directly into the website with zero guesswork.

> **Status (Dec 2026):** 14 school photos are in `public/images/live/` and wired in. The keys in `src/lib/media.js` were renamed for what each photo shows (`gate`, `assembly`, `classroom`, `primaryClass`, `mentoring`, `craft`, `robotics`, `yoga`, `sports`, `culture`, `trip`, `rangoli`, `courtyard`, `campus`), so the old key names below (`boy`, `ground`, `lab`, `readingDesks`, `teacher`) and the suggested filenames are historical. The `sample/` folder is no longer used. The school's Drive folder (Dec 2026) added a real building photo (`building-front.jpg`, now Hero slide 1, the About hero and the first campus stop), kabaddi on the school ground (`kabaddi.jpg`, replaces `sports-day.jpg`, which was taken at another venue) and a hands-on class (`hands-on-class.jpg`). **The school has no library**, so every library mention was removed. A second batch (8 Dec 2026) added `digital-board.jpg`, `science-lab.jpg`, `microscope.jpg`, `computer-lab.jpg` and `staff.jpg` (the whole staff; the principal does not want an individual portrait, so About shows this group photo instead of leadership cards). The school has no robotics or science fair photos, so the robotics poster stays as the only robotics picture. **Still missing from the school:** principal and leadership portraits, real parent reviews, and the founding year and milestones (the About timeline and "Parents speak" sections stay hidden until these arrive).

---

## 📁 Quick Directory Structure
All website photos live in:
```
safal-vidyalaya/public/images/
├── logo.png                <-- High-res official school crest/logo
├── live/                   <-- All high-res live school photography
└── sample/                 <-- (Old stock photos to be retired)
```

---

## 🗺️ Master Photo Inventory (Page-by-Page)

---

### 1. Home Page (`/`)

| # | Section / Component | What Kind of Photo to Pick from Drive | Ideal Framing | Exact Destination File Path | Code Reference |
|---|---|---|---|---|---|
| **1.1** | **Hero Carousel — Slide 1** | Wide, sunny exterior shot of the main school building in Sector 22 showing the SAFAL name clearly. | Landscape (16:9 / 1920×1080+) | `public/images/live/campus-hero.webp` (or `.jpg`) | `src/components/v3/Hero.js` (`SLIDES[0]`) & `src/lib/media.js` (`campus`) |
| **1.2** | **Hero Carousel — Slide 2** | Morning prayer assembly on the front grounds with students in uniform standing in neat rows. | Landscape (16:9) | `public/images/live/assembly.webp` (or `.jpg`) | `src/components/v3/Hero.js` (`SLIDES[1]`) & `src/lib/media.js` (`ground`) |
| **1.3** | **Hero Carousel — Slide 3** | Students practicing yoga together on the courtyard lawn or an annual day cultural gathering. | Landscape (16:9) | `public/images/live/yoga.webp` (or `.jpg`) | `src/components/v3/Hero.js` (`SLIDES[2]`) & `src/lib/media.js` (`yoga`) |
| **1.4** | **Hero Carousel — Slide 4** | 1–2 smiling students in neat school uniform with school bags at the front entrance arch. | Landscape (16:9) | `public/images/live/student-welcome.webp` (or `.jpg`) | `src/components/v3/Hero.js` (`SLIDES[3]`) & `src/lib/media.js` (`boy`) |
| **1.5** | **"Why Safal" Campus Preview — Photo 1** | Students reading at wooden desks in the library or reading room. | Landscape (4:3 or 16:9) | `public/images/live/library-reading.webp` | `src/components/v3/Home.js` (`CAMPUS_PHOTOS[0]`) & `src/lib/media.js` (`readingDesks`) |
| **1.6** | **"Why Safal" Campus Preview — Photo 2** | Students building robotics models, tinkering with circuits, or working in the computer lab. | Landscape (4:3 or 16:9) | `public/images/live/robotics-lab.webp` | `src/components/v3/Home.js` (`CAMPUS_PHOTOS[1]`) & `src/lib/media.js` (`lab`) |
| **1.7** | **"Why Safal" Campus Preview — Photo 3** | Teacher at a smart digital board with attentive students actively engaged in class. | Landscape (4:3 or 16:9) | `public/images/live/classroom-smart.webp` | `src/components/v3/Home.js` (`CAMPUS_PHOTOS[2]`) & `src/lib/media.js` (`classroom`) |
| **1.8** | **"Why Safal" Campus Preview — Photo 4** | Teacher mentoring a student at a desk or explaining a concept warmly. | Landscape (4:3 or 16:9) | `public/images/live/teacher-mentoring.webp` | `src/components/v3/Home.js` (`CAMPUS_PHOTOS[4]`) & `src/lib/media.js` (`teacher`) |

---

### 2. Admissions Page (`/admissions`)

| # | Section / Component | What Kind of Photo to Pick from Drive | Ideal Framing | Exact Destination File Path | Code Reference |
|---|---|---|---|---|---|
| **2.1** | **Admissions Hero Banner** | Warm, welcoming shot of parents and students arriving on campus, or morning grounds. | Landscape (16:9, panoramic) | `public/images/live/admissions-hero.webp` | `src/components/v3/AdmissionsPage.js` (`line 178`) |
| **2.2** | **"Book a Campus Visit" Card** | Inviting perspective of the main school entrance gate / front pathway. | Landscape (4:3 or 16:9) | `public/images/live/campus-visit.webp` | `src/components/v3/AdmissionsPage.js` (`line 113`) |

---

### 3. Academics Page (`/academics`)

| # | Section / Component | What Kind of Photo to Pick from Drive | Ideal Framing | Exact Destination File Path | Code Reference |
|---|---|---|---|---|---|
| **3.1** | **Academics Hero Banner** | High-energy, positive classroom shot showing students collaborating or listening to a lecture. | Landscape (16:9) | `public/images/live/academics-hero.webp` | `src/components/v3/AcademicsPage.js` (`line 213`) |
| **3.2** | **Safal Career Foundation / Lab Card** | Senior students (Std 9–12) in science lab with microscopes/test tubes or competitive exam coaching session. | Landscape (4:3 or 16:9) | `public/images/live/science-foundation.webp` | `src/components/v3/AcademicsPage.js` (`line 193`) |

---

### 4. Campus Tour Page (`/campus`) — *The Interactive Sideways Walk*

*This page has 6 major stops connected by an animated pen trail, plus 9 campus facilities:*

| # | Stop Name | What Kind of Photo to Pick from Drive | Ideal Framing | Exact Destination File Path | Code Reference |
|---|---|---|---|---|---|
| **4.1** | **Stop 1: Arrival** | Front campus gate and building exterior in Sector 22 Gandhinagar. | Landscape (16:9) | `public/images/live/campus-arrival.webp` | `src/components/v3/CampusPage.js` (`STOPS[0]`) |
| **4.2** | **Stop 2: Morning Assembly** | Disciplined morning prayer gathering on the grounds with entire school. | Landscape (16:9) | `public/images/live/assembly.webp` | `src/components/v3/CampusPage.js` (`STOPS[1]`) |
| **4.3** | **Stop 3: Classrooms** | Bright, clean classroom showing students with notebooks and digital board. | Landscape (16:9) | `public/images/live/classroom-smart.webp` | `src/components/v3/CampusPage.js` (`STOPS[2]`) |
| **4.4** | **Stop 4: Labs & Robotics** | Close-up of students working with robotics kits, wires, or coding on computers. | Landscape (16:9) | `public/images/live/robotics-lab.webp` | `src/components/v3/CampusPage.js` (`STOPS[3]`) |
| **4.5** | **Stop 5: Library** | Well-stocked library shelves with students immersed in reading. | Landscape (16:9) | `public/images/live/library-reading.webp` | `src/components/v3/CampusPage.js` (`STOPS[4]`) |
| **4.6** | **Stop 6: Yoga & Sports** | Students playing volleyball / athletics or performing yoga on mats. | Landscape (16:9) | `public/images/live/sports-field.webp` | `src/components/v3/CampusPage.js` (`STOPS[5]`) |
| **4.7** | **Facility 1: Library** | Clean wide view of library bookcases and reading tables. | 4:3 or Landscape | `public/images/live/library.webp` | `src/lib/content.js` (`facilities[0]`) |
| **4.8** | **Facility 2: Education Lab** | Activity-based learning or composite science lab setup. | 4:3 or Landscape | `public/images/live/Eduation-lab.webp` | `src/lib/content.js` (`facilities[1]`) |
| **4.9** | **Facility 3: Digital Board** | Close-up of teacher/student interacting with the smart touchscreen board. | 4:3 or Landscape | `public/images/live/blackboard.webp` | `src/lib/content.js` (`facilities[2]`) |
| **4.10**| **Facility 4: Hostel** | Residential student rooms or hostel study hall (if available). | 4:3 or Landscape | `public/images/live/hostel.webp` | `src/lib/content.js` (`facilities[3]`) |
| **4.11**| **Facility 5: Transport** | Fleet of yellow school buses parked in order or boarding students. | 4:3 or Landscape | `public/images/live/transportation.webp` | `src/lib/content.js` (`facilities[4]`) |
| **4.12**| **Facility 6: Health Checkup** | Annual student eye/medical checkup camp by doctors. | 4:3 or Landscape | `public/images/live/helth-checkup.webp` | `src/lib/content.js` (`facilities[5]`) |
| **4.13**| **Facility 7: Canteen** | Clean cafeteria/canteen counter or students having lunch. | 4:3 or Landscape | `public/images/live/canteen.webp` | `src/lib/content.js` (`facilities[6]`) |
| **4.14**| **Facility 8: Parenting / PTM** | Parents and teachers sitting together in friendly discussion during PTM. | 4:3 or Landscape | `public/images/live/parents.webp` | `src/lib/content.js` (`facilities[7]`) |
| **4.15**| **Facility 9: Field Trips** | Group picture of students on an educational excursion or museum visit. | 4:3 or Landscape | `public/images/live/fieldtrip.webp` | `src/lib/content.js` (`facilities[8]`) |

---

### 5. Life at Safal Page (`/life`) — *The Interactive Scrapbook Wall*

*Visitors can drag, filter, and view these 8 polaroid cards:*

| # | Scrapbook Card | What Kind of Photo to Pick from Drive | Category Filter | Exact Destination File Path | Code Reference |
|---|---|---|---|---|---|
| **5.1** | **Hero Banner** | Vibrant student celebration (annual day, sports day, or festival). | Top Banner | `public/images/live/life-hero.webp` | `src/components/v3/LifePage.js` (`line 296`) |
| **5.2** | **Polaroid 1: Sports** | Sprint finish, cricket shot, volleyball rally, or medal podium. | `sports` | `public/images/live/scrapbook-sports.webp` | `src/components/v3/LifePage.js` (`PHOTOS[0]`) |
| **5.3** | **Polaroid 2: Culture** | Traditional Garba/Navratri celebration, folk dance, or Republic Day. | `culture` | `public/images/live/scrapbook-culture.webp` | `src/components/v3/LifePage.js` (`PHOTOS[1]`) |
| **5.4** | **Polaroid 3: Smiles** | Candid close-up of a student laughing or smiling in uniform. | `culture` | `public/images/live/scrapbook-smiles.webp` | `src/components/v3/LifePage.js` (`PHOTOS[2]`) |
| **5.5** | **Polaroid 4: Robotics** | Student proud of their completed robot, car model, or circuit. | `clubs` | `public/images/live/scrapbook-robotics.webp` | `src/components/v3/LifePage.js` (`PHOTOS[3]`) |
| **5.6** | **Polaroid 5: Reading** | Two students sitting together sharing an open book in the library. | `clubs` | `public/images/live/scrapbook-reading.webp` | `src/components/v3/LifePage.js` (`PHOTOS[4]`) |
| **5.7** | **Polaroid 6: Field Trip** | Students exploring nature, botanical garden, science city, or heritage site. | `trips` | `public/images/live/scrapbook-trip.webp` | `src/components/v3/LifePage.js` (`PHOTOS[5]`) |
| **5.8** | **Polaroid 7: Class Project** | Students showing an art project, chart presentation, or clay model. | `clubs` | `public/images/live/scrapbook-project.webp` | `src/components/v3/LifePage.js` (`PHOTOS[6]`) |
| **5.9** | **Polaroid 8: Library Hour** | Quiet overhead or side shot of students reading at study tables. | `clubs` | `public/images/live/scrapbook-library.webp` | `src/components/v3/LifePage.js` (`PHOTOS[7]`) |
| **5.10**| **Club Spotlight Feature** | Featured close-up of student working on an AI / robotics project. | Feature card | `public/images/live/robotics-spotlight.webp` | `src/components/v3/LifePage.js` (`ROBOT`) |

---

### 6. About Page (`/about`) — *Heritage, Principal & Leadership*

| # | Section / Component | What Kind of Photo to Pick from Drive | Ideal Framing | Exact Destination File Path | Code Reference |
|---|---|---|---|---|---|
| **6.1** | **About Hero Banner** | Majestic wide shot of school architecture, front garden, or campus tower. | Landscape (16:9) | `public/images/live/about-hero.webp` | `src/components/v3/AboutPage.js` (`line 216`) |
| **6.2** | **Principal's Welcome Letter** | **HIGH PRIORITY:** Warm, dignified, professional portrait of the School Principal (seated in office or in front of library books). | Square / Portrait (1:1 or 4:5) | `public/images/live/principal.webp` (or `.jpg`) | `src/components/v3/AboutPage.js` (`lines 77-80`) |
| **6.3** | **Leadership: Trustee / Chairman** | Formal headshot of Board Chairman or Managing Trustee. | Square / Portrait (1:1) | `public/images/live/leader-trustee.webp` | `src/components/v3/AboutPage.js` (`Team item 1`) |
| **6.4** | **Leadership: Academic Coordinator** | Professional headshot of the Senior Academic Coordinator. | Square / Portrait (1:1) | `public/images/live/leader-academic.webp` | `src/components/v3/AboutPage.js` (`Team item 2`) |
| **6.5** | **Leadership: Admissions Head** | Professional headshot of the Admissions Office Head. | Square / Portrait (1:1) | `public/images/live/leader-admissions.webp` | `src/components/v3/AboutPage.js` (`Team item 3`) |

---

### 7. Contact Page (`/contact`)

| # | Section / Component | What Kind of Photo to Pick from Drive | Ideal Framing | Exact Destination File Path | Code Reference |
|---|---|---|---|---|---|
| **7.1** | **Contact Hero Banner** | Welcoming perspective of school reception area or students entering campus. | Landscape (16:9) | `public/images/live/contact-hero.webp` | `src/components/v3/ContactPage.js` (`line 192`) |

---

### 8. Careers Page (`/careers`)

| # | Section / Component | What Kind of Photo to Pick from Drive | Ideal Framing | Exact Destination File Path | Code Reference |
|---|---|---|---|---|---|
| **8.1** | **Careers Hero Banner** | A smiling, passionate teacher interacting with students or writing on a board. | Landscape (16:9) | `public/images/live/careers-hero.webp` | `src/components/v3/CareersPage.js` (`line 299`) |

---

### 9. Videos & Multi-Media

| # | Purpose | Source / Type | Ideal Format | Destination / Placement |
|---|---|---|---|---|
| **9.1** | **Campus Glimpse Video** | 45–90 second guided walkthrough or drone footage with uplifting background music. | MP4 (1080p horizontal) OR YouTube URL | Stored in `public/videos/campus-tour.mp4` or linked via `src/lib/content.js` |
| **9.2** | **Existing School Videos** | Any official event or celebration videos already hosted on YouTube. | YouTube URL | Updated in `seedNews` in `src/lib/content.js` |

---

## ⚡ 3-Step Workflow When the Google Drive Arrives

When the social media manager shares the Google Drive link:

1. **Step 1: Download & Filter**
   - Create 5 subfolders on your computer: `01_Campus`, `02_Classrooms_Labs`, `03_Activities_Events`, `04_Leadership`, `05_Facilities`.
   - Sort the best candidates into those folders using the table above.
2. **Step 2: Rename & Drop**
   - Rename selected photos according to the table (e.g., `campus-hero.webp`, `principal.webp`, `robotics-lab.webp`).
   - Move them into `safal-vidyalaya/public/images/live/`.
3. **Step 3: Update `media.js`**
   - Open `src/lib/media.js` and set `own: true` on every photo so the "sample photo" prototype watermark automatically disappears across the entire site!
