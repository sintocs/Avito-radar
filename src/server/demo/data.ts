import { CITY_OPTIONS } from "../../lib/constants";
import type {
  Coordinates,
  Listing,
  RatingHistoryPoint,
  Seller,
  SellerReview,
} from "../../lib/types";

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

export interface DemoDataset {
  listings: Listing[];
  sellers: Seller[];
  reviews: SellerReview[];
}

/** Дата N дней назад; часы добавляем, чтобы отзывы одного дня не совпадали до миллисекунды. */
function isoDaysAgo(now: Date, days: number, hoursAgo = 0): string {
  return new Date(now.getTime() - days * DAY_MS - hoursAgo * HOUR_MS).toISOString();
}

function cityCoordinates(city: string, latOffset = 0, lngOffset = 0): Coordinates {
  const option = CITY_OPTIONS.find((item) => item.value === city);
  if (!option) throw new Error(`Неизвестный город демо-данных: ${city}`);
  return {
    lat: Math.round((option.lat + latOffset) * 10_000) / 10_000,
    lng: Math.round((option.lng + lngOffset) * 10_000) / 10_000,
  };
}

function avitoSearchUrl(title: string): string {
  return `https://www.avito.ru/all?q=${encodeURIComponent(title)}`;
}

function buildRatingHistory(now: Date, ratings: number[], counts: number[]): RatingHistoryPoint[] {
  const length = Math.min(ratings.length, counts.length);
  return Array.from({ length }, (_, index) => {
    const monthsAgo = length - 1 - index;
    const period = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
    return {
      period: period.toISOString(),
      rating: ratings[index],
      reviewsCount: counts[index],
    };
  });
}

/* ------------------------------------------------------------------ */
/* Отзывы                                                              */
/* ------------------------------------------------------------------ */

const AUTHORS = [
  "Анна К.",
  "Сергей М.",
  "Елена В.",
  "Павел Р.",
  "Ольга Т.",
  "Артём С.",
  "Ирина Л.",
  "Максим Ж.",
  "Татьяна Б.",
  "Роман Д.",
  "Юлия Н.",
  "Кирилл А.",
  "Надежда Ф.",
  "Виктор П.",
  "Софья Г.",
  "Андрей Ш.",
  "Мария О.",
  "Денис Х.",
  "Екатерина З.",
  "Николай У.",
  "Алина Ч.",
  "Григорий Э.",
  "Вера Я.",
  "Степан Ю.",
  "Полина И.",
  "Лев Щ.",
  "Дарья В.",
  "Тимур Ц.",
  "Ксения Н.",
  "Борис Р.",
];

const CLEAN_REVIEW_TEXTS = [
  "Купил смартфон, всё соответствует описанию. Продавец быстро ответил и показал устройство при встрече.",
  "Сделка прошла спокойно: проверили технику, продавец подробно рассказал про состояние.",
  "Товар в хорошем состоянии, как и было заявлено. Приятно, что продавец не торопил с решением.",
  "Получил ноутбук вовремя, упаковка надёжная. Продавец помог настроить и ответил на вопросы.",
  "Продавец честно предупредил о небольших потёртостях. За такую цену — отличный вариант.",
  "Долго выбирал и не пожалел: устройство полностью рабочее, договорились быстро.",
  "Приставка пришла в комплекте со всеми кабелями. Проверили на месте, всё работает.",
  "Отзывчивый продавец, спокойно ответил на все вопросы и показал чек.",
  "Наушники в отличном состоянии, звук чистый. Сделкой доволен.",
  "Всё прошло без сюрпризов. Продавец пунктуальный, товар соответствует фото.",
  "Была небольшая царапина на корпусе, продавец сразу её показал. Честный подход.",
  "Планшет работает отлично, батарея держит. Продавец помог перенести данные.",
  "Цена адекватная, состояние соответствует описанию. Рекомендую продавца.",
  "Созвонились, договорились о встрече в тот же день. Всё проверили, вопросов нет.",
  "Продавец спокойно отнёсся к проверке устройства, никаких проблем.",
  "Часы в хорошем состоянии, комплект полный. Спасибо за оперативность.",
  "Пылесос работает мощно, все насадки на месте. Продавец подробно всё показал.",
  "Велосипед после обслуживания, катается отлично. Продавец подсказал по настройке.",
  "Кофемашина в рабочем состоянии, сделали пару чашек при проверке.",
  "Фотоаппарат без нареканий, пробег затвора совпал с описанием.",
  "Купила в подарок, продавец помог выбрать и упаковал. Очень довольна.",
  "Общение вежливое, без давления. Товар забрал сам, всё честно.",
  "Небольшой торг был уместен, сошлись на разумной цене.",
  "Продавец заранее скинул дополнительные фото, при встрече всё совпало.",
  "Сделка заняла минут пятнадцать, проверили всё необходимое.",
  "Устройство выглядит лучше, чем на фото. Приятный сюрприз.",
  "Была задержка на десять минут, но продавец предупредил. В остальном всё хорошо.",
  "Помог с доставкой, упаковал технику в плёнку и коробку.",
  "Брал для ребёнка, продавец честно рассказал про все нюансы.",
  "Второй раз покупаю у этого продавца, качество стабильное.",
];

const NEUTRAL_REVIEW_TEXTS = [
  "Товар рабочий, но продавец опоздал на встречу. В остальном нормально.",
  "Состояние соответствует описанию, но упаковка была слабая.",
  "Долго отвечал на сообщения, сама техника в порядке.",
  "Пришлось торговаться, продавец был не очень настроен на диалог.",
];

const CRITICAL_REVIEW_TEXTS = [
  "Состояние хуже, чем на фото: несколько глубоких царапин. Цена не соответствовала описанию.",
  "Комплект оказался неполным — не было кабеля, который обещали. Пришлось докупать.",
  "Долго не отвечал, потом изменил цену перед встречей. Сделка не состоялась.",
  "Устройство работает, но продавец не предупредил о дефекте экрана.",
  "В целом нормально, но пришлось напоминать о встрече несколько раз.",
  "Продавец перестал выходить на связь после договорённости. Не рекомендую.",
];

const TEMPLATE_REVIEW_TEXTS = [
  "Отличный продавец! Всё быстро, рекомендую!",
  "Отличный продавец, всё быстро! Рекомендую!",
  "Отличный продавец! Всё быстро и качественно, рекомендую!",
  "Отличный продавец, рекомендую! Всё быстро и супер!",
  "Отличный продавец! Быстро, рекомендую, всё супер!",
];

interface ReviewSpec {
  rating: number;
  text: string;
  daysAgo: number;
  hoursAgo?: number;
  author: string;
  authorReviewsCount?: number;
  authorAccountAgeDays?: number;
  dealVerified?: boolean;
  productTitle?: string;
}

interface SpecsOptions {
  days: number[];
  ratings: number[];
  textOffset: number;
  authorOffset: number;
  products: string[];
  /** Каждый N-й автор — с 0–1 отзывом. */
  lowActivityEvery?: number;
  /** Каждый N-й автор — с аккаунтом младше месяца. */
  newAccountEvery?: number;
}

function specsFrom(options: SpecsOptions): ReviewSpec[] {
  return options.days.map((daysAgo, index) => {
    const rating = options.ratings[index] ?? 5;
    const textPool =
      rating <= 2 ? CRITICAL_REVIEW_TEXTS : rating === 3 ? NEUTRAL_REVIEW_TEXTS : CLEAN_REVIEW_TEXTS;
    const text = textPool[(index + options.textOffset) % textPool.length];
    const lowActivity = options.lowActivityEvery ? index % options.lowActivityEvery === 0 : false;
    const newAccount = options.newAccountEvery ? index % options.newAccountEvery === 0 : false;

    return {
      rating,
      text,
      daysAgo,
      hoursAgo: (index % 5) + 1,
      author: AUTHORS[(options.authorOffset + index) % AUTHORS.length],
      authorReviewsCount: lowActivity ? 1 : 4 + ((index * 7 + options.authorOffset) % 46),
      authorAccountAgeDays: newAccount ? 7 + ((index * 3) % 20) : 120 + ((index * 37 + options.authorOffset * 11) % 2400),
      dealVerified: index % 5 !== 0,
      productTitle: options.products[index % options.products.length],
    };
  });
}

function repeatRating(rating: number, count: number): number[] {
  return Array.from({ length: count }, () => rating);
}

function buildReviews(sellerId: string, specs: ReviewSpec[], now: Date): SellerReview[] {
  return specs.map((spec, index) => ({
    id: `${sellerId}-review-${String(index + 1).padStart(3, "0")}`,
    sellerId,
    authorName: spec.author,
    rating: spec.rating,
    text: spec.text,
    publishedAt: isoDaysAgo(now, spec.daysAgo, spec.hoursAgo ?? 1),
    authorReviewsCount: spec.authorReviewsCount,
    authorAccountAgeDays: spec.authorAccountAgeDays,
    dealVerified: spec.dealVerified,
    productTitle: spec.productTitle,
  }));
}

function buildOksanaReviews(now: Date): SellerReview[] {
  const days = [0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 6, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30];
  const specs: ReviewSpec[] = days.map((daysAgo, index) => ({
    rating: 5,
    text: TEMPLATE_REVIEW_TEXTS[index % TEMPLATE_REVIEW_TEXTS.length],
    daysAgo,
    hoursAgo: (index % 7) + 1,
    author: AUTHORS[(8 + index) % AUTHORS.length],
    authorReviewsCount: index % 6 === 0 ? 1 : 0,
    authorAccountAgeDays: 3 + ((index * 5) % 22),
    dealVerified: index % 4 === 0,
    productTitle: index % 2 === 0 ? "iPhone 13 128 ГБ" : "iPad Air 5 64 ГБ",
  }));
  return buildReviews("seller-oksana", specs, now);
}

function buildIvanReviews(now: Date): SellerReview[] {
  const days = [0, 1, 2, 4, 6, 12, 18, 25, 33, 42, 52, 63, 75, 88, 102, 120, 140, 165, 190, 220, 260, 310];
  const ratings = [
    ...repeatRating(5, 13),
    ...repeatRating(4, 4),
    ...repeatRating(3, 2),
    ...repeatRating(2, 2),
    ...repeatRating(1, 1),
  ];
  const specs = specsFrom({
    days,
    ratings,
    textOffset: 4,
    authorOffset: 3,
    products: ["AirPods Max", "iPhone 13", "iPhone 12"],
    lowActivityEvery: 2,
    newAccountEvery: 7,
  });

  // Первые шесть отзывов — шаблонные заготовки в пределах одной недели.
  for (let index = 0; index < 6; index += 1) {
    specs[index].text = TEMPLATE_REVIEW_TEXTS[index % TEMPLATE_REVIEW_TEXTS.length];
    specs[index].rating = 5;
  }
  // Два противоречия текста и оценки.
  specs[7] = { ...specs[7], rating: 5, text: "Всё понравилось, но продавец плохо упаковал товар." };
  specs[19] = { ...specs[19], rating: 2, text: "Отличный продавец, рекомендую, всё быстро." };

  return buildReviews("seller-ivan", specs, now);
}

/* ------------------------------------------------------------------ */
/* Объявления                                                           */
/* ------------------------------------------------------------------ */

const IPHONE13_DESCRIPTION =
  "Продаю iPhone 13 128 ГБ в отличном состоянии. Полностью рабочий, без сколов и царапин. Аккумулятор держит целый день, все функции проверены. Комплект: телефон, чехол и зарядный кабель. Покупал в официальном магазине, есть чек. Встреча в Москве, возможна проверка при получении. Торг возможен.";

const SUSPECT_IPHONE13_DESCRIPTION = `${IPHONE13_DESCRIPTION} Только сегодня, предоплата на карту, курьер, без встречи.`;

interface MacbookSeed {
  id: string;
  title: string;
  description: string;
  price: number;
  marketPrice: number;
  city: string;
  sellerId: string;
  condition: "good" | "like_new";
  delivery: "both" | "pickup";
  days: number;
  processor: string;
  memory: string;
  storage: string;
  battery: string;
  kit: string;
}

const EXTRA_MACBOOKS: MacbookSeed[] = [
  {
    id: "lst-macbook-air-m1-8-512-dmitry",
    title: "MacBook Air M1 13\" 8/512 ГБ",
    description:
      "MacBook Air M1 2020 года с 8 ГБ памяти и накопителем 512 ГБ. Ноутбук в состоянии как новый: использовался дома, на корпусе нет вмятин и заметных царапин. Аккумулятор 91%, циклов около 120. Клавиатура, тачпад и экран работают без нареканий. Продаю с зарядным устройством, коробкой и чеком; проверка при встрече в Москве, возможна доставка.",
    price: 48_000,
    marketPrice: 53_000,
    city: "Москва",
    sellerId: "seller-dmitry",
    condition: "like_new",
    delivery: "both",
    days: 9,
    processor: "Apple M1",
    memory: "8 ГБ",
    storage: "512 ГБ SSD",
    battery: "91%, 120 циклов",
    kit: "Ноутбук, зарядка, коробка, чек",
  },
  {
    id: "lst-macbook-air-m1-16-512-natalia",
    title: "MacBook Air M1 13\" 16/512 ГБ",
    description:
      "MacBook Air M1 13 дюймов, 16 ГБ ОЗУ и SSD 512 ГБ. Состояние хорошее: есть лёгкие потёртости на нижней крышке, дисплей без дефектов. Аккумулятор 87%, циклов примерно 210. Ноутбук не вскрывался и не ремонтировался, все порты исправны. В комплекте зарядка, кабель USB-C, чехол и оригинальная коробка. Проверка при встрече в Москве, отправка доставкой обсуждается.",
    price: 55_000,
    marketPrice: 60_000,
    city: "Москва",
    sellerId: "seller-natalia",
    condition: "good",
    delivery: "both",
    days: 17,
    processor: "Apple M1",
    memory: "16 ГБ",
    storage: "512 ГБ SSD",
    battery: "87%, 210 циклов",
    kit: "Ноутбук, зарядка, кабель USB-C, чехол, коробка",
  },
  {
    id: "lst-macbook-pro-13-m1-8-512-techno",
    title: "MacBook Pro 13 M1 8/512 ГБ",
    description:
      "MacBook Pro 13 на M1 в конфигурации 8/512 ГБ. Рабочий ноутбук с хорошим состоянием: на алюминии заметны следы эксплуатации, сколов и трещин нет. Аккумулятор 85%, циклов около 290, клавиатура и Touch Bar функционируют. Все порты проверены, ремонтов не было. Комплектация: устройство, оригинальная зарядка, кабель USB-C, документы. Доставка или самовывоз, осмотр при получении.",
    price: 59_000,
    marketPrice: 65_000,
    city: "Москва",
    sellerId: "seller-technomarket",
    condition: "good",
    delivery: "both",
    days: 22,
    processor: "Apple M1",
    memory: "8 ГБ",
    storage: "512 ГБ SSD",
    battery: "85%, 290 циклов",
    kit: "Ноутбук, зарядка, кабель USB-C, документы",
  },
  {
    id: "lst-macbook-air-m1-16-512-ivan",
    title: "MacBook Air M1 13\" 16/512 ГБ",
    description:
      "MacBook Air M1 13 дюймов, 16 ГБ памяти и 512 ГБ SSD. Состояние хорошее, корпус с мелкими потёртостями, экран чистый, без засветов. Батарея 86%, циклов около 240, держит несколько часов. Ноутбук использовался для учёбы, без ремонтов, все функции работают. В комплекте зарядное устройство и кабель. Самовывоз в Санкт-Петербурге, покажу работу и помогу с настройкой.",
    price: 52_000,
    marketPrice: 58_000,
    city: "Санкт-Петербург",
    sellerId: "seller-ivan",
    condition: "good",
    delivery: "pickup",
    days: 13,
    processor: "Apple M1",
    memory: "16 ГБ",
    storage: "512 ГБ SSD",
    battery: "86%, 240 циклов",
    kit: "Ноутбук, зарядка, кабель USB-C",
  },
  {
    id: "lst-macbook-air-m2-8-512-dmitry",
    title: "MacBook Air M2 13\" 8/512 ГБ",
    description:
      "MacBook Air M2 13 дюймов, 8 ГБ ОЗУ и 512 ГБ накопитель. Ноутбук в хорошем состоянии: на крышке есть пара мелких потёртостей, углы целые. Аккумулятор 90%, циклов примерно 150, экран Liquid Retina без царапин. Клавиатура и динамики работают отлично, ремонтов не было. Комплект: зарядка MagSafe, кабель, чехол, коробка. Проверка в Москве, возможна отправка доставкой.",
    price: 82_000,
    marketPrice: 90_000,
    city: "Москва",
    sellerId: "seller-dmitry",
    condition: "good",
    delivery: "both",
    days: 7,
    processor: "Apple M2",
    memory: "8 ГБ",
    storage: "512 ГБ SSD",
    battery: "90%, 150 циклов",
    kit: "Ноутбук, зарядка MagSafe, кабель, чехол, коробка",
  },
  {
    id: "lst-macbook-air-m2-16-512-natalia",
    title: "MacBook Air M2 13\" 16/512 ГБ",
    description:
      "MacBook Air M2 с 16 ГБ памяти и SSD 512 ГБ, состояние как новое. Использовался несколько месяцев в чехле, корпус без сколов и вмятин. Аккумулятор 96%, циклов менее 60, экран и клавиатура в идеальном виде. Все порты и камера проверены. В комплекте ноутбук, зарядное устройство MagSafe, коробка и документы. Встреча в Москве, проверка при получении, доставка по договорённости.",
    price: 94_000,
    marketPrice: 102_000,
    city: "Москва",
    sellerId: "seller-natalia",
    condition: "like_new",
    delivery: "both",
    days: 4,
    processor: "Apple M2",
    memory: "16 ГБ",
    storage: "512 ГБ SSD",
    battery: "96%, 58 циклов",
    kit: "Ноутбук, зарядка MagSafe, коробка, документы",
  },
  {
    id: "lst-macbook-air-15-m2-techno",
    title: "MacBook Air 15 M2 8/256 ГБ",
    description:
      "MacBook Air 15 с чипом M2, 8 ГБ ОЗУ и 256 ГБ SSD. Состояние хорошее: на корпусе есть лёгкие следы, дисплей 15 дюймов без повреждений. Аккумулятор 88%, циклов около 170. Ноутбук подходит для работы с документами и графикой, все порты исправны. Комплектация: устройство, зарядка, кабель, оригинальная коробка. Возможна проверка при встрече или доставка по Москве.",
    price: 74_000,
    marketPrice: 80_000,
    city: "Москва",
    sellerId: "seller-technomarket",
    condition: "good",
    delivery: "both",
    days: 11,
    processor: "Apple M2",
    memory: "8 ГБ",
    storage: "256 ГБ SSD",
    battery: "88%, 170 циклов",
    kit: "Ноутбук, зарядка, кабель, коробка",
  },
  {
    id: "lst-macbook-pro-14-m2-16-512-dmitry",
    title: "MacBook Pro 14 M2 Pro 16/512 ГБ",
    description:
      "MacBook Pro 14 на M2 Pro, 16 ГБ памяти, SSD 512 ГБ. Состояние хорошее, на нижней панели есть потёртости, экран без засветов и царапин. Аккумулятор 87%, циклов около 220, клавиатура и порты проверены. Ноутбук не ремонтировался, работает тихо. В комплекте зарядка MagSafe, кабель и чехол. Проверка при встрече в Москве, возможна доставка после согласования.",
    price: 126_000,
    marketPrice: 136_000,
    city: "Москва",
    sellerId: "seller-dmitry",
    condition: "good",
    delivery: "both",
    days: 15,
    processor: "Apple M2 Pro",
    memory: "16 ГБ",
    storage: "512 ГБ SSD",
    battery: "87%, 220 циклов",
    kit: "Ноутбук, зарядка MagSafe, кабель, чехол",
  },
  {
    id: "lst-macbook-pro-16-m2-max-techno",
    title: "MacBook Pro 16 M2 Max 32/1 ТБ",
    description:
      "MacBook Pro 16 дюймов с M2 Max, 32 ГБ ОЗУ и SSD на 1 ТБ. Состояние хорошее: корпус с небольшими потёртостями, сколов нет, экран без дефектов. Аккумулятор 84%, циклов около 310. Производительности хватает для монтажа и 3D, все порты работают. В комплект входят зарядное устройство, кабель и документы. Самовывоз или доставка, проверка при встрече.",
    price: 169_000,
    marketPrice: 184_000,
    city: "Москва",
    sellerId: "seller-technomarket",
    condition: "good",
    delivery: "both",
    days: 19,
    processor: "Apple M2 Max",
    memory: "32 ГБ",
    storage: "1 ТБ SSD",
    battery: "84%, 310 циклов",
    kit: "Ноутбук, зарядка, кабель, документы",
  },
  {
    id: "lst-macbook-air-m3-8-512-dmitry",
    title: "MacBook Air M3 13\" 8/512 ГБ",
    description:
      "MacBook Air M3 13 дюймов, 8/512 ГБ. Состояние как новое: использовался пару месяцев, корпус и экран без следов. Аккумулятор 98%, циклов менее 30. Клавиатура, тачпад и камера работают штатно, ноутбук не ремонтировался. Комплект: оригинальная зарядка, кабель, коробка, документы и чек. Встреча в Москве, возможна доставка; проверка всех функций при получении.",
    price: 96_000,
    marketPrice: 104_000,
    city: "Москва",
    sellerId: "seller-dmitry",
    condition: "like_new",
    delivery: "both",
    days: 6,
    processor: "Apple M3",
    memory: "8 ГБ",
    storage: "512 ГБ SSD",
    battery: "98%, 28 циклов",
    kit: "Ноутбук, зарядка, кабель, коробка, документы, чек",
  },
  {
    id: "lst-macbook-air-m3-16-512-natalia",
    title: "MacBook Air M3 13\" 16/512 ГБ",
    description:
      "MacBook Air M3 с 16 ГБ памяти и накопителем 512 ГБ. Ноутбук в идеальном состоянии, использовался в офисе, на корпусе нет царапин. Аккумулятор 97%, циклов около 40, экран чистый. Все порты, динамики и веб-камера проверены. В комплекте зарядное устройство, кабель, коробка и документы. Проверка при встрече в Москве, доставка возможна после согласования времени.",
    price: 108_000,
    marketPrice: 116_000,
    city: "Москва",
    sellerId: "seller-natalia",
    condition: "like_new",
    delivery: "both",
    days: 3,
    processor: "Apple M3",
    memory: "16 ГБ",
    storage: "512 ГБ SSD",
    battery: "97%, 40 циклов",
    kit: "Ноутбук, зарядка, кабель, коробка, документы",
  },
  {
    id: "lst-macbook-air-15-m3-techno",
    title: "MacBook Air 15 M3 8/256 ГБ",
    description:
      "MacBook Air 15 на чипе M3, 8 ГБ ОЗУ, 256 ГБ SSD. Состояние отличное, следов использования почти нет, экран 15 дюймов без царапин. Аккумулятор 95%, циклов примерно 70. Подходит для учёбы, офисных задач и лёгкого монтажа. Комплектация полная: зарядка, кабель, коробка, документы. Возможна проверка при встрече в Москве или отправка доставкой.",
    price: 92_000,
    marketPrice: 99_000,
    city: "Москва",
    sellerId: "seller-technomarket",
    condition: "like_new",
    delivery: "both",
    days: 8,
    processor: "Apple M3",
    memory: "8 ГБ",
    storage: "256 ГБ SSD",
    battery: "95%, 70 циклов",
    kit: "Ноутбук, зарядка, кабель, коробка, документы",
  },
  {
    id: "lst-macbook-pro-14-m3-8-512-dmitry",
    title: "MacBook Pro 14 M3 8/512 ГБ",
    description:
      "MacBook Pro 14 с процессором M3, 8 ГБ памяти и 512 ГБ SSD. Состояние хорошее: на корпусе есть небольшие потёртости, экран без повреждений. Аккумулятор 89%, циклов около 160. Ноутбук использовался для разработки, все порты и клавиатура работают. В комплекте зарядка MagSafe, кабель и чехол. Проверка при встрече в Москве, возможна доставка.",
    price: 132_000,
    marketPrice: 142_000,
    city: "Москва",
    sellerId: "seller-dmitry",
    condition: "good",
    delivery: "both",
    days: 14,
    processor: "Apple M3",
    memory: "8 ГБ",
    storage: "512 ГБ SSD",
    battery: "89%, 160 циклов",
    kit: "Ноутбук, зарядка MagSafe, кабель, чехол",
  },
  {
    id: "lst-macbook-pro-14-m3-pro-18-1tb-natalia",
    title: "MacBook Pro 14 M3 Pro 18/1 ТБ",
    description:
      "MacBook Pro 14 M3 Pro, 18 ГБ ОЗУ, накопитель 1 ТБ. Состояние как новое: использовался бережно, корпус без вмятин, экран без царапин. Аккумулятор 97%, циклов около 45. Клавиатура, порты и камера проверены, ремонтов не было. Комплект: ноутбук, зарядное устройство, кабель, коробка, документы. Встреча в Москве, проверка при получении, доставка по договорённости.",
    price: 172_000,
    marketPrice: 184_000,
    city: "Москва",
    sellerId: "seller-natalia",
    condition: "like_new",
    delivery: "both",
    days: 5,
    processor: "Apple M3 Pro",
    memory: "18 ГБ",
    storage: "1 ТБ SSD",
    battery: "97%, 45 циклов",
    kit: "Ноутбук, зарядка, кабель, коробка, документы",
  },
  {
    id: "lst-macbook-pro-16-m3-max-techno",
    title: "MacBook Pro 16 M3 Max 36/1 ТБ",
    description:
      "MacBook Pro 16 с M3 Max, 36 ГБ памяти и SSD 1 ТБ. Состояние хорошее, на алюминии есть следы эксплуатации, сколов нет. Аккумулятор 86%, циклов примерно 230. Экран 16 дюймов без дефектов, все порты и клавиатура исправны. В комплекте зарядное устройство, кабель и документы. Самовывоз в Москве, проверка на месте, доставка не предусмотрена.",
    price: 229_000,
    marketPrice: 245_000,
    city: "Москва",
    sellerId: "seller-technomarket",
    condition: "good",
    delivery: "pickup",
    days: 12,
    processor: "Apple M3 Max",
    memory: "36 ГБ",
    storage: "1 ТБ SSD",
    battery: "86%, 230 циклов",
    kit: "Ноутбук, зарядка, кабель, документы",
  },
  {
    id: "lst-macbook-air-m4-16-512-dmitry",
    title: "MacBook Air M4 13\" 16/512 ГБ",
    description:
      "MacBook Air M4 13 дюймов, 16 ГБ ОЗУ и 512 ГБ SSD. Ноутбук в состоянии как новый, использовался несколько дней, следов на корпусе нет. Аккумулятор 99%, циклов менее 10, экран и клавиатура в идеале. Все порты и камера проверены. Комплект: зарядка, кабель, коробка, документы, чек. Встреча в Москве, проверка при получении, возможна доставка.",
    price: 116_000,
    marketPrice: 124_000,
    city: "Москва",
    sellerId: "seller-dmitry",
    condition: "like_new",
    delivery: "both",
    days: 2,
    processor: "Apple M4",
    memory: "16 ГБ",
    storage: "512 ГБ SSD",
    battery: "99%, 9 циклов",
    kit: "Ноутбук, зарядка, кабель, коробка, документы, чек",
  },
  {
    id: "lst-macbook-air-m4-24-512-natalia",
    title: "MacBook Air M4 13\" 24/512 ГБ",
    description:
      "MacBook Air M4 с 24 ГБ памяти и накопителем 512 ГБ. Состояние отличное: ноутбук почти не использовался, корпус чистый, без царапин и вмятин. Аккумулятор 98%, циклов около 15. Экран, динамики и веб-камера работают штатно. В комплекте оригинальная зарядка, кабель, коробка и документы. Проверка при встрече в Москве, отправка доставкой обсуждается.",
    price: 129_000,
    marketPrice: 138_000,
    city: "Москва",
    sellerId: "seller-natalia",
    condition: "like_new",
    delivery: "both",
    days: 1,
    processor: "Apple M4",
    memory: "24 ГБ",
    storage: "512 ГБ SSD",
    battery: "98%, 15 циклов",
    kit: "Ноутбук, зарядка, кабель, коробка, документы",
  },
  {
    id: "lst-macbook-air-15-m4-techno",
    title: "MacBook Air 15 M4 16/512 ГБ",
    description:
      "MacBook Air 15 на M4, 16 ГБ ОЗУ, 512 ГБ SSD. Состояние как новое, использовался в чехле, на корпусе нет следов. Аккумулятор 97%, циклов примерно 35. Большой экран 15 дюймов удобен для работы, клавиатура и порты проверены. Комплектация: зарядное устройство, кабель, коробка, документы. Проверка при встрече в Москве или доставка по согласованию.",
    price: 128_000,
    marketPrice: 136_000,
    city: "Москва",
    sellerId: "seller-technomarket",
    condition: "like_new",
    delivery: "both",
    days: 4,
    processor: "Apple M4",
    memory: "16 ГБ",
    storage: "512 ГБ SSD",
    battery: "97%, 35 циклов",
    kit: "Ноутбук, зарядка, кабель, коробка, документы",
  },
  {
    id: "lst-macbook-pro-14-m4-16-512-dmitry",
    title: "MacBook Pro 14 M4 16/512 ГБ",
    description:
      "MacBook Pro 14 с чипом M4, 16 ГБ памяти и 512 ГБ накопитель. Состояние хорошее, на крышке есть мелкие потёртости, экран без царапин. Аккумулятор 91%, циклов около 130. Ноутбук использовался для монтажа, все порты и клавиатура работают. В комплекте зарядка, кабель, чехол и коробка. Встреча в Москве, возможна проверка и доставка.",
    price: 162_000,
    marketPrice: 172_000,
    city: "Москва",
    sellerId: "seller-dmitry",
    condition: "good",
    delivery: "both",
    days: 9,
    processor: "Apple M4",
    memory: "16 ГБ",
    storage: "512 ГБ SSD",
    battery: "91%, 130 циклов",
    kit: "Ноутбук, зарядка, кабель, чехол, коробка",
  },
  {
    id: "lst-macbook-pro-14-m4-pro-24-1tb-natalia",
    title: "MacBook Pro 14 M4 Pro 24/1 ТБ",
    description:
      "MacBook Pro 14 M4 Pro, 24 ГБ ОЗУ и SSD 1 ТБ. Состояние как новое, использовался несколько недель, корпус и экран без следов. Аккумулятор 98%, циклов менее 25, клавиатура и порты проверены. Подходит для тяжёлых задач и монтажа. Комплект: ноутбук, зарядное устройство, кабель, коробка, документы, чек. Проверка в Москве, возможна доставка.",
    price: 218_000,
    marketPrice: 232_000,
    city: "Москва",
    sellerId: "seller-natalia",
    condition: "like_new",
    delivery: "both",
    days: 3,
    processor: "Apple M4 Pro",
    memory: "24 ГБ",
    storage: "1 ТБ SSD",
    battery: "98%, 24 цикла",
    kit: "Ноутбук, зарядка, кабель, коробка, документы, чек",
  },
  {
    id: "lst-macbook-pro-16-m4-max-48-2tb-techno",
    title: "MacBook Pro 16 M4 Max 48/2 ТБ",
    description:
      "MacBook Pro 16 на M4 Max, 48 ГБ памяти и накопитель 2 ТБ. Состояние отличное: ноутбук использовался в студии, без ремонта и вмятин. Аккумулятор 97%, циклов около 60. Экран 16 дюймов без царапин, все порты и клавиатура работают. В комплекте оригинальная зарядка, кабель, коробка и документы. Самовывоз в Москве, проверка при встрече обязательна.",
    price: 325_000,
    marketPrice: 345_000,
    city: "Москва",
    sellerId: "seller-technomarket",
    condition: "like_new",
    delivery: "pickup",
    days: 7,
    processor: "Apple M4 Max",
    memory: "48 ГБ",
    storage: "2 ТБ SSD",
    battery: "97%, 60 циклов",
    kit: "Ноутбук, зарядка, кабель, коробка, документы",
  },
  {
    id: "lst-macbook-pro-14-m5-24-512-natalia",
    title: "MacBook Pro 14 M5 24/512 ГБ",
    description:
      "MacBook Pro 14 с новым чипом M5, 24 ГБ памяти и SSD 512 ГБ. Состояние как новое, использовался один день, на корпусе нет следов. Аккумулятор 100%, циклов менее 5. Экран, клавиатура и все порты проверены. В комплекте зарядное устройство, кабель, коробка, документы и чек. Встреча в Москве, проверка при получении, доставка по согласованию.",
    price: 229_000,
    marketPrice: 242_000,
    city: "Москва",
    sellerId: "seller-natalia",
    condition: "like_new",
    delivery: "both",
    days: 1,
    processor: "Apple M5",
    memory: "24 ГБ",
    storage: "512 ГБ SSD",
    battery: "100%, 4 цикла",
    kit: "Ноутбук, зарядка, кабель, коробка, документы, чек",
  },
  {
    id: "lst-macbook-pro-14-m5-32-1tb-techno",
    title: "MacBook Pro 14 M5 32/1 ТБ",
    description:
      "MacBook Pro 14 на M5, 32 ГБ ОЗУ, накопитель 1 ТБ. Ноутбук в идеальном состоянии, использовался пару дней, корпус без царапин. Аккумулятор 99%, циклов около 8, экран и клавиатура без дефектов. Все порты и камера работают. Комплектация: зарядка, кабель, оригинальная коробка, документы и чек. Проверка при встрече в Москве, возможна доставка.",
    price: 268_000,
    marketPrice: 282_000,
    city: "Москва",
    sellerId: "seller-technomarket",
    condition: "like_new",
    delivery: "both",
    days: 2,
    processor: "Apple M5",
    memory: "32 ГБ",
    storage: "1 ТБ SSD",
    battery: "99%, 8 циклов",
    kit: "Ноутбук, зарядка, кабель, коробка, документы, чек",
  },
  {
    id: "lst-macbook-pro-16-m5-max-48-2tb-dmitry",
    title: "MacBook Pro 16 M5 Max 48/2 ТБ",
    description:
      "MacBook Pro 16 M5 Max с 48 ГБ ОЗУ и SSD 2 ТБ. Состояние как новое: ноутбук распакован, но почти не использовался, следов нет. Аккумулятор 100%, циклов менее 5, экран 16 дюймов без царапин. Клавиатура, порты и камера проверены. Комплект: зарядное устройство, кабель, коробка, документы, чек. Самовывоз в Москве, оплата после осмотра и проверки.",
    price: 352_000,
    marketPrice: 370_000,
    city: "Москва",
    sellerId: "seller-dmitry",
    condition: "like_new",
    delivery: "pickup",
    days: 0,
    processor: "Apple M5 Max",
    memory: "48 ГБ",
    storage: "2 ТБ SSD",
    battery: "100%, 4 цикла",
    kit: "Ноутбук, зарядка, кабель, коробка, документы, чек",
  },
  {
    id: "lst-macbook-pro-14-m5-32-1tb-oksana",
    title: "MacBook Pro 14 M5 32/1 ТБ",
    description:
      "MacBook Pro 14 на чипе M5, 32 ГБ памяти и 1 ТБ SSD. Состояние как новое, использовался несколько дней, корпус и экран чистые. Аккумулятор 99%, циклов около 12. Все порты, клавиатура и камера работают исправно. Комплект: ноутбук, зарядка, кабель, коробка, документы. Проверка при встрече в Казани, отправка доставкой возможна.",
    price: 249_000,
    marketPrice: 282_000,
    city: "Казань",
    sellerId: "seller-oksana",
    condition: "like_new",
    delivery: "both",
    days: 6,
    processor: "Apple M5",
    memory: "32 ГБ",
    storage: "1 ТБ SSD",
    battery: "99%, 12 циклов",
    kit: "Ноутбук, зарядка, кабель, коробка, документы",
  },
];

function buildExtraMacbook(seed: MacbookSeed, now: Date, index: number): Listing {
  const isAir = seed.title.includes("Air");
  const stateLabel = seed.condition === "like_new" ? "Как новое" : "Хорошее";
  return {
    id: seed.id,
    title: seed.title,
    description: seed.description,
    price: seed.price,
    city: seed.city,
    coordinates: cityCoordinates(
      seed.city,
      ((index % 5) - 2) * 0.006,
      (((index * 3) % 7) - 3) * 0.005,
    ),
    publishedAt: isoDaysAgo(now, seed.days, ((index * 5) % 9) + 1),
    condition: seed.condition,
    category: "laptops",
    delivery: seed.delivery,
    images: [isAir ? "/demo/macbook-air.svg" : "/demo/macbook-pro.svg"],
    imageLabels: ["macbook", "laptop"],
    url: avitoSearchUrl(seed.title),
    sellerId: seed.sellerId,
    characteristics: [
      { label: "Процессор", value: seed.processor },
      { label: "Память", value: seed.memory },
      { label: "Накопитель", value: seed.storage },
      { label: "Состояние", value: stateLabel },
      { label: "Аккумулятор", value: seed.battery },
      { label: "Комплектация", value: seed.kit },
    ],
    viewsCount: 320 + ((index * 97) % 1150),
    source: "demo",
    marketPrice: seed.marketPrice,
  };
}

function buildListings(now: Date): Listing[] {
  return [
    {
      id: "lst-iphone13-suspect",
      title: "iPhone 13 128 ГБ, срочно",
      description: SUSPECT_IPHONE13_DESCRIPTION,
      price: 27_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", -0.018, 0.012),
      publishedAt: isoDaysAgo(now, 0, 2),
      condition: "used",
      category: "smartphones",
      delivery: "delivery",
      images: [],
      imageLabels: [],
      url: avitoSearchUrl("iPhone 13 128 ГБ"),
      sellerId: "seller-ivan",
      characteristics: [
        { label: "Память", value: "128 ГБ" },
        { label: "Цвет", value: "Чёрный" },
      ],
      viewsCount: 1840,
      source: "demo",
      marketPrice: 44_000,
    },
    {
      id: "lst-iphone13-clean",
      title: "iPhone 13 128 ГБ, как новый",
      description: IPHONE13_DESCRIPTION,
      price: 42_500,
      city: "Москва",
      coordinates: cityCoordinates("Москва", 0.011, 0.008),
      publishedAt: isoDaysAgo(now, 1, 3),
      condition: "good",
      category: "smartphones",
      delivery: "both",
      images: ["/demo/iphone-13.svg"],
      imageLabels: ["iphone", "smartphone"],
      url: avitoSearchUrl("iPhone 13 128 ГБ"),
      sellerId: "seller-dmitry",
      characteristics: [
        { label: "Память", value: "128 ГБ" },
        { label: "Состояние", value: "Хорошее, без сколов" },
        { label: "Аккумулятор", value: "87%" },
        { label: "Комплектация", value: "Телефон, чехол, кабель, чек" },
      ],
      viewsCount: 412,
      source: "demo",
      marketPrice: 44_000,
    },
    {
      id: "lst-iphone13-oksana",
      title: "iPhone 13 128 ГБ, хорошее состояние",
      description:
        "iPhone 13 128 ГБ в хорошем состоянии. Корпус без сколов, на экране есть пара микроцарапин, которые видны только под углом. Аккумулятор 85%, все функции работают, Face ID и камеры проверены. Комплект: телефон, чехол, кабель. Возможна проверка при встрече, отправлю доставкой.",
      price: 41_000,
      city: "Казань",
      coordinates: cityCoordinates("Казань", 0.009, -0.007),
      publishedAt: isoDaysAgo(now, 4, 2),
      condition: "good",
      category: "smartphones",
      delivery: "both",
      images: ["/demo/iphone-13.svg"],
      imageLabels: ["iphone", "smartphone"],
      url: avitoSearchUrl("iPhone 13 128 ГБ"),
      sellerId: "seller-oksana",
      characteristics: [
        { label: "Память", value: "128 ГБ" },
        { label: "Состояние", value: "Хорошее, без сколов" },
        { label: "Аккумулятор", value: "85%" },
        { label: "Комплектация", value: "Телефон, чехол, кабель" },
      ],
      viewsCount: 604,
      source: "demo",
      marketPrice: 44_000,
    },
    {
      id: "lst-iphone13-natalia",
      title: "iPhone 13 256 ГБ, как новый",
      description:
        "iPhone 13 256 ГБ, состояние как новое. Память 256 ГБ, аккумулятор 91%, циклов около 120. Использовался аккуратно, без ремонта и вмятин, на корпусе нет следов. Комплект: телефон, оригинальная коробка, кабель, чек. Самовывоз или доставка, проверка при встрече.",
      price: 44_900,
      city: "Санкт-Петербург",
      coordinates: cityCoordinates("Санкт-Петербург", 0.007, 0.006),
      publishedAt: isoDaysAgo(now, 2, 4),
      condition: "like_new",
      category: "smartphones",
      delivery: "both",
      images: ["/demo/iphone-13.svg"],
      imageLabels: ["iphone", "smartphone"],
      url: avitoSearchUrl("iPhone 13 256 ГБ"),
      sellerId: "seller-natalia",
      characteristics: [
        { label: "Память", value: "256 ГБ" },
        { label: "Состояние", value: "Как новое" },
        { label: "Аккумулятор", value: "91%, 118 циклов" },
        { label: "Комплектация", value: "Телефон, коробка, кабель, чек" },
      ],
      viewsCount: 486,
      source: "demo",
      marketPrice: 52_000,
    },
    {
      id: "lst-iphone13-techno",
      title: "iPhone 13 128 ГБ, полный комплект",
      description:
        "iPhone 13 128 ГБ, как новый, куплен в прошлом году. Состояние отличное, аккумулятор 94%, все функции работают. Полный комплект: коробка, кабель, документы, защитное стекло. Проверка при встрече, самовывоз из Москвы. Доставкой не отправляю.",
      price: 39_900,
      city: "Москва",
      coordinates: cityCoordinates("Москва", -0.014, 0.019),
      publishedAt: isoDaysAgo(now, 3, 5),
      condition: "like_new",
      category: "smartphones",
      delivery: "pickup",
      images: ["/demo/iphone-13.svg"],
      imageLabels: ["iphone", "smartphone"],
      url: avitoSearchUrl("iPhone 13 128 ГБ"),
      sellerId: "seller-technomarket",
      characteristics: [
        { label: "Память", value: "128 ГБ" },
        { label: "Состояние", value: "Как новое" },
        { label: "Аккумулятор", value: "94%" },
        { label: "Комплектация", value: "Коробка, кабель, документы, стекло" },
      ],
      viewsCount: 712,
      source: "demo",
      marketPrice: 44_000,
    },
    {
      id: "lst-iphone13-pro-dmitry",
      title: "iPhone 13 Pro 128 ГБ",
      description:
        "iPhone 13 Pro 128 ГБ в отличном состоянии. Память 128 ГБ, аккумулятор 89%, циклов около 210. Корпус без сколов, экран без царапин, камеры и Face ID работают. Комплект: телефон, коробка, кабель, чек. Проверка при встрече, возможна доставка.",
      price: 49_900,
      city: "Москва",
      coordinates: cityCoordinates("Москва", 0.013, -0.011),
      publishedAt: isoDaysAgo(now, 5, 3),
      condition: "like_new",
      category: "smartphones",
      delivery: "both",
      images: ["/demo/iphone-13-pro.svg"],
      imageLabels: ["iphone", "smartphone"],
      url: avitoSearchUrl("iPhone 13 Pro 128 ГБ"),
      sellerId: "seller-dmitry",
      characteristics: [
        { label: "Память", value: "128 ГБ" },
        { label: "Состояние", value: "Отличное" },
        { label: "Аккумулятор", value: "89%, 210 циклов" },
        { label: "Комплектация", value: "Телефон, коробка, кабель, чек" },
      ],
      viewsCount: 583,
      source: "demo",
      marketPrice: 55_000,
    },
    {
      id: "lst-iphone14-techno",
      title: "iPhone 14 128 ГБ",
      description:
        "iPhone 14 128 ГБ в идеальном состоянии, использовался в чехле и с защитным стеклом. Аккумулятор 92%, полный комплект: коробка, кабель, документы. На корпусе нет следов, все функции работают. Проверка при встрече, возможна доставка. Отвечу быстро.",
      price: 52_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", 0.021, -0.014),
      publishedAt: isoDaysAgo(now, 2, 5),
      condition: "like_new",
      category: "smartphones",
      delivery: "both",
      images: ["/demo/iphone-14.svg"],
      imageLabels: ["iphone", "smartphone"],
      url: avitoSearchUrl("iPhone 14 128 ГБ"),
      sellerId: "seller-technomarket",
      characteristics: [
        { label: "Память", value: "128 ГБ" },
        { label: "Состояние", value: "Как новое" },
        { label: "Аккумулятор", value: "92%" },
        { label: "Комплектация", value: "Коробка, кабель, документы" },
      ],
      viewsCount: 356,
      source: "demo",
      marketPrice: 55_000,
    },
    {
      id: "lst-iphone12-marina",
      title: "iPhone 12 128 ГБ",
      description:
        "iPhone 12 128 ГБ, честно о состоянии: на экране есть микроцарапина, на углу корпуса небольшой скол. Аккумулятор 79%, держит до вечера при умеренном использовании. Все функции работают, Face ID и камеры без нареканий. Комплект: телефон и кабель. Готова показать при встрече, отправлю доставкой.",
      price: 26_500,
      city: "Химки",
      coordinates: cityCoordinates("Химки", 0.004, -0.006),
      publishedAt: isoDaysAgo(now, 3, 4),
      condition: "good",
      category: "smartphones",
      delivery: "pickup",
      images: ["/demo/iphone-13.svg"],
      imageLabels: ["iphone", "smartphone"],
      url: avitoSearchUrl("iPhone 12 128 ГБ"),
      sellerId: "seller-marina",
      characteristics: [
        { label: "Память", value: "128 ГБ" },
        { label: "Состояние", value: "Хорошее, есть микроцарапина" },
        { label: "Аккумулятор", value: "79%" },
        { label: "Комплектация", value: "Телефон, кабель" },
      ],
      viewsCount: 224,
      source: "demo",
      marketPrice: 29_000,
    },
    {
      id: "lst-samsung-s23-techno",
      title: "Samsung Galaxy S23 256 ГБ",
      description:
        "Samsung Galaxy S23 256 ГБ, состояние хорошее. Аккумулятор 89%, экран без сколов, есть лёгкие потёртости на рамке. Полный комплект: коробка, кабель, чехол. Проверка при встрече, возможна доставка по Москве.",
      price: 43_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", -0.008, -0.019),
      publishedAt: isoDaysAgo(now, 8, 2),
      condition: "good",
      category: "smartphones",
      delivery: "both",
      images: ["/demo/samsung-s23.svg"],
      imageLabels: ["samsung", "smartphone"],
      url: avitoSearchUrl("Samsung Galaxy S23 256 ГБ"),
      sellerId: "seller-technomarket",
      characteristics: [
        { label: "Память", value: "256 ГБ" },
        { label: "Состояние", value: "Хорошее" },
        { label: "Аккумулятор", value: "89%" },
        { label: "Комплектация", value: "Коробка, кабель, чехол" },
      ],
      viewsCount: 298,
      source: "demo",
      marketPrice: 46_000,
    },
    {
      id: "lst-iphone14-pro-natalia",
      title: "iPhone 14 Pro 128 ГБ",
      description:
        "iPhone 14 Pro 128 ГБ, состояние хорошее. Память 128 ГБ, аккумулятор 86%, циклов около 420. На рамке есть небольшой след от чехла, экран без трещин, Face ID и камеры работают. Комплект: телефон, кабель, чехол, коробка. Проверка при встрече в Москве, возможна доставка. Цена соответствует состоянию, торг обсуждаем.",
      price: 59_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", 0.012, 0.014),
      publishedAt: isoDaysAgo(now, 4, 2),
      condition: "good",
      category: "smartphones",
      delivery: "both",
      images: ["/demo/iphone-14.svg"],
      imageLabels: ["iphone", "smartphone"],
      url: avitoSearchUrl("iPhone 14 Pro 128 ГБ"),
      sellerId: "seller-natalia",
      characteristics: [
        { label: "Модель", value: "iPhone 14 Pro" },
        { label: "Память", value: "128 ГБ" },
        { label: "Состояние", value: "Хорошее" },
        { label: "Аккумулятор", value: "86%, 421 цикл" },
        { label: "Комплектация", value: "Телефон, кабель, чехол, коробка" },
      ],
      viewsCount: 684,
      source: "demo",
      marketPrice: 66_000,
    },
    {
      id: "lst-iphone15-techno",
      title: "iPhone 15 128 ГБ",
      description:
        "iPhone 15 128 ГБ в состоянии как новый. Память 128 ГБ, аккумулятор 94%, циклов около 90. Использовался в чехле, корпус без сколов, экран без царапин. Все функции и Face ID проверены. Комплект: телефон, кабель USB-C, коробка, документы. Проверка при встрече, отправлю доставкой по Москве или в другой город.",
      price: 57_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", -0.019, 0.006),
      publishedAt: isoDaysAgo(now, 5, 4),
      condition: "like_new",
      category: "smartphones",
      delivery: "both",
      images: ["/demo/iphone-14.svg"],
      imageLabels: ["iphone", "smartphone"],
      url: avitoSearchUrl("iPhone 15 128 ГБ"),
      sellerId: "seller-technomarket",
      characteristics: [
        { label: "Модель", value: "iPhone 15" },
        { label: "Память", value: "128 ГБ" },
        { label: "Состояние", value: "Как новое" },
        { label: "Аккумулятор", value: "94%, 92 цикла" },
        { label: "Комплектация", value: "Телефон, кабель USB-C, коробка, документы" },
      ],
      viewsCount: 812,
      source: "demo",
      marketPrice: 63_000,
    },
    {
      id: "lst-iphone15-pro-max-dmitry",
      title: "iPhone 15 Pro Max 256 ГБ",
      description:
        "iPhone 15 Pro Max 256 ГБ, титан, состояние хорошее. Память 256 ГБ, аккумулятор 89%, на корпусе есть лёгкие потёртости, экран без повреждений. Камеры и Face ID работают, титановая рамка не погнута. Комплект: телефон, кабель, чехол, оригинальная коробка. Проверка при встрече в Москве, возможна доставка.",
      price: 84_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", 0.024, 0.009),
      publishedAt: isoDaysAgo(now, 7, 3),
      condition: "good",
      category: "smartphones",
      delivery: "both",
      images: ["/demo/iphone-13-pro.svg"],
      imageLabels: ["iphone", "smartphone"],
      url: avitoSearchUrl("iPhone 15 Pro Max 256 ГБ"),
      sellerId: "seller-dmitry",
      characteristics: [
        { label: "Модель", value: "iPhone 15 Pro Max" },
        { label: "Память", value: "256 ГБ" },
        { label: "Состояние", value: "Хорошее" },
        { label: "Аккумулятор", value: "89%" },
        { label: "Комплектация", value: "Телефон, кабель, чехол, коробка" },
      ],
      viewsCount: 933,
      source: "demo",
      marketPrice: 92_000,
    },
    {
      id: "lst-iphone16-natalia",
      title: "iPhone 16 128 ГБ",
      description:
        "iPhone 16 128 ГБ, состояние как новое, куплен недавно. Память 128 ГБ, аккумулятор 97%, циклов около 30. Использовался с защитным стеклом и чехлом, на корпусе нет следов. Face ID, камеры и кнопки работают. Комплект: телефон, кабель USB-C, коробка, документы. Проверка при встрече в Москве, доставка обсуждается.",
      price: 68_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", -0.006, 0.021),
      publishedAt: isoDaysAgo(now, 2, 2),
      condition: "like_new",
      category: "smartphones",
      delivery: "both",
      images: ["/demo/iphone-14.svg"],
      imageLabels: ["iphone", "smartphone"],
      url: avitoSearchUrl("iPhone 16 128 ГБ"),
      sellerId: "seller-natalia",
      characteristics: [
        { label: "Модель", value: "iPhone 16" },
        { label: "Память", value: "128 ГБ" },
        { label: "Состояние", value: "Как новое" },
        { label: "Аккумулятор", value: "97%, 31 цикл" },
        { label: "Комплектация", value: "Телефон, кабель USB-C, коробка, документы" },
      ],
      viewsCount: 756,
      source: "demo",
      marketPrice: 74_000,
    },
    {
      id: "lst-iphone16-pro-dmitry",
      title: "iPhone 16 Pro 256 ГБ",
      description:
        "iPhone 16 Pro 256 ГБ, состояние отличное. Память 256 ГБ, аккумулятор 98%, циклов менее 25. Корпус без вмятин, экран без царапин, камеры и Face ID проверены. Покупался в официальном магазине, есть чек. Комплект: телефон, кабель, коробка, документы. Встреча в Москве, возможна проверка и отправка доставкой.",
      price: 96_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", 0.018, -0.016),
      publishedAt: isoDaysAgo(now, 3, 5),
      condition: "like_new",
      category: "smartphones",
      delivery: "both",
      images: ["/demo/iphone-13-pro.svg"],
      imageLabels: ["iphone", "smartphone"],
      url: avitoSearchUrl("iPhone 16 Pro 256 ГБ"),
      sellerId: "seller-dmitry",
      characteristics: [
        { label: "Модель", value: "iPhone 16 Pro" },
        { label: "Память", value: "256 ГБ" },
        { label: "Состояние", value: "Отличное" },
        { label: "Аккумулятор", value: "98%, 23 цикла" },
        { label: "Комплектация", value: "Телефон, кабель, коробка, документы" },
      ],
      viewsCount: 1042,
      source: "demo",
      marketPrice: 105_000,
    },
    {
      id: "lst-iphone17-techno",
      title: "iPhone 17 256 ГБ",
      description:
        "iPhone 17 256 ГБ, новый по состоянию. Память 256 ГБ, аккумулятор 100%, циклов менее 10. Использовался несколько дней, корпус и экран без следов. Все камеры, Face ID и беспроводная зарядка работают. Комплект полный: телефон, кабель USB-C, коробка, документы и чек. Самовывоз или доставка, проверка при встрече.",
      price: 82_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", -0.011, 0.023),
      publishedAt: isoDaysAgo(now, 1, 4),
      condition: "like_new",
      category: "smartphones",
      delivery: "both",
      images: ["/demo/iphone-14.svg"],
      imageLabels: ["iphone", "smartphone"],
      url: avitoSearchUrl("iPhone 17 256 ГБ"),
      sellerId: "seller-technomarket",
      characteristics: [
        { label: "Модель", value: "iPhone 17" },
        { label: "Память", value: "256 ГБ" },
        { label: "Состояние", value: "Как новое" },
        { label: "Аккумулятор", value: "100%, 8 циклов" },
        { label: "Комплектация", value: "Телефон, кабель USB-C, коробка, документы" },
      ],
      viewsCount: 1187,
      source: "demo",
      marketPrice: 88_000,
    },
    {
      id: "lst-iphone17-pro-max-dmitry",
      title: "iPhone 17 Pro Max 256 ГБ",
      description:
        "iPhone 17 Pro Max 256 ГБ, цвет титан, состояние как новое. Память 256 ГБ, аккумулятор 100%, циклов почти нет. Куплен в этом месяце, использовался пару дней, следов на корпусе нет. Камеры, Face ID и экран работают идеально. Комплект: телефон, кабель, коробка, документы, чек. Самовывоз в Москве, оплата после проверки.",
      price: 129_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", 0.005, 0.025),
      publishedAt: isoDaysAgo(now, 0, 3),
      condition: "like_new",
      category: "smartphones",
      delivery: "pickup",
      images: ["/demo/iphone-13-pro.svg"],
      imageLabels: ["iphone", "smartphone"],
      url: avitoSearchUrl("iPhone 17 Pro Max 256 ГБ"),
      sellerId: "seller-dmitry",
      characteristics: [
        { label: "Модель", value: "iPhone 17 Pro Max" },
        { label: "Память", value: "256 ГБ" },
        { label: "Состояние", value: "Как новое" },
        { label: "Аккумулятор", value: "100%, 5 циклов" },
        { label: "Комплектация", value: "Телефон, кабель, коробка, документы, чек" },
      ],
      viewsCount: 1534,
      source: "demo",
      marketPrice: 139_000,
    },
    {
      id: "lst-iphone-air-oksana",
      title: "iPhone Air 256 ГБ (2025)",
      description:
        "iPhone Air 256 ГБ (2025), состояние как новое. Память 256 ГБ, аккумулятор 99%, циклов около 15. Тонкий корпус без царапин, экран и камеры без дефектов. Использовался непродолжительное время, все функции проверены. Комплект: телефон, кабель USB-C, коробка, документы. Проверка при встрече в Казани, возможна доставка.",
      price: 85_000,
      city: "Казань",
      coordinates: cityCoordinates("Казань", 0.004, -0.011),
      publishedAt: isoDaysAgo(now, 3, 1),
      condition: "like_new",
      category: "smartphones",
      delivery: "both",
      images: ["/demo/iphone-14.svg"],
      imageLabels: ["iphone", "smartphone"],
      url: avitoSearchUrl("iPhone Air 256 ГБ"),
      sellerId: "seller-oksana",
      characteristics: [
        { label: "Модель", value: "iPhone Air (2025)" },
        { label: "Память", value: "256 ГБ" },
        { label: "Состояние", value: "Как новое" },
        { label: "Аккумулятор", value: "99%, 18 циклов" },
        { label: "Комплектация", value: "Телефон, кабель USB-C, коробка, документы" },
      ],
      viewsCount: 967,
      source: "demo",
      marketPrice: 99_000,
    },
    {
      id: "lst-macbook-air-m2",
      title: "MacBook Air M2 8/256 ГБ",
      description:
        "MacBook Air M2 8/256 ГБ в состоянии как новый. Процессор M2, память 8 ГБ, накопитель 256 ГБ SSD. Аккумулятор 96%, циклов меньше 60. Использовался аккуратно, без ремонта и вмятин. Комплект: ноутбук, зарядное устройство, коробка, чек. Проверка при встрече.",
      price: 78_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", 0.006, 0.017),
      publishedAt: isoDaysAgo(now, 1, 6),
      condition: "like_new",
      category: "laptops",
      delivery: "both",
      images: ["/demo/macbook-air.svg"],
      imageLabels: ["macbook", "laptop"],
      url: avitoSearchUrl("MacBook Air M2"),
      sellerId: "seller-dmitry",
      characteristics: [
        { label: "Процессор", value: "Apple M2" },
        { label: "Память", value: "8 ГБ" },
        { label: "Накопитель", value: "256 ГБ SSD" },
        { label: "Состояние", value: "Как новое" },
        { label: "Аккумулятор", value: "96%, 58 циклов" },
      ],
      viewsCount: 512,
      source: "demo",
      marketPrice: 82_000,
    },
    {
      id: "lst-macbook-pro-14",
      title: "MacBook Pro 14 M3 Pro 18/512 ГБ",
      description:
        "MacBook Pro 14 M3 Pro 18/512 ГБ, куплен в этом году. Процессор M3 Pro, память 18 ГБ, накопитель 512 ГБ SSD. Аккумулятор 98%, циклов около 20. Состояние как новое, все порты и клавиатура работают. Комплект: ноутбук, зарядка, коробка. Самовывоз в Москве, возможна проверка.",
      price: 154_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", 0.014, 0.003),
      publishedAt: isoDaysAgo(now, 4, 1),
      condition: "like_new",
      category: "laptops",
      delivery: "pickup",
      images: ["/demo/macbook-pro.svg"],
      imageLabels: ["macbook", "laptop"],
      url: avitoSearchUrl("MacBook Pro 14 M3 Pro"),
      sellerId: "seller-natalia",
      characteristics: [
        { label: "Процессор", value: "Apple M3 Pro" },
        { label: "Память", value: "18 ГБ" },
        { label: "Накопитель", value: "512 ГБ SSD" },
        { label: "Состояние", value: "Как новое" },
        { label: "Аккумулятор", value: "98%, 21 цикл" },
      ],
      viewsCount: 731,
      source: "demo",
      marketPrice: 165_000,
    },
    {
      id: "lst-macbook-air-missing",
      title: "MacBook Air 13 дюймов",
      description:
        "Продаю MacBook Air 13 дюймов. Работает исправно, батарея держит. Внешне есть небольшие потёртости. В комплекте зарядное устройство. Самовывоз.",
      price: 34_000,
      city: "Балашиха",
      coordinates: cityCoordinates("Балашиха", -0.007, 0.005),
      publishedAt: isoDaysAgo(now, 6, 3),
      condition: "used",
      category: "laptops",
      delivery: "pickup",
      images: ["/demo/macbook-air.svg"],
      imageLabels: ["macbook", "laptop"],
      url: avitoSearchUrl("MacBook Air 13"),
      sellerId: "seller-alexey",
      characteristics: [{ label: "Цвет", value: "Серый" }],
      viewsCount: 167,
      source: "demo",
    },
    {
      id: "lst-macbook-air-m1",
      title: "MacBook Air M1 13\" 8/256 ГБ (2020)",
      description:
        "MacBook Air M1 13 дюймов, 8 ГБ памяти и SSD 256 ГБ. Ноутбук в хорошем состоянии: корпус без вмятин, на крышке есть лёгкие потёртости. Аккумулятор 84%, держит несколько часов работы. Клавиатура и тачпад исправны, экран без засветов. Комплект: ноутбук, зарядное устройство, чехол. Самовывоз в Химках, проверка на месте.",
      price: 44_000,
      city: "Химки",
      coordinates: cityCoordinates("Химки", -0.003, 0.006),
      publishedAt: isoDaysAgo(now, 12, 2),
      condition: "good",
      category: "laptops",
      delivery: "pickup",
      images: ["/demo/macbook-air.svg"],
      imageLabels: ["macbook", "laptop"],
      url: avitoSearchUrl("MacBook Air M1 13 8/256"),
      sellerId: "seller-marina",
      characteristics: [
        { label: "Процессор", value: "Apple M1" },
        { label: "Память", value: "8 ГБ" },
        { label: "Накопитель", value: "256 ГБ SSD" },
        { label: "Состояние", value: "Хорошее, лёгкие потёртости" },
        { label: "Аккумулятор", value: "84%" },
        { label: "Комплектация", value: "Ноутбук, зарядка, чехол" },
      ],
      viewsCount: 421,
      source: "demo",
      marketPrice: 48_000,
    },
    {
      id: "lst-macbook-pro-13-m1",
      title: "MacBook Pro 13 M1 8/256 ГБ (2020)",
      description:
        "MacBook Pro 13 на чипе M1, конфигурация 8/256 ГБ. Состояние хорошее, есть небольшие следы на нижней крышке, экран и клавиатура без повреждений. Аккумулятор 82%, циклов около 340. Ноутбук не ремонтировался, все порты работают. Комплектация: устройство, оригинальная зарядка, кабель USB-C. Отправлю доставкой или встречусь в Санкт-Петербурге.",
      price: 52_000,
      city: "Санкт-Петербург",
      coordinates: cityCoordinates("Санкт-Петербург", -0.006, 0.008),
      publishedAt: isoDaysAgo(now, 16, 3),
      condition: "good",
      category: "laptops",
      delivery: "both",
      images: ["/demo/macbook-pro.svg"],
      imageLabels: ["macbook", "laptop"],
      url: avitoSearchUrl("MacBook Pro 13 M1 8/256"),
      sellerId: "seller-ivan",
      characteristics: [
        { label: "Процессор", value: "Apple M1" },
        { label: "Память", value: "8 ГБ" },
        { label: "Накопитель", value: "256 ГБ SSD" },
        { label: "Состояние", value: "Хорошее" },
        { label: "Аккумулятор", value: "82%, 340 циклов" },
        { label: "Комплектация", value: "Ноутбук, зарядка, кабель USB-C" },
      ],
      viewsCount: 376,
      source: "demo",
      marketPrice: 58_000,
    },
    {
      id: "lst-macbook-air-m3",
      title: "MacBook Air M3 13\" 8/256 ГБ (2024)",
      description:
        "MacBook Air M3 13 дюймов, 8/256 ГБ, куплен в 2024 году. Состояние как новое: использовался в чехле, без царапин и вмятин. Процессор M3, аккумулятор 97%, циклов меньше 40. Экран чистый, клавиатура и динамики работают отлично. Комплект: ноутбук, зарядка, коробка, документы. Проверка при встрече в Москве, возможна доставка.",
      price: 89_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", 0.008, 0.019),
      publishedAt: isoDaysAgo(now, 6, 4),
      condition: "like_new",
      category: "laptops",
      delivery: "both",
      images: ["/demo/macbook-air.svg"],
      imageLabels: ["macbook", "laptop"],
      url: avitoSearchUrl("MacBook Air M3 13 8/256"),
      sellerId: "seller-natalia",
      characteristics: [
        { label: "Процессор", value: "Apple M3" },
        { label: "Память", value: "8 ГБ" },
        { label: "Накопитель", value: "256 ГБ SSD" },
        { label: "Состояние", value: "Как новое" },
        { label: "Аккумулятор", value: "97%, 38 циклов" },
        { label: "Комплектация", value: "Ноутбук, зарядка, коробка, документы" },
      ],
      viewsCount: 708,
      source: "demo",
      marketPrice: 96_000,
    },
    {
      id: "lst-macbook-air-m4",
      title: "MacBook Air M4 13\" 16/256 ГБ (2025)",
      description:
        "MacBook Air M4 13 дюймов, 16 ГБ ОЗУ и 256 ГБ SSD. Ноутбук новый по состоянию: вскрывался для проверки, следов использования нет. Процессор M4, аккумулятор 100%, циклов 3. Комплект полный: коробка, зарядное устройство, кабель, документы. Подходит для работы и учёбы, все функции проверены. Отправка или самовывоз, гарантия магазина сохраняется.",
      price: 104_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", -0.016, -0.009),
      publishedAt: isoDaysAgo(now, 2, 6),
      condition: "like_new",
      category: "laptops",
      delivery: "both",
      images: ["/demo/macbook-air.svg"],
      imageLabels: ["macbook", "laptop"],
      url: avitoSearchUrl("MacBook Air M4 13 16/256"),
      sellerId: "seller-technomarket",
      characteristics: [
        { label: "Процессор", value: "Apple M4" },
        { label: "Память", value: "16 ГБ" },
        { label: "Накопитель", value: "256 ГБ SSD" },
        { label: "Состояние", value: "Как новое" },
        { label: "Аккумулятор", value: "100%, 3 цикла" },
        { label: "Комплектация", value: "Коробка, зарядка, кабель, документы" },
      ],
      viewsCount: 896,
      source: "demo",
      marketPrice: 112_000,
    },
    {
      id: "lst-macbook-pro-14-m2",
      title: "MacBook Pro 14 M2 Pro 16/512 ГБ (2023)",
      description:
        "MacBook Pro 14 с процессором M2 Pro, 16 ГБ памяти и накопителем 512 ГБ. Состояние хорошее, на алюминии есть мелкие потёртости, сколов нет. Аккумулятор 88%, циклов около 180, экран Liquid Retina без дефектов. Комплект: ноутбук, зарядка MagSafe, кабель, чехол. Работает тихо, все порты исправны. Самовывоз в Химках, покажу при встрече.",
      price: 118_000,
      city: "Химки",
      coordinates: cityCoordinates("Химки", 0.005, -0.008),
      publishedAt: isoDaysAgo(now, 10, 1),
      condition: "good",
      category: "laptops",
      delivery: "pickup",
      images: ["/demo/macbook-pro.svg"],
      imageLabels: ["macbook", "laptop"],
      url: avitoSearchUrl("MacBook Pro 14 M2 Pro"),
      sellerId: "seller-marina",
      characteristics: [
        { label: "Процессор", value: "Apple M2 Pro" },
        { label: "Память", value: "16 ГБ" },
        { label: "Накопитель", value: "512 ГБ SSD" },
        { label: "Состояние", value: "Хорошее, мелкие потёртости" },
        { label: "Аккумулятор", value: "88%, 180 циклов" },
        { label: "Комплектация", value: "Ноутбук, зарядка MagSafe, кабель, чехол" },
      ],
      viewsCount: 612,
      source: "demo",
      marketPrice: 127_000,
    },
    {
      id: "lst-macbook-pro-14-m4",
      title: "MacBook Pro 14 M4 Pro 24/512 ГБ (2024)",
      description:
        "MacBook Pro 14 M4 Pro, 24 ГБ ОЗУ, 512 ГБ SSD. Состояние как новое, использовался пару месяцев в закрытом офисе. Аккумулятор 98%, циклов 24, корпус без повреждений. Процессор M4 Pro, экран и клавиатура в идеале. Полный комплект: ноутбук, оригинальная зарядка, коробка, чек. Возможна проверка при встрече в Москве и доставка.",
      price: 189_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", 0.019, 0.002),
      publishedAt: isoDaysAgo(now, 3, 2),
      condition: "like_new",
      category: "laptops",
      delivery: "both",
      images: ["/demo/macbook-pro.svg"],
      imageLabels: ["macbook", "laptop"],
      url: avitoSearchUrl("MacBook Pro 14 M4 Pro"),
      sellerId: "seller-dmitry",
      characteristics: [
        { label: "Процессор", value: "Apple M4 Pro" },
        { label: "Память", value: "24 ГБ" },
        { label: "Накопитель", value: "512 ГБ SSD" },
        { label: "Состояние", value: "Как новое" },
        { label: "Аккумулятор", value: "98%, 24 цикла" },
        { label: "Комплектация", value: "Ноутбук, зарядка, коробка, чек" },
      ],
      viewsCount: 1103,
      source: "demo",
      marketPrice: 199_000,
    },
    {
      id: "lst-macbook-pro-16-m4-max",
      title: "MacBook Pro 16 M4 Max 36/1 ТБ (2024)",
      description:
        "MacBook Pro 16 с M4 Max, 36 ГБ памяти и SSD на 1 ТБ. Состояние отличное: ноутбук из личного пользования, без ремонта и вмятин. Аккумулятор 96%, циклов около 50. Экран 16 дюймов без царапин, клавиатура и порты работают. Комплектация: устройство, зарядное устройство, коробка, документы. Самовывоз в Москве, возможна проверка и оплата после осмотра.",
      price: 279_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", 0.003, -0.022),
      publishedAt: isoDaysAgo(now, 5, 5),
      condition: "like_new",
      category: "laptops",
      delivery: "pickup",
      images: ["/demo/macbook-pro.svg"],
      imageLabels: ["macbook", "laptop"],
      url: avitoSearchUrl("MacBook Pro 16 M4 Max"),
      sellerId: "seller-natalia",
      characteristics: [
        { label: "Процессор", value: "Apple M4 Max" },
        { label: "Память", value: "36 ГБ" },
        { label: "Накопитель", value: "1 ТБ SSD" },
        { label: "Состояние", value: "Отличное" },
        { label: "Аккумулятор", value: "96%, 50 циклов" },
        { label: "Комплектация", value: "Ноутбук, зарядка, коробка, документы" },
      ],
      viewsCount: 1276,
      source: "demo",
      marketPrice: 295_000,
    },
    {
      id: "lst-macbook-pro-14-m5",
      title: "MacBook Pro 14 M5 24/512 ГБ (2025)",
      description:
        "MacBook Pro 14 на новом чипе M5, 24/512 ГБ. Куплен в 2025 году, состояние как новое, использовался несколько дней. Аккумулятор 100%, циклов менее 10, корпус и экран без следов. Процессор M5, все порты и камера проверены. Полный комплект: ноутбук, зарядка, коробка, документы, чек. Встреча в Москве, возможна доставка после согласования.",
      price: 239_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", -0.002, 0.012),
      publishedAt: isoDaysAgo(now, 1, 3),
      condition: "like_new",
      category: "laptops",
      delivery: "both",
      images: ["/demo/macbook-pro.svg"],
      imageLabels: ["macbook", "laptop"],
      url: avitoSearchUrl("MacBook Pro 14 M5"),
      sellerId: "seller-dmitry",
      characteristics: [
        { label: "Процессор", value: "Apple M5" },
        { label: "Память", value: "24 ГБ" },
        { label: "Накопитель", value: "512 ГБ SSD" },
        { label: "Состояние", value: "Как новое" },
        { label: "Аккумулятор", value: "100%, 8 циклов" },
        { label: "Комплектация", value: "Ноутбук, зарядка, коробка, документы, чек" },
      ],
      viewsCount: 1421,
      source: "demo",
      marketPrice: 249_000,
    },
    ...EXTRA_MACBOOKS.map((seed, index) => buildExtraMacbook(seed, now, index)),
    {
      id: "lst-ps5-slim",
      title: "PlayStation 5 Slim 1 ТБ",
      description:
        "PlayStation 5 Slim 1 ТБ в отличном состоянии. Покупалась зимой, использовалась редко. В комплекте геймпад DualSense, кабели и оригинальная коробка. Все функции проверены, привод работает тихо. Самовывоз или доставка, возможна проверка при встрече.",
      price: 42_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", -0.012, -0.006),
      publishedAt: isoDaysAgo(now, 0, 5),
      condition: "like_new",
      category: "gaming",
      delivery: "both",
      images: ["/demo/playstation-5.svg"],
      imageLabels: ["playstation", "console"],
      url: avitoSearchUrl("PlayStation 5 Slim"),
      sellerId: "seller-natalia",
      characteristics: [
        { label: "Состояние", value: "Отличное" },
        { label: "Комплектация", value: "Геймпад, кабели, коробка" },
        { label: "Накопитель", value: "1 ТБ SSD" },
      ],
      viewsCount: 940,
      source: "demo",
      marketPrice: 47_000,
    },
    {
      id: "lst-switch-oled",
      title: "Nintendo Switch OLED",
      description:
        "Nintendo Switch OLED в хорошем состоянии. Экран без царапин, джойконы работают без дрифта. Комплектация полная: док-станция, зарядка, HDMI, чехол и две игры. Использовалась дома, на улицу не выносилась.",
      price: 19_500,
      city: "Химки",
      coordinates: cityCoordinates("Химки", 0.008, 0.004),
      publishedAt: isoDaysAgo(now, 9, 2),
      condition: "good",
      category: "gaming",
      delivery: "pickup",
      images: ["/demo/nintendo-switch.svg"],
      imageLabels: ["nintendo", "console"],
      url: avitoSearchUrl("Nintendo Switch OLED"),
      sellerId: "seller-marina",
      characteristics: [
        { label: "Состояние", value: "Хорошее" },
        { label: "Комплектация", value: "Док-станция, зарядка, HDMI, чехол, 2 игры" },
      ],
      viewsCount: 388,
      source: "demo",
      marketPrice: 23_000,
    },
    {
      id: "lst-sony-wh1000xm5",
      title: "Sony WH-1000XM5",
      description:
        "Sony WH-1000XM5 в состоянии как новые. Наушники работают отлично, шумоподавление без нареканий. Полный комплект: кейс, кабель USB-C, аудиокабель. Покупал в официальном магазине, есть чек. Проверка при встрече в Москве.",
      price: 21_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", 0.017, 0.011),
      publishedAt: isoDaysAgo(now, 2, 2),
      condition: "like_new",
      category: "audio",
      delivery: "both",
      images: ["/demo/sony-xm5.svg"],
      imageLabels: ["headphones", "audio"],
      url: avitoSearchUrl("Sony WH-1000XM5"),
      sellerId: "seller-dmitry",
      characteristics: [
        { label: "Состояние", value: "Как новое" },
        { label: "Комплектация", value: "Кейс, USB-C, аудиокабель" },
        { label: "Модель", value: "WH-1000XM5" },
      ],
      viewsCount: 623,
      source: "demo",
      marketPrice: 24_500,
    },
    {
      id: "lst-airpods-max",
      title: "AirPods Max, серебристые",
      description:
        "AirPods Max в серебристом цвете, состояние хорошее. Звук чистый, шумоподавление работает, амбушюры без потёртостей. Комплект: чехол Smart Case и кабель. Использовались в домашнем офисе. Возможна доставка или самовывоз в Санкт-Петербурге.",
      price: 32_000,
      city: "Санкт-Петербург",
      coordinates: cityCoordinates("Санкт-Петербург", 0.005, -0.009),
      publishedAt: isoDaysAgo(now, 20, 4),
      condition: "good",
      category: "audio",
      delivery: "delivery",
      images: ["/demo/airpods-max.svg"],
      imageLabels: ["airpods", "audio"],
      url: avitoSearchUrl("AirPods Max"),
      sellerId: "seller-ivan",
      characteristics: [
        { label: "Состояние", value: "Хорошее" },
        { label: "Комплектация", value: "Smart Case, кабель" },
        { label: "Цвет", value: "Серебристый" },
      ],
      viewsCount: 455,
      source: "demo",
      marketPrice: 38_000,
    },
    {
      id: "lst-ipad-air-5",
      title: "iPad Air 5 64 ГБ Wi-Fi",
      description:
        "iPad Air 5 64 ГБ Wi-Fi в состоянии как новый. Память 64 ГБ, экран 10,9 дюйма, все функции работают. Использовался для учёбы, есть защитное стекло и чехол. Комплект: планшет, зарядка, коробка. Проверка при встрече в Казани.",
      price: 28_500,
      city: "Казань",
      coordinates: cityCoordinates("Казань", 0.006, -0.004),
      publishedAt: isoDaysAgo(now, 1, 1),
      condition: "like_new",
      category: "tablets",
      delivery: "both",
      images: ["/demo/ipad-air.svg"],
      imageLabels: ["ipad", "tablet"],
      url: avitoSearchUrl("iPad Air 5 64 ГБ"),
      sellerId: "seller-oksana",
      characteristics: [
        { label: "Память", value: "64 ГБ" },
        { label: "Состояние", value: "Как новое" },
        { label: "Комплектация", value: "Планшет, зарядка, коробка" },
      ],
      viewsCount: 702,
      source: "demo",
      marketPrice: 34_000,
    },
    {
      id: "lst-dyson-v15",
      title: "Dyson V15 Detect Absolute",
      description:
        "Dyson V15 Detect Absolute, пылесос работает мощно. Аккумулятор держит около 40 минут на средней мощности, все насадки в комплекте. Есть небольшие потёртости на корпусе, на работу не влияют. Комплект: пылесос, зарядная станция, насадки. Самовывоз в Химках.",
      price: 29_000,
      city: "Химки",
      coordinates: cityCoordinates("Химки", -0.005, 0.009),
      publishedAt: isoDaysAgo(now, 7, 5),
      condition: "good",
      category: "appliances",
      delivery: "pickup",
      images: ["/demo/dyson-v15.svg", "/demo/playstation-5.svg"],
      imageLabels: ["playstation", "controller"],
      url: avitoSearchUrl("Dyson V15 Detect"),
      sellerId: "seller-marina",
      characteristics: [
        { label: "Состояние", value: "Хорошее, есть потёртости" },
        { label: "Комплектация", value: "Пылесос, станция, все насадки" },
      ],
      viewsCount: 289,
      source: "demo",
      marketPrice: 41_000,
    },
    {
      id: "lst-bike-trek-marlin",
      title: "Горный велосипед Trek Marlin 7",
      description:
        "Горный велосипед Trek Marlin 7, рама M. Обслуживание сделано весной, цепь и тормоза в порядке. Рама без трещин, есть потёртости от эксплуатации. Комплект: велосипед, фляга, фонарь. Подойдёт на рост 170–180 см.",
      price: 29_500,
      city: "Москва",
      coordinates: cityCoordinates("Москва", 0.023, 0.021),
      publishedAt: isoDaysAgo(now, 15, 2),
      condition: "good",
      category: "bikes",
      delivery: "both",
      images: ["/demo/bike.svg"],
      imageLabels: ["bike", "bicycle"],
      url: avitoSearchUrl("Trek Marlin 7"),
      sellerId: "seller-natalia",
      characteristics: [
        { label: "Размер рамы", value: "M" },
        { label: "Состояние", value: "Хорошее" },
        { label: "Комплектация", value: "Велосипед, фляга, фонарь" },
      ],
      viewsCount: 341,
      source: "demo",
      marketPrice: 38_000,
    },
    {
      id: "lst-coffee-delonghi",
      title: "Кофемашина De'Longhi Magnifica S",
      description:
        "Кофемашина De'Longhi Magnifica S, новая в упаковке. Состояние новое, не использовалась, подарок. Комплектация полная: кофемашина, инструкция, гарантийный талон. Готов проверить при встрече или отправить доставкой по Москве.",
      price: 18_500,
      city: "Москва",
      coordinates: cityCoordinates("Москва", -0.004, 0.022),
      publishedAt: isoDaysAgo(now, 25, 3),
      condition: "new",
      category: "appliances",
      delivery: "both",
      images: ["/demo/coffee-machine.svg"],
      imageLabels: ["coffee", "appliances"],
      url: avitoSearchUrl("De'Longhi Magnifica S"),
      sellerId: "seller-technomarket",
      characteristics: [
        { label: "Состояние", value: "Новое" },
        { label: "Комплектация", value: "Кофемашина, инструкция, гарантийный талон" },
      ],
      viewsCount: 208,
      source: "demo",
      marketPrice: 22_000,
    },
    {
      id: "lst-apple-watch-s9",
      title: "Apple Watch Series 9 45 мм",
      description:
        "Apple Watch Series 9 45 мм, состояние как новое. Использовались пару месяцев, экран без царапин, ремешок чистый. Комплект: часы, зарядный кабель, коробка. Проверка при встрече, отправлю доставкой.",
      price: 27_000,
      city: "Балашиха",
      coordinates: cityCoordinates("Балашиха", 0.003, -0.004),
      publishedAt: isoDaysAgo(now, 11, 4),
      condition: "like_new",
      category: "watches",
      delivery: "pickup",
      images: ["/demo/apple-watch.svg"],
      imageLabels: ["watch", "smartwatch"],
      url: avitoSearchUrl("Apple Watch Series 9"),
      sellerId: "seller-alexey",
      characteristics: [
        { label: "Состояние", value: "Как новое" },
        { label: "Комплектация", value: "Часы, кабель, коробка" },
        { label: "Размер", value: "45 мм" },
      ],
      viewsCount: 276,
      source: "demo",
      marketPrice: 31_000,
    },
    {
      id: "lst-sony-a7iii",
      title: "Фотоаппарат Sony A7 III body",
      description:
        "Фотоаппарат Sony A7 III body в хорошем состоянии. Пробег затвора около 28 000 срабатываний, сенсор без дефектов. Комплект: камера, аккумулятор, зарядка, оригинальная коробка. Есть небольшие потёртости на корпусе. Проверка в Москве, возможна доставка.",
      price: 95_000,
      city: "Москва",
      coordinates: cityCoordinates("Москва", 0.009, -0.017),
      publishedAt: isoDaysAgo(now, 42, 1),
      condition: "good",
      category: "photo",
      delivery: "both",
      images: ["/demo/camera.svg"],
      imageLabels: ["camera", "photo"],
      url: avitoSearchUrl("Sony A7 III"),
      sellerId: "seller-dmitry",
      characteristics: [
        { label: "Состояние", value: "Хорошее" },
        { label: "Пробег затвора", value: "28 000 срабатываний" },
        { label: "Комплектация", value: "Камера, аккумулятор, зарядка, коробка" },
      ],
      viewsCount: 418,
      source: "demo",
      marketPrice: 105_000,
    },
  ];
}

/* ------------------------------------------------------------------ */
/* Продавцы                                                             */
/* ------------------------------------------------------------------ */

function buildSellers(now: Date): Seller[] {
  return [
    {
      id: "seller-dmitry",
      name: "Дмитрий Соколов",
      city: "Москва",
      rating: 4.9,
      reviewsCount: 87,
      joinedAt: isoDaysAgo(now, 2190),
      activeListings: 20,
      closedDeals: 42,
      responseTimeMinutes: 12,
      isVerified: true,
      isBusiness: false,
      reviewBreakdown: { positive: 80, neutral: 4, negative: 3 },
      ratingHistory: buildRatingHistory(now, [4.6, 4.7, 4.7, 4.8, 4.8, 4.9, 4.9, 4.9], [42, 51, 58, 66, 71, 78, 83, 87]),
    },
    {
      id: "seller-technomarket",
      name: "ТехноМаркет",
      city: "Москва",
      rating: 4.7,
      reviewsCount: 214,
      joinedAt: isoDaysAgo(now, 1460),
      activeListings: 30,
      closedDeals: 156,
      responseTimeMinutes: 8,
      isVerified: true,
      isBusiness: true,
      reviewBreakdown: { positive: 196, neutral: 11, negative: 7 },
      ratingHistory: buildRatingHistory(now, [4.5, 4.6, 4.6, 4.7, 4.7, 4.7, 4.7], [120, 140, 155, 170, 185, 200, 214]),
    },
    {
      id: "seller-oksana",
      name: "Оксана В.",
      city: "Казань",
      rating: 5.0,
      reviewsCount: 63,
      joinedAt: isoDaysAgo(now, 210),
      activeListings: 7,
      closedDeals: 5,
      responseTimeMinutes: 45,
      isVerified: true,
      isBusiness: false,
      reviewBreakdown: { positive: 63, neutral: 0, negative: 0 },
      ratingHistory: buildRatingHistory(now, [4.8, 4.9, 5.0, 5.0, 5.0, 5.0], [4, 12, 24, 38, 52, 63]),
    },
    {
      id: "seller-ivan",
      name: "Иван Петров",
      city: "Санкт-Петербург",
      rating: 4.6,
      reviewsCount: 41,
      joinedAt: isoDaysAgo(now, 365),
      activeListings: 7,
      closedDeals: 12,
      responseTimeMinutes: 30,
      isVerified: false,
      isBusiness: false,
      reviewBreakdown: { positive: 33, neutral: 4, negative: 4 },
      ratingHistory: buildRatingHistory(now, [4.4, 4.5, 4.5, 4.6, 4.6, 4.6], [8, 15, 22, 29, 35, 41]),
    },
    {
      id: "seller-marina",
      name: "Марина Лебедева",
      city: "Химки",
      rating: 3.9,
      reviewsCount: 38,
      joinedAt: isoDaysAgo(now, 1825),
      activeListings: 6,
      closedDeals: 9,
      responseTimeMinutes: 60,
      isVerified: false,
      isBusiness: false,
      reviewBreakdown: { positive: 27, neutral: 4, negative: 7 },
      ratingHistory: buildRatingHistory(now, [4.1, 4.0, 4.0, 3.9, 3.9, 3.9, 3.9], [12, 18, 23, 27, 31, 35, 38]),
    },
    {
      id: "seller-alexey",
      name: "Алексей Громов",
      city: "Балашиха",
      rating: 4.8,
      reviewsCount: 14,
      joinedAt: isoDaysAgo(now, 245),
      activeListings: 3,
      closedDeals: 2,
      responseTimeMinutes: 90,
      isVerified: false,
      isBusiness: false,
      reviewBreakdown: { positive: 11, neutral: 2, negative: 1 },
      ratingHistory: buildRatingHistory(now, [4.6, 4.7, 4.7, 4.8, 4.8, 4.8], [2, 4, 6, 8, 11, 14]),
    },
    {
      id: "seller-natalia",
      name: "Наталья Ким",
      city: "Москва",
      rating: 4.8,
      reviewsCount: 56,
      joinedAt: isoDaysAgo(now, 1095),
      activeListings: 17,
      closedDeals: 28,
      responseTimeMinutes: 15,
      isVerified: true,
      isBusiness: false,
      reviewBreakdown: { positive: 50, neutral: 4, negative: 2 },
      ratingHistory: buildRatingHistory(now, [4.6, 4.7, 4.7, 4.8, 4.8, 4.8], [30, 36, 42, 47, 52, 56]),
    },
  ];
}

/* ------------------------------------------------------------------ */
/* Сборка                                                               */
/* ------------------------------------------------------------------ */

function buildReviewMap(now: Date): SellerReview[] {
  const dmitryDays = [2, 5, 9, 14, 21, 30, 44, 58, 72, 90, 110, 130, 150, 175, 200, 230, 260, 290, 320, 350, 380, 410, 450, 500, 550, 620];
  const dmitryRatings = [
    ...repeatRating(5, 19),
    ...repeatRating(4, 4),
    ...repeatRating(3, 1),
    ...repeatRating(2, 1),
    ...repeatRating(1, 1),
  ];
  const dmitrySpecs = specsFrom({
    days: dmitryDays,
    ratings: dmitryRatings,
    textOffset: 0,
    authorOffset: 0,
    products: ["iPhone 13 128 ГБ", "MacBook Air M2", "Sony WH-1000XM5", "Sony A7 III"],
  });

  const technoDays = [1, 3, 6, 10, 16, 23, 31, 40, 52, 65, 80, 95, 110, 130, 150, 170, 190, 215, 240, 265, 290, 320, 350, 390];
  const technoRatings = [
    ...repeatRating(5, 18),
    ...repeatRating(4, 4),
    ...repeatRating(3, 1),
    ...repeatRating(1, 1),
  ];
  const technoSpecs = specsFrom({
    days: technoDays,
    ratings: technoRatings,
    textOffset: 7,
    authorOffset: 5,
    products: ["iPhone 14 128 ГБ", "Samsung Galaxy S23", "Кофемашина De'Longhi", "iPhone 13 128 ГБ"],
    newAccountEvery: 6,
  });

  const marinaDays = [1, 4, 8, 13, 19, 26, 34, 45, 58, 70, 85, 100, 120, 145, 170, 200, 235, 270, 310, 350, 400, 450, 500, 560];
  const marinaRatings = [
    ...repeatRating(5, 9),
    ...repeatRating(4, 7),
    ...repeatRating(3, 3),
    ...repeatRating(2, 3),
    ...repeatRating(1, 2),
  ];
  const marinaSpecs = specsFrom({
    days: marinaDays,
    ratings: marinaRatings,
    textOffset: 11,
    authorOffset: 12,
    products: ["iPhone 12 128 ГБ", "Nintendo Switch OLED", "Dyson V15"],
    lowActivityEvery: 8,
    newAccountEvery: 12,
  });

  const alexeyDays = [3, 12, 25, 45, 70, 100, 150, 220, 300, 400, 480, 540];
  const alexeyRatings = [...repeatRating(5, 9), ...repeatRating(4, 1), ...repeatRating(3, 1), ...repeatRating(2, 1)];
  const alexeySpecs = specsFrom({
    days: alexeyDays,
    ratings: alexeyRatings,
    textOffset: 17,
    authorOffset: 18,
    products: ["MacBook Air 13", "Apple Watch Series 9"],
  });

  const nataliaDays = [4, 8, 15, 25, 40, 60, 85, 110, 140, 180, 220, 260, 310, 360, 420, 480];
  const nataliaRatings = [
    ...repeatRating(5, 12),
    ...repeatRating(4, 2),
    ...repeatRating(3, 1),
    ...repeatRating(2, 1),
  ];
  const nataliaSpecs = specsFrom({
    days: nataliaDays,
    ratings: nataliaRatings,
    textOffset: 23,
    authorOffset: 21,
    products: ["MacBook Pro 14 M3 Pro", "PlayStation 5 Slim", "Trek Marlin 7", "iPhone 13 256 ГБ"],
  });

  return [
    ...buildReviews("seller-dmitry", dmitrySpecs, now),
    ...buildReviews("seller-technomarket", technoSpecs, now),
    ...buildOksanaReviews(now),
    ...buildIvanReviews(now),
    ...buildReviews("seller-marina", marinaSpecs, now),
    ...buildReviews("seller-alexey", alexeySpecs, now),
    ...buildReviews("seller-natalia", nataliaSpecs, now),
  ];
}

export function buildDemoDataset(now: Date = new Date()): DemoDataset {
  return {
    listings: buildListings(now),
    sellers: buildSellers(now),
    reviews: buildReviewMap(now),
  };
}

let cachedDataset: DemoDataset | null = null;

/** Демо-набор фиксируется на время жизни процесса, чтобы даты и порядок были стабильны. */
export function getDemoDataset(): DemoDataset {
  if (!cachedDataset) cachedDataset = buildDemoDataset(new Date());
  return cachedDataset;
}
