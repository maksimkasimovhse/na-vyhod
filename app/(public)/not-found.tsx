import shared from "../shared.module.css";

export default function NotFound() {
  return <section className={shared.notice}>
    <h1>Страница не найдена</h1>
    <a className={shared.button} href="/">К афише</a>
  </section>;
}
