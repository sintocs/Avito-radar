export class EmailDeliveryUnavailableError extends Error {
  readonly code = "EMAIL_DELIVERY_UNAVAILABLE";

  constructor(message = "Отправка email не настроена.") {
    super(message);
    this.name = "EmailDeliveryUnavailableError";
  }
}

export class EmailDeliveryError extends Error {
  readonly code = "EMAIL_DELIVERY_FAILED";

  constructor(message = "Не удалось отправить письмо. Попробуйте позже.") {
    super(message);
    this.name = "EmailDeliveryError";
  }
}
