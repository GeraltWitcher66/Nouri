# دکتر یوسف نوری — پیش‌نمایش استاتیک سایت (فاز ۱)

پیش‌نمایش طراحی سایت شخصی/پورتفولیو، آماده برای GitHub Pages و قابل انتقال یک‌به‌یک به Blade در Laravel.
بدون بک‌اند، بدون مرحله build، بدون کتابخانه خارجی.

Static design preview of Dr. Yousef Noori's personal site. No build step, no backend, no CDN libraries.

---

## ۱. ساختار فایل‌ها

```
index.html                 صفحه اصلی (هدر → هیرو → تخصص → درباره → مشتریان → نظر کارفرمایان → تماس → فوتر)
blog/index.html            فهرست مقالات + جستجو + فیلتر + صفحه‌بندی
blog/post.html?slug=...    مقاله تک (فهرست مطالب، اشتراک‌گذاری، مقالات مرتبط)
404.html                   صفحه خطا

assets/css/main.css        توکن‌ها، کامپوننت‌ها، ریسپانسیو
assets/js/theme.js         تم تیره/روشن + localStorage
assets/js/main.js          رندر JSON، منوی موبایل، مارکی، انیمیشن دست‌ها، پنل ?edit=1
assets/js/blog.js          فهرست و مقاله تک
assets/js/contact.js       فرم تماس + تأیید ایمیل (mock) + قرارداد API
assets/js/analytics.js     قلاب آمار بازدید و رویدادها (پیش‌فرض خاموش)
assets/css/admin.css       استایل پنل مدیریت

admin/login.html           ورود به پنل (طراحی)
admin/index.html           داشبورد: آمار، نمودار هفته، پیام‌های تازه
admin/posts.html           فهرست مقالات + فیلتر، جدول و صفحه‌بندی
admin/post-edit.html       ویرایشگر مقاله + انتشار، کاور، سئو
admin/content.html         حوزه‌های تخصصی، لوگوی مشتریان، دسته‌بندی‌ها
admin/messages.html        صندوق پیام با پنل خواندن
admin/settings.html        تنظیمات عمومی، تماس، شبکه‌های اجتماعی، آمار

assets/img/                تصاویر بهینه (webp + fallback)، لوگوها، کاورها، آیکون‌ها
assets/fonts/              وزیرمتن ۴۰۰/۵۰۰/۷۰۰/۹۰۰ (self-host)
data/*.json                تمام محتوای قابل ویرایش
sitemap.xml, robots.txt, site.webmanifest
```

تصاویر اصلی در پوشه `Content/` هستند، در `.gitignore` قرار دارند و سایت به آن‌ها ارجاع نمی‌دهد.

---

## ۲. پیش‌نمایش محلی

ماژول‌های ES نیاز به سرور استاتیک دارند (باز کردن فایل با `file://` کار نمی‌کند).

**پیشنهاد روی ویندوز (MIME درست):**

```bash
php -S 127.0.0.1:8000
```

یا افزونه Live Server در VS Code.

> نکته: `python -m http.server` در ویندوز فایل `.js` را با MIME نوع `text/plain` می‌فرستد و مرورگر ماژول‌ها را اجرا نمی‌کند. اگر از آن استفاده می‌کنید، سرور Node موجود در توضیح QA یا `php -S` بهتر است.

سپس باز کنید: `http://127.0.0.1:8000/`

- پنل پیش‌نمایش قابل ویرایش: `http://127.0.0.1:8000/?edit=1`
- مقاله نمونه: `http://127.0.0.1:8000/blog/post.html?slug=ai-regulation-framework`

---

## ۳. انتشار روی GitHub Pages

1. فایل‌ها را در ریشه ریپو push کنید (پوشه `Content/` push نمی‌شود).
2. در GitHub: **Settings → Pages**.
3. در **Source** گزینه **Deploy from a branch** را بزنید.
4. شاخه **main** و پوشه **/ (root)** را انتخاب و Save کنید.
5. آدرس نهایی: `https://<user>.github.io/<repo>/`

همه مسیرها نسبی هستند، بنابراین زیرمسیر ریپو مشکلی ایجاد نمی‌کند.
پیش از انتشار، دامنه نمونه `https://example.com` را در تگ‌های canonical، Open Graph و `sitemap.xml` جایگزین کنید.

---

## ۴. ویرایش محتوا (`data/*.json`)

| فایل | چه چیزی را عوض می‌کند | فیلدهای مهم |
|---|---|---|
| `site.json` | نام، عنوان، متن‌های هیرو، تگ‌های هیرو، پس‌زمینه هیرو و بخش پایین (تیره/روشن)، ایمیل، شبکه‌های اجتماعی | `name`, `title`, `hero.*`, `heroBg.dark/light`, `bottomBg.dark/light`, `contact.email`, `social[]` |
| `expertise.json` | چهار حوزه تخصصی | `title_fa`, `title_en`, `icon` (`chip`, `governance`, `chart`, `globe`), `url`, `sort_order` |
| `clients.json` | لوگوی مشتریان | `name`, `logo`, `url`, `sort_order` |
| `categories.json` | دسته‌بندی مقالات (= همان چهار حوزه) | `id`, `title_fa`, `title_en` |
| `posts.json` | مقالات | `slug`, `title`, `excerpt`, `category`, `tags[]`, `published_at` (میلادی ISO), `reading_time`, `cover`, `body` (HTML با `<h2>`) |

نکته: تاریخ‌ها میلادی ذخیره می‌شوند و در سایت با `Intl` به شمسی و ارقام فارسی نمایش داده می‌شوند. سال فوتر هم خودکار است.

ایمیل `info@example.com` جای‌نگهدار است و باید در `site.json` عوض شود.

### پنل پیش‌نمایش `?edit=1`
- سه گزینه برای پس‌زمینه هیرو: تصویر / نقشه / ساده
- سه گزینه برای پس‌زمینه بخش تماس و فوتر: دست‌ها / ساده / نقطه‌چین
- تغییر تم
- انتخاب‌ها فقط در `localStorage` ذخیره می‌شوند و در نمایش عادی سایت دیده نمی‌شوند.

---

## ۵. فرم تماس و کد آزمایشی

فرم سه مرحله دارد: تکمیل → تأیید ایمیل با کد ۶ رقمی → موفقیت.

- کد آزمایشی در پیش‌نمایش: **۱۲۳۴۵۶**
- دکمه «ارسال مجدد کد» با شمارش ۶۰ ثانیه
- ضد‌اسپم: فیلد مخفی honeypot، حداقل ۳ ثانیه حضور در فرم، غیرفعال شدن دکمه هنگام ارسال
- اعتبارسنجی فارسی: نام ≥۳ نویسه، ایمیل معتبر، موبایل ایران (اختیاری)، پیام ≥۲۰ نویسه با شمارنده

همه فراخوانی‌های شبکه در `assets/js/contact.js` داخل آداپتور `transport` هستند:

```js
transport.sendCode(data)      // preview: mock → Laravel: POST /contact/send-code
transport.verifyCode(email, code) // preview: mock → Laravel: POST /contact/verify
```

قرارداد JSON در ابتدای همان فایل کامنت شده است. برای اتصال واقعی فقط `transport.preview = false` شود.

---

## ۶. نقشه انتقال به Laravel

| فایل استاتیک | معادل Blade | داده |
|---|---|---|
| `index.html` — `<!-- partial:header -->` | `resources/views/partials/header.blade.php` | `$settings` |
| `<!-- partial:hero -->` | `partials/hero.blade.php` | `settings` |
| `<!-- partial:expertise -->` | `partials/expertise.blade.php` | `expertise` جدول |
| `<!-- partial:clients -->` | `partials/clients.blade.php` | `clients` جدول |
| `<!-- partial:contact -->` | `partials/contact.blade.php` + `ContactController` | — |
| `<!-- partial:footer -->` | `partials/footer.blade.php` | `$settings` |
| `blog/index.html` | `blog/index.blade.php` | `posts` + `categories` |
| `blog/post.html` | `blog/show.blade.php` (Route `/blog/{slug}`) | `posts` |
| `404.html` | `errors/404.blade.php` | — |

| JSON | جدول پیشنهادی |
|---|---|
| `data/site.json` | `settings` (کلید/مقدار یا ستون‌های نام‌دار) |
| `data/expertise.json` | `expertise` (`title_fa`, `title_en`, `icon`, `url`, `sort_order`) |
| `data/clients.json` | `clients` (`name`, `logo`, `url`, `sort_order`) |
| `data/categories.json` | `categories` (`id`/`slug`, `title_fa`, `title_en`) |
| `data/posts.json` | `posts` (`slug`, `title`, `excerpt`, `category_id`, `body`, `cover`, `published_at`, `reading_time`) + `tags` |

| Mock فعلی | مسیر لاراول |
|---|---|
| `transport.sendCode` | `POST /contact/send-code` → `ContactController@sendCode` |
| `transport.verifyCode` | `POST /contact/verify` → `ContactController@verify` |

**مهم برای SEO:** الان بخش‌های متصل به JSON با JS رندر می‌شوند. در Laravel همان مارک‌آپ را با Blade سمت سرور رندر کنید؛ اسکریپت‌های `main.js` و `blog.js` فقط برای تعامل باقی می‌مانند (جوی‌اس لازم نیست تگ‌های `<title>` و متا را بسازد). ساختار مارک‌آپ عمداً تغییر نمی‌کند.

---

## ۷. تفاوت‌ها با `noori-v14.html` (خلاصه تغییرات)

1. **هدر:** `var(--bg)ee` (CSS نامعتبر) با `--header-bg` معتبر (rgba) جایگزین شد؛ هدر چسبان واقعاً پس‌زمینه شیشه‌ای دارد.
2. **انتخاب متن:** `::selection` برای هر دو تم تعریف شد و برای `h1` گرادیانی `-webkit-text-fill-color` روی selection ست شد (در تم روشن متن انتخاب‌شده دیگر ناپیدا نیست).
3. **حوزه‌های تخصصی:** آیتم پنجم حذف شد، چهار ردیف با فاصله کمتر، بخش در یک viewport دسکتاپ جا می‌شود (۱۳۶۶×۷۶۸: ارتفاع ۷۰۰px با هدر ۶۸px).
4. **مشتریان:** شکل‌های متحرک و متن «به زودی» حذف شد؛ ۸ لوگوی SVG ساختگی واقع‌گرایانه در مارکی بی‌پایان (توقف با hover/focus و دکمه توقف). خاکستری/کم‌رنگ در حالت عادی، رنگی در hover/focus.
5. **ناوبری:** لینک‌ها اصلاح شد (حوزه‌ها، مشتریان، مقالات، تماس) + هایلایت با اسکرول + منوی همبرگری با drawer دسترس‌پذیر (Escape، focus trap، aria).
6. **پیل FA | EN:** tooltip «نسخه انگلیسی به‌زودی» + `aria-disabled`.
7. **تایپوگرافی:** `white-space: nowrap` حذف شد؛ همه اندازه‌ها `clamp()`؛ بدون اسکرول افقی در ۳۶۰/۷۶۸/۱۳۶۶/۱۹۲۰.
8. **مسیر تصاویر:** پوشه‌های با فاصله حذف شد؛ همه تصاویر در `assets/img/`، WebP + fallback.
9. **سال فوتر:** شمسی و خودکار با `Intl` و ارقام فارسی.
10. **فوتر:** لوگو + معرفی کوتاه + لینک‌های سریع + شبکه‌های اجتماعی + کپی‌رایت؛ پس‌زمینه از `bottomBg`.
11. **تگ‌های هیرو:** از روی دست‌ها به بالای صحنه منتقل شدند؛ در هیچ اندازه‌ای با دست‌ها یا متن هم‌پوشانی ندارند.
12. **فرم تماس:** mailto با فرایند تأیید ایمیل (کد ۶ رقمی، ارسال مجدد، ویرایش ایمیل، موفقیت) و ضد‌اسپم جایگزین شد.
13. **تم:** پیش‌فرض تیره، ذخیره در localStorage، اسکریپت inline قبل از paint (بدون پرش)، احترام به `prefers-reduced-motion`.
14. **دست‌های هیرو:** جدا شدن با اسکرول فقط روی `transform` و rAF؛ در موبایل و حالت کاهش حرکت ثابت.
15. **افزوده‌ها:** بلاگ کامل (۸ مقاله)، فهرست مطالب، اشتراک‌گذاری، مقالات مرتبط، ۴۰۴، robots، sitemap، manifest، JSON-LD، فونت self-host، پنل `?edit=1`.

---

## ۷.۵ آمار بازدید و رویدادها

`assets/js/analytics.js` یک قلاب آماده است و **پیش‌فرض خاموش** می‌ماند؛ تا وقتی `provider` و `siteId` خالی باشند، هیچ داده‌ای جایی فرستاده نمی‌شود. برای فعال کردن، فقط ابتدای همان فایل را پر کنید:

```js
const CONFIG = {
  provider: "plausible",   // یا "umami" یا "cloudflare"
  siteId: "your-domain.com",
  scriptHost: "",          // فقط برای Umami خودمیزبان
};
```

رویدادهای ثبت‌شده:

| رویداد | کجا |
|---|---|
| `cta_expertise`, `cta_contact`, `cta_about` | دکمه‌های فراخوان (با `data-track` در HTML) |
| `email_click` | لینک ایمیل در بخش تماس |
| `contact_error`, `contact_step1`, `contact_sent`, `contact_resend` | مسیر فرم تماس |
| `post_open` | باز شدن صفحه هر مقاله |

هر اسکریپت دیگر می‌تواند بدون import رویداد بفرستد:

```js
document.dispatchEvent(new CustomEvent("noori:track", {
  detail: { name: "my_event", props: { key: "value" } },
}));
```

برای دیدن رویدادها در کنسول بدون هیچ سرویس خارجی: `?analytics=1` را به آدرس اضافه کنید.

## ۷.۶ پنل مدیریت (فقط طراحی)

صفحه‌های `admin/` یک نمونه طراحی ایستا هستند: HTML و CSS، بدون جاوااسکریپت و بدون سرور.
- داده‌ها نمونه‌اند (همان مشتریان و مقالات ساختگی سایت).
- فرم ورود، ذخیره و انتشار کار نمی‌کند؛ نقطه اتصال در مرحله بعد است.
- `noindex` دارند و در `robots.txt` بسته شده‌اند.

## ۸. محدودیت‌های این مرحله

- فرم تماس فقط mock است؛ ایمیلی ارسال نمی‌شود.
- مقالات و حوزه‌ها با JS رندر می‌شوند (برای SEO نهایی در Blade سمت سرور رندر شوند).
- Lighthouse اجرا نشده است؛ وزن صفحه اصلی زیر ۱ مگابایت نگه داشته شده (نقشه ۱۰۹KB، تصاویر WebP، فونت مجموعاً ~۲۰۰KB).
- دامنه `example.com` جای‌نگهدار است.
- بخش «درباره من» و «نظر کارفرمایان» با داده تستی نوشته شده‌اند و باید با اطلاعات واقعی و اجازه کتبی افراد جایگزین شوند.
- آمار بازدید خاموش است تا حساب کارفرما ساخته شود.

فونت وزیرمتن با مجوز OFL ارائه می‌شود.
