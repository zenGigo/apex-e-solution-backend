-- APEX - E - SOLUTION — Seed data (generated from the frontend data/*.json)
-- Run AFTER schema.sql:
--   npx wrangler d1 execute apexesolutiondb --remote --file=./seed.sql
-- (Local: --local instead of --remote)
-- Source of truth: ../website/data/products.json (19 products),
-- ../website/data/news.json (3 DEMO news), ../website/data/site.json (9 services).
-- Prices are NULL on purpose = "Price on WhatsApp". No price was invented.

INSERT OR IGNORE INTO site_content (key, value) VALUES
  ('site_name', 'APEX - E - SOLUTION'),
  ('tagline', 'Cyber Cafe & Common Service Centre'),
  ('address', 'Imambada, Prasadi English, Near Masjid, Arwal, Bihar - 804401'),
  ('phone', '7016131768'),
  ('csc_id', '455234340011'),
  ('trust_banner', 'Contact Us From Anywhere for Premium Service • 100% Genuine Work'),
  ('admin_password_hash', '');

INSERT OR IGNORE INTO services (id, name, description, icon, sort_order) VALUES
  ('aadhaar', 'Aadhaar', 'Aadhaar Enrolment & Update', '🪪', 1),
  ('pan', 'PAN Card', 'New PAN & Correction Services', '📇', 2),
  ('passport', 'Passport', 'Passport Application & Support', '📘', 3),
  ('railway', 'Railway Ticket', 'IRCTC Railway Ticket Booking', '🚂', 4),
  ('typing', 'Typing (Hindi & English)', 'Document Typing, Hindi / English', '⌨️', 5),
  ('printing', 'Printing', 'Colour & B/W Printing, Photocopy', '🖨️', 6),
  ('forms', 'Online Forms', 'Govt Schemes & Online Applications', '📋', 7),
  ('lamination', 'Lamination', 'Document Lamination Service', '📄', 8),
  ('photo', 'Passport Photo', 'Passport Size Photo Printing', '📷', 9);

INSERT OR IGNORE INTO products (id, name, category, detail, price, price_note, available, sort_order) VALUES
  ('p01', 'Ball Pen', 'Stationery', 'Blue Ink • Pack of 1', NULL, 'Price on WhatsApp', 1, 1),
  ('p02', 'Gel Pen', 'Stationery', 'Black • Smooth Writing', NULL, 'Price on WhatsApp', 1, 2),
  ('p03', 'Pencil', 'Stationery', 'HB • Pack of 1', NULL, 'Price on WhatsApp', 1, 3),
  ('p04', 'Eraser', 'Stationery', 'Dust-Free • Rubber', NULL, 'Price on WhatsApp', 1, 4),
  ('p05', 'Sharpener', 'Stationery', 'Single Hole • Plastic', NULL, 'Price on WhatsApp', 1, 5),
  ('p06', 'Scale', 'Stationery', '15cm • Plastic', NULL, 'Price on WhatsApp', 1, 6),
  ('p07', 'Geometry Box', 'Stationery', 'Maths Set • 9 Pieces', NULL, 'Price on WhatsApp', 1, 7),
  ('p08', 'Notebook', 'Stationery', '100 Pages • Ruled', NULL, 'Price on WhatsApp', 1, 8),
  ('p09', 'Register', 'Stationery', '200 Pages • Hardbound', NULL, 'Price on WhatsApp', 1, 9),
  ('p10', 'Colour Pencils', 'Stationery', '12 Shades • Pack', NULL, 'Price on WhatsApp', 1, 10),
  ('p11', 'Glue', 'Stationery', '50ml • Adhesive', NULL, 'Price on WhatsApp', 1, 11),
  ('p12', 'Stapler', 'Stationery', '24/6 • Metal', NULL, 'Price on WhatsApp', 0, 12),
  ('p13', 'Kaju 500g', 'Dry Fruits', 'Cashew • Premium', NULL, 'Price on WhatsApp', 1, 13),
  ('p14', 'Badam 500g', 'Dry Fruits', 'Almonds • Premium', NULL, 'Price on WhatsApp', 1, 14),
  ('p15', 'Khajur 500g', 'Dry Fruits', 'Dates • Premium', NULL, 'Price on WhatsApp', 0, 15),
  ('p16', 'Urdu Books', 'Books', 'Assorted • Educational', NULL, 'Price on WhatsApp', 1, 16),
  ('p17', 'Ittar Rose', 'Ittar', '5ml • Natural Rose', NULL, 'Price on WhatsApp', 0, 17),
  ('p18', 'Topi', 'Clothing', 'Cotton • White', NULL, 'Price on WhatsApp', 1, 18),
  ('p19', 'Hijab', 'Clothing', 'Cotton • Black', NULL, 'Price on WhatsApp', 0, 19);

INSERT OR IGNORE INTO news (id, category, title, date, summary, source_name, source_url, is_demo, created_at) VALUES
  ('n01', 'Vacancy', 'Vacancy Update — Demo Example', '2026-12-13', 'Ye ek DEMO EXAMPLE khabar hai, asli vacancy nahi hai. Real vacancy ki khabar yahan roz automatic aayegi — apne shabdon me, official source link ke saath. Admin / daily job is item ko delete karke real khabar se replace karega.', 'Official source (demo)', 'https://www.sarkariresult.com/', 1, datetime('now')),
  ('n02', 'Exam', 'Exam Update — Demo Example', '2026-12-13', 'Ye ek DEMO EXAMPLE khabar hai, asli exam update nahi hai. Real exam date, admit card aur result ki khabar yahan roz automatic aayegi — apne shabdon me, official source link ke saath.', 'Official exam board site (demo)', 'https://www.sarkariresult.com/', 1, datetime('now')),
  ('n03', 'Sarkari Yojana', 'Sarkari Yojana Update — Demo Example', '2026-12-13', 'Ye ek DEMO EXAMPLE khabar hai, asli yojana nahi hai. Real sarkari yojana ki khabar yahan roz automatic aayegi — kaun apply kar sakta hai, aur official source link ke saath.', 'Official govt site (demo)', 'https://www.india.gov.in/', 1, datetime('now'));

