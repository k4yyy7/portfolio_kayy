-- ============================================================================
-- 006_seed_web_gift_packages.sql
-- The website gift packages that are sold as products.
--
-- These are recorded as PRIVATE projects on purpose: the public vault only
-- reads visibility = 'public', so the package list stays in the Control Room
-- and the site's revenue figures come from the private transactions table.
--
-- Prices are the published package prices. The revenue those packages
-- produced is recorded as private transactions, not here.
-- ============================================================================

insert into public.projects
  (title, slug, category, description, problem, solution, contribution,
   technologies, thumbnail_url, github_url, demo_url, status, year, featured, visibility)
values
(
  'Web Gift — Full Games',
  'web-gift-full-games',
  'business',
  'Paket hadiah website interaktif, paket paling lengkap: mini games dan berbagai fitur interaktif yang membuat website terasa seperti bermain game. Rp120.000. Demo: https://littlegiftformadeline.netlify.app/',
  'Pacar, sahabat, bestie, anniversary, birthday, atau Girlfriend Day butuh hadiah yang bisa dibuka dan dimainkan, bukan sekadar halaman berisi ucapan.',
  'Website hadiah interaktif dengan mini games dan fitur interaktif yang lengkap dalam satu paket.',
  'Membangun website hadiah dari nol: desain, interaksi mini games, dan Forced deployment.',
  '{}', '', '', 'https://littlegiftformadeline.netlify.app/',
  'Live', null, false, 'private'
),
(
  'Web Gift — Ultimate Adventure',
  'web-gift-ultimate-adventure',
  'business',
  'Website interaktif dengan 5 mini games yang harus diselesaikan untuk membuka surprise. Tanpa password. Rp95.000. Demo: https://levelupbirthday.netlify.app/',
  'Surprise yang gampang dibuka jadi kurang terasa khusus.',
  'Lima mini games harus dituntaskan lebih dulu sebelum surprise-nya terbuka.',
  'Merancang alur 5 mini games sekaligus dan mengunci konten surprise sampai level selesai.',
  '{}', '', '', 'https://levelupbirthday.netlify.app/',
  'Live', null, false, 'private'
),
(
  'Web Gift — Pixel',
  'web-gift-pixel',
  'business',
  'Website hadiah dengan konsep pixel / retro game yang unik, cocok untuk vibes gaming. Rp90.000. Password demo: 2024. Demo: https://continuee-kay.netlify.app/',
  'Kebanyakan hadiah website terasa generik dan mudah dibedakan satu sama lain.',
  'Arah visual pixel / retro game yang membuat hadiah terasa seperti permainan.',
  'Membangun tema pixel, animasi, dan interaksi bergaya retro game.',
  '{}', '', '', 'https://continuee-kay.netlify.app/',
  'Live', null, false, 'private'
),
(
  'Web Gift — Cinematic',
  'web-gift-cinematic',
  'business',
  'Paket dengan design lebih niat dan animasi yang lebih banyak, vibes cinematic yang aesthetic. Rp70.000. Password demo: 1234. Demo: https://wishlygift.netlify.app/',
  'Hadiah sederhana sering terasa asal-asalan dan tidak punya momen visual sendiri.',
  'Komposisi sinematik dengan animasi layered dan transisi yang halus.',
  'Menyusun layout sinematik dan timings animasi.',
  '{}', '', '', 'https://wishlygift.netlify.app/',
  'Live', null, false, 'private'
),
(
  'Web Gift — Countdown',
  'web-gift-countdown',
  'business',
  'Website birthday dengan konsep countdown yang simple dan aesthetic, cocok untuk surprise sebelum hari spesial. Rp65.000. Demo: https://happybirthdaynadinn.netlify.app/',
  'Surprise sebelum hari spesial sering terasa asal-asalan.',
  'Hitung mundur ke hari spesial dengan tampilan simple dan aesthetic.',
  'Membangun timer countdown yang hidup beserta tampilannya.',
  '{}', '', '', 'https://happybirthdaynadinn.netlify.app/',
  'Live', null, false, 'private'
),
(
  'Web Gift — GF Day',
  'web-gift-gf-day',
  'business',
  'Special website untuk Girlfriend Day: foto, lagu, ucapan, dan animasi yang cute. Rp65.000. Password demo: 1006. Demo: https://specialforyoubbyy.netlify.app/',
  'Girlfriend Day butuh hadiah yang personal dan terasa dekat.',
  'Website hadiah personal berisi foto, lagu pilihan, ucapan, dan animasi cute.',
  'Merancang komposisi personal dan animasi lucu untuk pasangan.',
  '{}', '', '', 'https://specialforyoubbyy.netlify.app/',
  'Live', null, false, 'private'
),
(
  'Web Gift — Sweet',
  'web-gift-sweet',
  'business',
  'Simple tapi aesthetic dan cute, dilengkapi animasi untuk membuat surprise terasa lebih spesial. Rp60.000. Password demo: 1234. Demo: https://natanday.netlify.app/',
  'Hadiah sederhana tetap harus terasa personal, bukan sekadar halaman statis.',
  'Desain cute yang ringan dengan animasi yang membuat momen terasa hangat.',
  'Menyusun visual sweet dan animasi yang mulus.',
  '{}', '', '', 'https://natanday.netlify.app/',
  'Live', null, false, 'private'
),
(
  'Web Gift — Flower Basic',
  'web-gift-flower-basic',
  'business',
  'Website bunga digital dengan animasi interaktif, desain estetik, musik favorit, dan surat personal. Rp50.000. Demo: https://chaptertwoo.netlify.app/',
  'Surat dan bunga digital terasa kaku kalau tanpa animasi.',
  'Bunga digital animatif dengan musik favorit dan surat personal.',
  'Membangun animasi bunga, integrasi audio, dan tata letak surat.',
  '{}', '', '', 'https://chaptertwoo.netlify.app/',
  'Live', null, false, 'private'
),
(
  'Web Gift — Simple',
  'web-gift-simple',
  'business',
  'Versi hemat dari paket hadiah: tetap lucu dan cocok untuk hadiah spesial. Rp40.000. Password demo: 2345. Demo: https://birthday4u.netlify.app/',
  'Hadiah dengan budget terbatas tetap bisa terasa personal.',
  'Paket paling ringkas yang tetap lucu dan layak dipakai sebagai hadiah.',
  'Membangun versi ringan dari konsep hadiah web.',
  '{}', '', '', 'https://birthday4u.netlify.app/',
  'Live', null, false, 'private'
),
(
  'Web Gift — Love Wall',
  'web-gift-love-wall',
  'business',
  'Website digital bertema cinta dengan animasi nama, foto favorit, dan lagu pilihan. Rp25.000. Demo: https://lailagendut.netlify.app/',
  'Momen cinta sering butuh sesuatu yang bisa dibuka dan diputar bersama.',
  'Dinding digital dengan animasi nama, galeri foto, dan pemutar lagu.',
  'Merancang wall cinta, animasi teks nama, dan integrasi pemutar musik.',
  '{}', '', '', 'https://lailagendut.netlify.app/',
  'Live', null, false, 'private'
),
(
  'Web Gift — Custom',
  'web-gift-custom',
  'business',
  'Paket custom: nama, foto, lagu, ucapan / letter, warna tema, password, dan request fitur lainnya. Harga menyesuaikan paket yang dipilih. Cocok untuk birthday, anniversary, girlfriend day, surprise, bestie / sahabat, dan special someone.',
  'Setiap occasion punya wish yang berbeda, paket standar tidak selalu cukup.',
  'Website hadiah yang dibangun dari nol mengikuti request: konten, tema, warna, password, dan fitur.',
  'Menentukan kebutuhan bersama klien lalu membangun situs sesuai request tersebut.',
  '{}', '', '', '',
  'Custom', null, false, 'private'
)
on conflict (slug) do nothing;
