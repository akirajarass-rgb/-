/*
  Словарь интерфейса. Сейчас есть только русский язык.
  Чтобы добавить казахский или английский, достаточно создать kk.json / en.json
  с теми же ключами и выбирать словарь по языку пользователя.
*/
import ru from "./ru.json";

export type Dictionary = typeof ru;

export const t: Dictionary = ru;
