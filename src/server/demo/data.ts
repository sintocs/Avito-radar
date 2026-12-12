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
      activeListings: 12,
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
      activeListings: 22,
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
      activeListings: 6,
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
      activeListings: 6,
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
      activeListings: 10,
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
