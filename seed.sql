-- APEX - E - SOLUTION — Seed data (generated from the frontend data/*.json)
-- Run AFTER schema.sql:
--   npx wrangler d1 execute apexesolutiondb --remote --file=./seed.sql
-- (Local: --local instead of --remote)
-- Source of truth: ../website/data/products.json (19 products),
-- ../website/data/news.json (4 real news items), ../website/data/site.json (40 services).
-- Prices are NULL on purpose = "Price on WhatsApp". No price was invented.

INSERT OR IGNORE INTO site_content (key, value) VALUES
  ('site_name', 'APEX - E - SOLUTION'),
  ('tagline', 'Cyber Cafe & Common Service Centre'),
  ('address', 'Imambada Chauk, Prasadi English, Near Masjid, Arwal, Bihar - 804401'),
  ('phone', '7016131768'),
  ('csc_id', '455234340011'),
  ('trust_banner', 'Contact Us From Anywhere for Premium Service • 100% Genuine Work'),
  ('admin_password_hash', '');

INSERT OR IGNORE INTO services (id, name, description, icon, sort_order) VALUES
  ('aadhaar-print', 'आधार प्रिंट', 'आधार प्रिंट, Update और e-KYC', '🪪', 1),
  ('e-kyc', 'e-KYC', 'e-KYC — आधार e-KYC', '🔐', 2),
  ('voter', 'वोटर कार्ड', 'वोटर कार्ड Apply और Print', '🗳️', 3),
  ('driving-licence', 'ड्राइविंग लाइसेंस', 'ड्राइविंग लाइसेंस Apply / Renewal', '🚗', 4),
  ('passport', 'पासपोर्ट', 'पासपोर्ट Apply और Support', '📘', 5),
  ('itr', 'ITR Filing', 'ITR Filing / Income Tax Return', '🧾', 6),
  ('gst', 'GST Registration', 'GST Registration और Filing', '🏢', 7),
  ('ration', 'राशन कार्ड', 'राशन कार्ड Apply', '🍚', 8),
  ('dakhil-kharij', 'दाखिल खारिज', 'दाखिल खारिज', '🏡', 9),
  ('parimarjan', 'परिमार्जन', 'परिमार्जन', '📝', 10),
  ('jameen-raseed', 'जमीन रसीद', 'जमीन रसीद / खेत रसीद', '🌾', 11),
  ('ayushman', 'आयुष्मान कार्ड', 'आयुष्मान कार्ड', '🏥', 12),
  ('jati-niwas-aay', 'जाति / निवास / आय', 'जाति, निवास, आय प्रमाण पत्र — OBC Creamy Layer सहित', '📜', 13),
  ('aacharan', 'आचरण प्रमाण पत्र', 'आचरण प्रमाण पत्र', '✅', 14),
  ('labour', 'लेबर कार्ड', 'लेबर कार्ड / श्रमिक पंजीकरण', '👷', 15),
  ('insurance', 'बीमा (Insurance)', 'बीमा — जीवन, फसल, वाहन बीमा', '🛡️', 16),
  ('spiral-binding', 'स्पाइरल बाइंडिंग', 'स्पाइरल बाइंडिंग', '📚', 17),
  ('aadhaar', 'आधार कार्ड', 'आधार Enrolment, Update और e-KYC', '🪪', 18),
  ('pan', 'PAN Card', 'नया PAN और Correction', '📇', 19),
  ('air-bus-hotel', 'हवाई / बस टिकट', 'हवाई / बस टिकट और होटल बुकिंग', '✈️', 20),
  ('money-transfer', 'मनी ट्रांसफर', 'मनी ट्रांसफर, AePS — आधार से पैसा निकासी / जमा', '💸', 21),
  ('recharge-bills', 'रिचार्ज / बिल जमा', 'FASTag, DTH, मोबाइल रिचार्ज, बिजली बिल', '📱', 22),
  ('epfo-pension', 'EPFO / पेंशन', 'EPFO, NPS, वृद्धा / विधवा / विकलांग पेंशन', '👴', 23),
  ('jeevan-praman', 'जीवन प्रमाण पत्र', 'जीवन प्रमाण पत्र / Digital Life Certificate', '🧓', 24),
  ('pcc', 'PCC', 'Police Clearance Certificate (PCC)', '👮', 25),
  ('kisan', 'किसान कार्ड', 'किसान कार्ड / किसान पंजीकरण', '🚜', 26),
  ('biodata', 'बायो-डाटा', 'बायो-डाटा बनवाना', '👤', 27),
  ('ms-office', 'MS Word / Excel', 'MS Word, Excel, PowerPoint', '💻', 28),
  ('typing', 'टाइपिंग (हिंदी / इंग्लिश)', 'हिंदी / इंग्लिश टाइपिंग', '⌨️', 29),
  ('admit-card', 'एडमिट कार्ड', 'एडमिट कार्ड', '🎫', 30),
  ('lamination', 'लैमिनेशन', 'दस्तावेज़ लैमिनेशन', '📄', 31),
  ('photo', 'पासपोर्ट फोटो', 'पासपोर्ट साइज़ फोटो', '📷', 32),
  ('lic', 'LIC प्रीमियम', 'LIC प्रीमियम जमा', '💰', 33),
  ('scholarship', 'स्कॉलरशिप फॉर्म', 'स्कॉलरशिप फॉर्म', '🎓', 34),
  ('forms', 'ऑनलाइन फॉर्म', 'सरकारी योजना और ऑनलाइन आवेदन', '📋', 35),
  ('printing', 'कलर प्रिंट', 'कलर प्रिंट, Photoshop', '🖨️', 36),
  ('bcc-demat', 'BCC / Demat', 'BCC Course, Demat Account', '📈', 37),
  ('lpg', 'LPG बुकिंग', 'LPG बुकिंग', '🔥', 38),
  ('mohar', 'मोहर बनवाना', 'मोहर बनवाना — रबर / प्री-इंक मोहर', '🔏', 39),
  ('birth-certificate', 'जन्म प्रमाण पत्र', 'जन्म प्रमाण पत्र Apply और Print', '👶', 40);

INSERT OR IGNORE INTO products (id, name, category, detail, price, price_note, image_url, available, sort_order) VALUES
  (('p01', 'p01', 'Ball Pen', 'Stationery', 'Blue Ink • Pack of 1', NULL, 'Price on WhatsApp', 1, 1, 'Ball Pen', 'Stationery', 'Blue Ink • Pack of 1', 'images/products/ball-pen.jpg', NULL, 'Price on WhatsApp', 1)),
  (('p02', 'p02', 'Gel Pen', 'Stationery', 'Black • Smooth Writing', NULL, 'Price on WhatsApp', 1, 2, 'Gel Pen', 'Stationery', 'Black • Smooth Writing', 'images/products/gel-pen.jpg', NULL, 'Price on WhatsApp', 1)),
  (('p03', 'p03', 'Pencil', 'Stationery', 'HB • Pack of 1', NULL, 'Price on WhatsApp', 1, 3, 'Pencil', 'Stationery', 'HB • Pack of 1', 'images/products/pencil.jpg', NULL, 'Price on WhatsApp', 1)),
  (('p04', 'p04', 'Eraser', 'Stationery', 'Dust-Free • Rubber', NULL, 'Price on WhatsApp', 1, 4, 'Eraser', 'Stationery', 'Dust-Free • Rubber', 'images/products/eraser.jpg', NULL, 'Price on WhatsApp', 1)),
  (('p05', 'p05', 'Sharpener', 'Stationery', 'Single Hole • Plastic', NULL, 'Price on WhatsApp', 1, 5, 'Sharpener', 'Stationery', 'Single Hole • Plastic', 'images/products/sharpener.jpg', NULL, 'Price on WhatsApp', 1)),
  (('p06', 'p06', 'Scale', 'Stationery', '15cm • Plastic', NULL, 'Price on WhatsApp', 1, 6, 'Scale', 'Stationery', '15cm • Plastic', 'images/products/scale.jpg', NULL, 'Price on WhatsApp', 1)),
  (('p07', 'p07', 'Geometry Box', 'Stationery', 'Maths Set • 9 Pieces', NULL, 'Price on WhatsApp', 1, 7, 'Geometry Box', 'Stationery', 'Maths Set • 9 Pieces', 'images/products/geometry-box.jpg', NULL, 'Price on WhatsApp', 1)),
  (('p08', 'p08', 'Notebook', 'Stationery', '100 Pages • Ruled', NULL, 'Price on WhatsApp', 1, 8, 'Notebook', 'Stationery', '100 Pages • Ruled', 'images/products/notebook.jpg', NULL, 'Price on WhatsApp', 1)),
  (('p09', 'p09', 'Register', 'Stationery', '200 Pages • Hardbound', NULL, 'Price on WhatsApp', 1, 9, 'Register', 'Stationery', '200 Pages • Hardbound', 'images/products/register.jpg', NULL, 'Price on WhatsApp', 1)),
  (('p10', 'p10', 'Colour Pencils', 'Stationery', '12 Shades • Pack', NULL, 'Price on WhatsApp', 1, 10, 'Colour Pencils', 'Stationery', '12 Shades • Pack', 'images/products/colour-pencils.jpg', NULL, 'Price on WhatsApp', 1)),
  (('p11', 'p11', 'Glue', 'Stationery', '50ml • Adhesive', NULL, 'Price on WhatsApp', 1, 11, 'Glue', 'Stationery', '50ml • Adhesive', 'images/products/glue.jpg', NULL, 'Price on WhatsApp', 1)),
  (('p12', 'p12', 'Stapler', 'Stationery', '24/6 • Metal', NULL, 'Price on WhatsApp', 0, 12, 'Stapler', 'Stationery', '24/6 • Metal', 'images/products/stapler.jpg', NULL, 'Price on WhatsApp', 0)),
  (('p13', 'p13', 'Kaju 500g', 'Dry Fruits', 'Cashew • Premium', NULL, 'Price on WhatsApp', 1, 13, 'Kaju 500g', 'Dry Fruits', 'Cashew • Premium', 'images/products/kaju.jpg', NULL, 'Price on WhatsApp', 1)),
  (('p14', 'p14', 'Badam 500g', 'Dry Fruits', 'Almonds • Premium', NULL, 'Price on WhatsApp', 1, 14, 'Badam 500g', 'Dry Fruits', 'Almonds • Premium', 'images/products/badam.jpg', NULL, 'Price on WhatsApp', 1)),
  (('p15', 'p15', 'Khajur 500g', 'Dry Fruits', 'Dates • Premium', NULL, 'Price on WhatsApp', 0, 15, 'Khajur 500g', 'Dry Fruits', 'Dates • Premium', 'images/products/khajur.jpg', NULL, 'Price on WhatsApp', 0)),
  (('p16', 'p16', 'Urdu Books', 'Books', 'Assorted • Educational', NULL, 'Price on WhatsApp', 1, 16, 'Urdu Books', 'Books', 'Assorted • Educational', 'images/products/urdu-books.jpg', NULL, 'Price on WhatsApp', 1)),
  (('p17', 'p17', 'Ittar Rose', 'Ittar', '5ml • Natural Rose', NULL, 'Price on WhatsApp', 0, 17, 'Ittar Rose', 'Ittar', '5ml • Natural Rose', 'images/products/ittar-rose.jpg', NULL, 'Price on WhatsApp', 0)),
  (('p18', 'p18', 'Topi', 'Clothing', 'Cotton • White', NULL, 'Price on WhatsApp', 1, 18, 'Topi', 'Clothing', 'Cotton • White', 'images/products/topi.jpg', NULL, 'Price on WhatsApp', 1)),
  (('p19', 'p19', 'Hijab', 'Clothing', 'Cotton • Black', NULL, 'Price on WhatsApp', 0, 19, 'Hijab', 'Clothing', 'Cotton • Black', 'images/products/hijab.jpg', NULL, 'Price on WhatsApp', 0));

INSERT OR IGNORE INTO news (id, category, title, date, summary, source_name, source_url, is_demo, created_at) VALUES
  ('n01', 'Vacancy', 'BPSC Assistant Education Development Officer — 935 Posts', '2026-12-13', 'Bihar Public Service Commission (BPSC) ne Assistant Education Development Officer (AEDO) ke 935 posts ke liye vacancy nikali hai (Advt. No. 16/2026). Graduate candidates apply kar sakte hain. Online apply 1 December se shuru hai, aakhri tareekh 31 December 2026 hai, fee ₹100 hai.', 'FreeJobAlert — Bihar Govt Jobs', 'https://www.freejobalert.com/bihar-government-jobs/', 0, datetime('now')),
  ('n02', 'Exam', 'UPSC EPFO APFC Recruitment Test — 20 December 2026', '2026-12-13', 'UPSC ne EPFO Assistant Provident Fund Commissioner (APFC) ke 80 posts ke liye Recruitment Test ki date nikali hai — exam 20 December 2026 ko hoga. Timetable aur instructions jaari ho gaye hain. Admit card aur exam centre ki jaankari official site par dekhein.', 'Sarkari Result', 'https://www.sarkariresult.com/', 0, datetime('now')),
  ('n03', 'Sarkari Yojana', 'PM-KISAN Yojana 2030-31 Tak Jaari — 24th Kist 30 October Ko Mili', '2026-12-13', 'PM-KISAN Yojana 2030-31 tak jaari rahegi — sarkar ne ₹3.15 lakh crore manzoor kiye hain. 24th kist (₹2,000) 30 October 2026 ko mili thi. Kisan ko saal me ₹6,000 (3 kiston me) milte hain. Paisa paane ke liye e-KYC poora hona zaroori hai — status pmkisan.gov.in par check karein.', 'PM-KISAN Portal (pmkisan.gov.in)', 'https://pmkisan.gov.in/', 0, datetime('now'),
  ('n04', 'Vacancy', 'BIADA Recruitment 2026 — 92 Posts, Apply by 31 December', '2026-12-13', 'Bihar Industrial Area Development Authority (BIADA) ne 92 contract posts ke liye online apply nikala hai — Area Officer (60), Manager aur technical posts. Apply 10 December se 31 December 2026 (shaam 5 baje tak) chalega. Eligibility aur fee ki poori jaankari official notification me dekhein.', 'Public and Policy — BIADA Recruitment 2026', 'https://publicandpolicy.com/government-jobs/biada-recruitment-2026-area-officer-manager-posts/', 0, datetime('now'));;