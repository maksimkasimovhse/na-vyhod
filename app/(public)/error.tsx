"use client";

import shared from "../shared.module.css";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <section className={shared.notice} role="alert">
    <h1>Не удалось загрузить афишу</h1>
    <p>Попробуйте обновить данные через несколько секунд.</p>
    <button className={shared.button} onClick={reset}>Повторить</button>
  </section>;
}
