import React, { useEffect, useState } from "react";
import { Projects, Tasks, Labels } from "./api";

const StatusCols = [
  { key: "BACKLOG", name: "Backlog" },
  { key: "IN_PROGRESS", name: "In Progress" },
  { key: "DONE", name: "Done" },
];

export default function App() {
  const [projects, setProjects] = useState([]);
  const [labels, setLabels] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [showModal, setShowModal] = useState(false);

  async function refresh() {
    const [ps, ls] = await Promise.all([Projects.list(), Labels.list()]);
    setProjects(ps);
    setLabels(ls);
    const defaultProject = ps[0]?.id ?? null;
    setActiveProject(defaultProject);
    if (defaultProject) {
      const ts = await Tasks.list({ projectId: defaultProject });
      setTasks(ts);
    }
  }

  useEffect(() => { refresh(); }, []);

  useEffect(() => {
    if (activeProject) {
      Tasks.list({ projectId: activeProject }).then(setTasks);
    }
  }, [activeProject]);

  return (
    <div className="h-screen flex">
      <Sidebar projects={projects} activeProject={activeProject} onProject={(id)=>setActiveProject(id)} />
      <main className="flex-1 p-6 overflow-auto">
        <TopBar onAdd={()=>setShowModal(true)} />
        <Kanban tasks={tasks} labels={labels}
          onDrop={async (id, status)=>{
            await Tasks.move(id, status);
            const ts = await Tasks.list({ projectId: activeProject });
            setTasks(ts);
          }}
        />
      </main>

      {showModal && (
        <TaskModal
          projects={projects}
          labels={labels}
          defaultProjectId={activeProject}
          onClose={()=>setShowModal(false)}
          onCreated={async ()=>{
            setShowModal(false);
            const ts = await Tasks.list({ projectId: activeProject });
            setTasks(ts);
          }}
        />
      )}
    </div>
  );
}

function Sidebar({ projects, activeProject, onProject }) {
  return (
    <aside className="w-64 border-r bg-white p-4 space-y-2">
      <div className="text-xl font-semibold mb-4">MyPM</div>
      <div className="text-sm text-gray-500 uppercase tracking-wide">Projects</div>
      <div className="space-y-1">
        {projects.map(p => (
          <button key={p.id}
            onClick={()=>onProject(p.id)}
            className={`w-full text-left px-3 py-2 rounded-lg hover:bg-gray-100 transition ${activeProject===p.id ? "bg-gray-100" : ""}`}>
            <span className="inline-block w-2 h-2 rounded-full mr-2 align-middle" style={{ background:p.color }} />
            {p.name}
          </button>
        ))}
      </div>
    </aside>
  );
}

function TopBar({ onAdd }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div>
        <h1 className="text-2xl font-bold">Board</h1>
        <p className="text-gray-500 text-sm">Drag tasks across columns to update status.</p>
      </div>
      <div className="flex gap-2">
        <button onClick={onAdd} className="px-3 py-2 rounded-xl bg-black text-white hover:opacity-90">+ New Task</button>
      </div>
    </div>
  );
}

function Kanban({ tasks, labels, onDrop }) {
  const grouped = StatusCols.map(c => ({
    ...c,
    tasks: tasks.filter(t => t.status === c.key)
  }));

  return (
    <div className="grid grid-cols-3 gap-4">
      {grouped.map(col => (
        <Column key={col.key} title={col.name}
          onDrop={(taskId)=>onDrop(taskId, col.key)}>
          {col.tasks.map(t => <TaskCard key={t.id} task={t} labels={labels} />)}
        </Column>
      ))}
    </div>
  );
}

function Column({ title, children, onDrop }) {
  function allowDrop(e){ e.preventDefault(); }
  function handleDrop(e){
    e.preventDefault();
    const id = Number(e.dataTransfer.getData("taskId"));
    onDrop(id);
  }
  return (
    <div className="bg-gray-100 rounded-2xl p-3 min-h-[60vh]"
         onDragOver={allowDrop} onDrop={handleDrop}>
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-semibold">{title}</h2>
      </div>
      <div className="space-y-3">
        {children}
      </div>
    </div>
  );
}

function TaskCard({ task }) {
  function drag(e){ e.dataTransfer.setData("taskId", String(task.id)); }
  const date = task.dueDate ? new Date(task.dueDate) : null;
  return (
    <div draggable onDragStart={drag}
      className="bg-white rounded-xl p-3 shadow-sm border hover:shadow-md transition">
      <div className="text-sm font-medium">{task.title}</div>
      {task.description && <div className="text-xs text-gray-500 mt-1 line-clamp-2">{task.description}</div>}
      <div className="flex items-center justify-between mt-2">
        <span className={`text-[10px] px-2 py-0.5 rounded-full border
          ${task.priority==="HIGH" ? "border-red-400" : task.priority==="LOW" ? "border-green-400" : "border-amber-300"}`}>
          {task.priority}
        </span>
        {date && <span className="text-xs text-gray-500">{date.toLocaleDateString()}</span>}
      </div>
    </div>
  );
}

function TaskModal({ projects, labels, defaultProjectId, onClose, onCreated }) {
  const [form, setForm] = useState({
    title: "", description: "", projectId: defaultProjectId,
    status: "BACKLOG", dueDate: "", priority: "MEDIUM", labelIds: []
  });

  async function submit(e){
    e.preventDefault();
    await Tasks.create({
      ...form,
      projectId: Number(form.projectId),
      labelIds: form.labelIds
    });
    onCreated();
  }

  function toggleLabel(id){
    setForm(f => ({
      ...f,
      labelIds: f.labelIds.includes(id) ? f.labelIds.filter(x => x !== id) : [...f.labelIds, id]
    }));
  }

  return (
    <div className="fixed inset-0 bg-black/40 grid place-items-center p-4">
      <form onSubmit={submit} className="bg-white w-full max-w-xl rounded-2xl p-5 space-y-3">
        <div className="text-lg font-semibold">New Task</div>
        <input className="w-full border rounded-lg px-3 py-2" placeholder="Title"
          value={form.title} onChange={e=>setForm({...form, title:e.target.value})} required />
        <textarea className="w-full border rounded-lg px-3 py-2" placeholder="Description"
          value={form.description} onChange={e=>setForm({...form, description:e.target.value})} />
        <div className="grid grid-cols-2 gap-3">
          <select className="border rounded-lg px-3 py-2" value={form.projectId ?? ""}
            onChange={e=>setForm({...form, projectId: Number(e.target.value)})} required>
            <option value="" disabled>Select project</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select className="border rounded-lg px-3 py-2" value={form.status}
            onChange={e=>setForm({...form, status:e.target.value})}>
            <option>BACKLOG</option><option>IN_PROGRESS</option><option>DONE</option>
          </select>
          <input type="date" className="border rounded-lg px-3 py-2"
            value={form.dueDate} onChange={e=>setForm({...form, dueDate:e.target.value})} />
          <select className="border rounded-lg px-3 py-2" value={form.priority}
            onChange={e=>setForm({...form, priority:e.target.value})}>
            <option>LOW</option><option>MEDIUM</option><option>HIGH</option>
          </select>
        </div>
        <div className="flex gap-2 flex-wrap">
          {labels.map(l => (
            <button type="button" key={l.id} onClick={()=>toggleLabel(l.id)}
              className={`text-xs px-2 py-1 rounded-full border ${form.labelIds.includes(l.id) ? "bg-gray-900 text-white" : "bg-white"}`}>
              {l.name}
            </button>
          ))}
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-3 py-2 rounded-xl border">Cancel</button>
          <button className="px-3 py-2 rounded-xl bg-black text-white">Create</button>
        </div>
      </form>
    </div>
  );
}
