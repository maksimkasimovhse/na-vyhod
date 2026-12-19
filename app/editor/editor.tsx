"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  apiErrorSchema, catalogSchema, categories, eventDate, mutationResultSchema,
  schemas, type Catalog, type Resource,
} from "@/lib/catalog";
import shared from "../shared.module.css";
import styles from "./editor.module.css";

const labels = {
  events: "События",
  venues: "Площадки",
  organizers: "Организаторы",
};

const single = {
  events: "событие",
  venues: "площадку",
  organizers: "организатора",
};

type RecordItem = Catalog[Resource][number];
type Selection = "new" | RecordItem | null;
const resources = Object.keys(labels) as Resource[];

async function loadCatalog(signal?: AbortSignal): Promise<Catalog> {
  const entries = await Promise.all(resources.map(async (resource) => {
    const response = await fetch(`/api/${resource}`, { signal });
    if (!response.ok) throw new Error("Не удалось загрузить записи.");
    return [resource, await response.json()] as const;
  }));
  return catalogSchema.parse(Object.fromEntries(entries));
}

async function apiError(response: Response, fallback: string) {
  const result = apiErrorSchema.safeParse(await response.json().catch(() => null));
  return new Error(result.data?.error ?? fallback);
}

function localDate(iso: string) {
  // datetime-local stores a wall-clock value. All events are in Moscow (UTC+3).
  const instant = new Date(iso);
  return new Date(instant.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

export default function Editor() {
  const keyInput = useRef<HTMLInputElement>(null);
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = keyInput.current;
    if (pending || !input) return;
    const value = input.value.trim();
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth", {
        headers: { Authorization: `Bearer ${value}` },
        cache: "no-store",
      });
      if (response.status === 401) {
        input.value = "";
        setError("Неверный ключ доступа.");
      } else if (response.status === 204) {
        setKey(value);
      } else {
        setError("Не удалось проверить ключ доступа.");
      }
    } catch {
      setError("Не удалось проверить ключ доступа.");
    } finally {
      setPending(false);
    }
  }

  function logout(message = "") {
    setKey("");
    setError(message);
  }

  if (key) return <Workspace accessKey={key} logout={logout} />;

  return <div>
    <header className={`${shared.header} ${styles.editorHeader}`}>
      <a className={shared.brand} href="/">НА ВЫХОД<span>↗</span></a>
      <a className={shared.editorLink} href="/">Открыть афишу ↗</a>
    </header>
    <main className={styles.editorMain}>
      <h1>Бэкофис<span>.</span></h1>
      <section className={`${styles.editorPanel} ${styles.formPanel} ${styles.loginPanel}`}>
        <h2>Вход для редактора</h2>
        <form onSubmit={login} method="post">
          <label>Ключ доступа<input ref={keyInput} type="password" autoComplete="current-password" required disabled={pending} /></label>
          {error && <p className={styles.formError} role="alert">{error}</p>}
          <div><button className={shared.button} disabled={pending}>{pending ? "Проверка…" : "Войти"}</button></div>
        </form>
      </section>
    </main>
  </div>;
}

function Workspace({ accessKey, logout }: { accessKey: string; logout: (message?: string) => void }) {
  const [resource, setResource] = useState<Resource>("events");
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [selection, setSelection] = useState<Selection>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);

  async function write(path: string, method: "POST" | "PUT" | "DELETE", body?: string) {
    const response = await fetch(path, {
      method,
      headers: { Authorization: `Bearer ${accessKey}`, "Content-Type": "application/json" },
      body,
    });
    if (response.status === 401) {
      logout("Ключ больше не действует. Войдите снова.");
      return false;
    }
    if (!response.ok) {
      throw await apiError(response, method === "DELETE" ? "Не удалось удалить запись." : "Не удалось сохранить запись.");
    }
    if (method !== "DELETE" && !mutationResultSchema.safeParse(await response.json()).success) {
      throw new Error("Не удалось подтвердить сохранение. Проверьте список записей.");
    }
    return true;
  }

  useEffect(() => {
    const controller = new AbortController();
    loadCatalog(controller.signal).then(setCatalog).catch(() => {
      if (!controller.signal.aborted) setError("Не удалось загрузить данные. Проверьте доступность API.");
    });
    return () => controller.abort();
  }, [attempt]);

  function selectRecord(record: Selection) {
    setSelection(record);
    setError("");
    setNotice("");
  }

  async function save(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    if (!selection || saving) return;
    const data = new FormData(formEvent.currentTarget);
    const description = data.get("description");
    const payload = resource === "events"
      ? {
          title: data.get("title"),
          description,
          category: data.get("category"),
          startsAt: `${data.get("startsAt")}:00+03:00`,
          venueId: Number(data.get("venueId")),
          organizerId: Number(data.get("organizerId")),
        }
      : { name: data.get("name"), description, ...(resource === "venues" && { address: data.get("address") }) };

    const parsed = schemas[resource].safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }

    setSaving(true);
    setError("");
    try {
      const path = selection === "new" ? `/api/${resource}` : `/api/${resource}/${selection.id}`;
      if (!await write(path, selection === "new" ? "POST" : "PUT", JSON.stringify(parsed.data))) return;

      setSelection(null);
      setNotice("Запись сохранена.");
      try {
        setCatalog(await loadCatalog());
      } catch {
        setCatalog(null);
        setError("Запись сохранена. Не удалось обновить список.");
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Не удалось сохранить запись.");
    } finally {
      setSaving(false);
    }
  }

  const item = selection === "new" ? null : selection;

  async function deleteRecord(id: number) {
    if (saving || !window.confirm("Удалить запись? Восстановить её не получится.")) return;
    setSaving(true);
    setError("");
    try {
      if (!await write(`/api/${resource}/${id}`, "DELETE")) return;
      setSelection(null);
      setNotice("Запись удалена.");
      try {
        setCatalog(await loadCatalog());
      } catch {
        setCatalog(null);
        setError("Запись удалена. Не удалось обновить список.");
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Не удалось удалить запись.");
    } finally {
      setSaving(false);
    }
  }
  const event = item && "title" in item ? item : null;
  const readyForEvent = !!catalog?.venues.length && !!catalog.organizers.length;

  return <div>
    <header className={`${shared.header} ${styles.editorHeader}`}>
      <a className={shared.brand} href="/">НА ВЫХОД<span>↗</span></a>
      <div className={styles.formActions}>
        <a className={shared.editorLink} href="/" target="_blank" rel="noopener">Открыть афишу ↗</a>
        <button type="button" className={shared.secondaryButton} disabled={saving} onClick={() => logout()}>Выйти</button>
      </div>
    </header>
    <main className={styles.editorMain}>
      <h1>Бэкофис<span>.</span></h1>
      <nav className={shared.filters} aria-label="Тип записи">
        {resources.map((key) => <button key={key} type="button" aria-pressed={resource === key} disabled={saving}
          onClick={() => { setResource(key); selectRecord(null); if (!catalog) setAttempt(attempt + 1); }}>
          {labels[key]}
        </button>)}
      </nav>
      {notice && <p className={styles.editorNotice} role="status">{notice}</p>}
      {!catalog ? <div className={shared.notice} role={error ? "alert" : "status"}>
        {error || "Загрузка записей…"}
        {error && <button className={`${shared.button} ${styles.retry}`} type="button" onClick={() => { setError(""); setAttempt(attempt + 1); }}>Повторить</button>}
      </div> : <div className={styles.editorGrid}>
        <section className={styles.editorPanel}>
          <div className={styles.panelHeading}>
            <h2>{labels[resource]}</h2>
            <button type="button" className={shared.button} disabled={saving || (resource === "events" && !readyForEvent)}
              onClick={() => selectRecord("new")}>+ Добавить</button>
          </div>
          {resource === "events" && !readyForEvent && <p className={styles.panelMessage}>Сначала добавьте площадку и организатора.</p>}
          {catalog[resource].length ? <ul className={styles.recordList}>
            {catalog[resource].map((record) => <li key={record.id}>
              <button type="button" disabled={saving} aria-pressed={item?.id === record.id} onClick={() => selectRecord(record)}>
                <span>
                  <strong>{"title" in record ? record.title : record.name}</strong>
                  {"title" in record && <small>{eventDate(record.startsAt)} · {record.venue.name}</small>}
                  {"address" in record && <small>{record.address}</small>}
                </span>
                <span aria-hidden="true">→</span>
              </button>
            </li>)}
          </ul> : <p className={styles.panelMessage}>Записей пока нет.</p>}
        </section>

        {selection && <section className={`${styles.editorPanel} ${styles.formPanel}`}>
          <h2>{selection === "new" ? `Добавить ${single[resource]}` : `Редактировать ${single[resource]}`}</h2>
          <form onSubmit={save} key={`${resource}-${item?.id ?? "new"}`}>
            {resource === "events" ? <>
              <label>Название<input name="title" defaultValue={event?.title} required minLength={2} maxLength={120} /></label>
              <label>Категория<select name="category" defaultValue={event?.category ?? "music"}>
                {Object.entries(categories).map(([key, title]) => <option value={key} key={key}>{title}</option>)}
              </select></label>
              <label>Дата и время (МСК)<input type="datetime-local" name="startsAt" min="1900-01-01T00:00" max="9999-12-31T23:59"
                required defaultValue={event ? localDate(event.startsAt) : undefined} /></label>
              <label>Площадка<select name="venueId" required defaultValue={event?.venueId ?? ""}>
                <option value="" disabled>Выберите площадку</option>
                {catalog.venues.map((venue) => <option value={venue.id} key={venue.id}>{venue.name}</option>)}
              </select></label>
              <label>Организатор<select name="organizerId" required defaultValue={event?.organizerId ?? ""}>
                <option value="" disabled>Выберите организатора</option>
                {catalog.organizers.map((organizer) => <option value={organizer.id} key={organizer.id}>{organizer.name}</option>)}
              </select></label>
            </> : <>
              <label>Название<input name="name" defaultValue={item && "name" in item ? item.name : undefined}
                required minLength={2} maxLength={120} /></label>
              {resource === "venues" && <label>Адрес<input name="address" defaultValue={item && "address" in item && typeof item.address === "string" ? item.address : undefined}
                required minLength={3} maxLength={240} /></label>}
            </>}
            <label>Описание<textarea name="description" rows={4} defaultValue={item?.description} required maxLength={2500} /></label>
            {error && <p className={styles.formError} role="alert">{error}</p>}
            <div className={styles.formActions}>
              <button className={shared.button} disabled={saving}>{saving ? "Сохранение…" : "Сохранить"}</button>
              <button className={shared.secondaryButton} type="button" disabled={saving} onClick={() => selectRecord(null)}>Отмена</button>
              {item && <button className={shared.secondaryButton} type="button" disabled={saving}
                onClick={() => deleteRecord(item.id)}>Удалить</button>}
            </div>
          </form>
        </section>}
      </div>}
    </main>
  </div>;
}
