import express from "express";
import cors from "cors";
import morgan from "morgan";
import { PrismaClient, Prisma } from "@prisma/client";
import { z } from "zod";

type Status = "BACKLOG" | "IN_PROGRESS" | "DONE";

const app = express();
const prisma = new PrismaClient();

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());
app.use(morgan("dev"));

const createProjectSchema = z.object({
  name: z.string().min(1),
  color: z.string().optional()
});

const createTaskSchema = z.object({
  title: z.string().min(1),
  description: z.string().default(""),
  projectId: z.number().int(),
  status: z.enum(["BACKLOG", "IN_PROGRESS", "DONE"]).default("BACKLOG"),
  dueDate: z.string().optional(), // ISO input; parsed to Date server-side
  priority: z.enum(["LOW","MEDIUM","HIGH"]).default("MEDIUM"),
  labelIds: z.array(z.number().int()).optional()
});

const updateTaskSchema = createTaskSchema.partial();

app.get("/health", (_req, res) => res.json({ ok: true }));

app.get("/projects", async (_req, res) => {
  const projects = await prisma.project.findMany({ orderBy: { id: "asc" } });
  res.json(projects);
});

app.post("/projects", async (req, res) => {
  const parsed = createProjectSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error);
  const { name, color } = parsed.data;
  const project = await prisma.project.create({ data: { name, color: color ?? "#3b82f6" }});
  res.status(201).json(project);
});

app.get("/labels", async (_req, res) => {
  const labels = await prisma.label.findMany({ orderBy: { name: "asc" }});
  res.json(labels);
});

app.post("/labels", async (req, res) => {
  const { name, color } = req.body;
  if (!name) return res.status(400).json({ message: "name required" });
  const label = await prisma.label.create({ data: { name, color: color ?? "#10b981" }});
  res.status(201).json(label);
});

app.get("/tasks", async (req, res) => {
  const { projectId, status, q, labelId, due, sort } = req.query;
  const where: any = {};
  if (projectId) where.projectId = Number(projectId);
  if (status) where.status = status;
  if (q) where.title = { contains: String(q), mode: "insensitive" };
  if (labelId) where.labels = { some: { labelId: Number(labelId) } };
  if (due === "today") {
    const start = new Date(); start.setHours(0,0,0,0);
    const end = new Date(); end.setHours(23,59,59,999);
    where.dueDate = { gte: start, lte: end };
  }
  const orderBy: Prisma.TaskOrderByWithRelationInput[] =
  sort === "due"
    ? [{ dueDate: "asc" }, { id: "desc" }]
    : [{ updatedAt: "desc" }];
  const tasks = await prisma.task.findMany({
    where,
    orderBy,
    include: { labels: { include: { label: true }}, project: true }
  });
  res.json(tasks);
});

app.post("/tasks", async (req, res) => {
  const parsed = createTaskSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error);
  const { title, description, projectId, status, dueDate, priority, labelIds } = parsed.data;
  const task = await prisma.task.create({
    data: {
      title, description, projectId, status,
      dueDate: dueDate ? new Date(dueDate) : null,
      priority,
      labels: labelIds && labelIds.length ? {
        create: labelIds.map(id => ({ labelId: id }))
      } : undefined
    },
    include: { labels: { include: { label: true }}, project: true }
  });
  res.status(201).json(task);
});

app.patch("/tasks/:id", async (req, res) => {
  const id = Number(req.params.id);
  const parsed = updateTaskSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error);

  const { labelIds, ...rest } = parsed.data as any;
  const data: any = { ...rest };
  if (rest.dueDate) data.dueDate = new Date(rest.dueDate);

  if (Array.isArray(labelIds)) {
    await prisma.taskLabel.deleteMany({ where: { taskId: id }});
    data.labels = { create: labelIds.map((lid: number) => ({ labelId: lid })) };
  }

  const task = await prisma.task.update({
    where: { id },
    data,
    include: { labels: { include: { label: true }}, project: true }
  });
  res.json(task);
});

app.delete("/tasks/:id", async (_req, res) => {
  const id = Number((_req.params as any).id);
  await prisma.task.delete({ where: { id }});
  res.status(204).send();
});

app.post("/tasks/:id/move", async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body as { status: Status };
  if (!["BACKLOG","IN_PROGRESS","DONE"].includes(String(status))) {
    return res.status(400).json({ message: "invalid status" });
  }
  const task = await prisma.task.update({ where: { id }, data: { status } });
  res.json(task);
});

const PORT = 4000;
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
