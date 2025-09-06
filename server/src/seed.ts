import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const project = await prisma.project.upsert({
    where: { id: 1 },
    update: {},
    create: { name: "Personal", color: "#3A523F" }
  });

  const [p1, p2, p3] = await Promise.all([
    prisma.label.upsert({ where: { name: "quick" }, update: {}, create: { name: "quick", color: "#F59E0B" } }),
    prisma.label.upsert({ where: { name: "deep-work" }, update: {}, create: { name: "deep-work", color: "#6366F1" } }),
    prisma.label.upsert({ where: { name: "urgent" }, update: {}, create: { name: "urgent", color: "#EF4444" } }),
  ]);

  await prisma.task.createMany({
    data: [
      { title: "Plan sprint", description: "Outline priorities for the week", projectId: project.id, priority: "HIGH" },
      { title: "Fix landing page CLS", description: "Investigate LCP & CLS in Core Web Vitals", projectId: project.id, status: "IN_PROGRESS" },
      { title: "Book weekend trip", description: "Find flights/hotel", projectId: project.id, status: "BACKLOG", priority: "LOW" }
    ]
  });

  const task = await prisma.task.findFirst({ where: { title: "Plan sprint" }});
  if (task) {
    await prisma.taskLabel.createMany({ data: [
      { taskId: task.id, labelId: p2.id },
      { taskId: task.id, labelId: p3.id }
    ]});
  }
}

main().then(() => console.log("Seeded"))
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
