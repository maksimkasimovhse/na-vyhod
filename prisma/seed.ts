import { prisma } from "../server/db";

const examples = [
  {
    title: "Джаз после восьми",
    description: "Контрабас, саксофон и импровизация. Трио сыграет джазовые стандарты и пару собственных композиций.",
    category: "music",
    days: 2,
    time: "20:00",
    venue: {
      name: "Клуб «Смена»",
      address: "ул. Рождественская, 24",
      description: "Камерная сцена на Рождественской улице.",
    },
    organizer: {
      name: "Нижний Джаз",
      description: "Музыкальное объединение, которое устраивает камерные концерты и джемы.",
    },
  },
  {
    title: "Город крупным планом",
    description: "Выставка о том, как меняется Нижний Новгород, если смотреть на него с уровня улицы. В экспозиции — снимки трёх местных фотографов.",
    category: "art",
    days: 3,
    time: "17:00",
    venue: {
      name: "Галерея «Цех»",
      address: "ул. Ильинская, 68",
      description: "Выставочное пространство для локальных художников и открытых лекций.",
    },
    organizer: {
      name: "Открытая мастерская",
      description: "Команда художников и кураторов из Нижнего Новгорода.",
    },
  },
  {
    title: "Кино в темноте",
    description: "Вечер короткого метра. После показа поговорим о фильмах с куратором программы.",
    category: "cinema",
    days: 4,
    time: "19:30",
    venue: {
      name: "Кинозал «Луч»",
      address: "ул. Большая Покровская, 33",
      description: "Небольшой зал для авторского кино и встреч после сеансов.",
    },
    organizer: {
      name: "Киноклуб «Кадр»",
      description: "Сообщество любителей кино с регулярными показами и обсуждениями.",
    },
  },
];

try {
  await prisma.$transaction(async (tx) => {
    const marker = await tx.demoSeed.createMany({ data: [{ id: 1 }], skipDuplicates: true });
    if (!marker.count) return;

    const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Moscow" }).format();
    for (const { days, time, venue, organizer, ...event } of examples) {
      const startsAt = new Date(`${today}T${time}:00+03:00`);
      startsAt.setUTCDate(startsAt.getUTCDate() + days);
      await tx.event.create({
        data: {
          ...event,
          startsAt,
          venue: { create: venue },
          organizer: { create: organizer },
        },
      });
    }
  });
} finally {
  await prisma.$disconnect();
}
