"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { api, Project, Scene } from "@/lib/api";

const icons: Record<string, string> = { draft: "◷", storyboard: "▤", ready: "✓" };

export default function Dashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [audience, setAudience] = useState("High school students");
  const [prompt, setPrompt] = useState("");
  const selected = useMemo(() => projects.find((project) => project.id === selectedId) ?? projects[0] ?? null, [projects, selectedId]);

  const refresh = useCallback(async () => {
    try {
      setError("");
      const data = await api.projects();
      setProjects(data);
      setSelectedId((current) => current && data.some((p) => p.id === current) ? current : data[0]?.id ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reach the API. Is the backend running?");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function createProject(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    try {
      const project = await api.createProject({ title: title.trim(), topic: topic.trim(), audience });
      setProjects((current) => [project, ...current]);
      setSelectedId(project.id);
      setShowCreate(false); setTitle(""); setTopic(""); setNotice("Your project is ready for its first storyboard.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create project"); }
    finally { setBusy(false); }
  }

  async function generate(event: FormEvent) {
    event.preventDefault();
    if (!selected || !prompt.trim()) return;
    setBusy(true); setError("");
    try {
      const updated = await api.generate(selected.id, { topic: prompt.trim(), audience: selected.audience, scene_count: 5 });
      setProjects((current) => current.map((p) => p.id === updated.id ? updated : p));
      setNotice("Storyboard drafted. Review and personalize every scene before recording.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not draft storyboard"); }
    finally { setBusy(false); }
  }

  async function saveScene(scene: Scene, narration: string) {
    if (!selected) return;
    try {
      const updated = await api.updateScene(selected.id, { ...scene, narration });
      setProjects((current) => current.map((p) => p.id === selected.id ? { ...p, scenes: p.scenes.map((s) => s.id === updated.id ? updated : s) } : p));
      setNotice("Scene saved.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save scene"); }
  }

  async function exportVideo() {
    if (!selected) return;
    setBusy(true);
    try { const job = await api.createExport(selected.id); setNotice(`Export job ${job.id.slice(0, 8)} is queued. Video rendering will be available when a render worker is connected.`); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not queue export"); }
    finally { setBusy(false); }
  }

  async function removeProject() {
    if (!selected || !window.confirm(`Delete “${selected.title}”? This cannot be undone.`)) return;
    try { await api.deleteProject(selected.id); setProjects((current) => current.filter((p) => p.id !== selected.id)); setSelectedId(null); setNotice("Project deleted."); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not delete project"); }
  }

  return <main className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#home"><span className="brand-mark">e</span><span>edu<span className="brand-light">video</span></span><span className="brand-ai">AI</span></a>
      <div className="workspace-label">WORKSPACE</div>
      <button className="nav-item active"><span>▦</span> My studio</button>
      <button className="nav-item" onClick={() => setNotice("Your video library will appear here after rendering is connected.")}><span>▶</span> Video library</button>
      <button className="nav-item" onClick={() => setNotice("Brand kit settings are coming soon.")}><span>✳</span> Brand kit <span className="soon">SOON</span></button>
      <div className="side-divider" />
      <div className="workspace-label project-label">YOUR PROJECTS <button aria-label="Create project" onClick={() => setShowCreate(true)}>＋</button></div>
      <div className="project-list">{projects.map((p) => <button key={p.id} onClick={() => setSelectedId(p.id)} className={`project-link ${selected?.id === p.id ? "chosen" : ""}`}><span className="project-dot" />{p.title}</button>)}</div>
      <div className="sidebar-bottom"><div className="help-card"><span className="help-spark">✦</span><b>Made for curious minds.</b><p>Turn what you know into something they’ll remember.</p></div><div className="profile"><div className="avatar">E</div><div><b>Educator workspace</b><small>Free plan</small></div><span className="profile-menu">···</span></div></div>
    </aside>

    <section className="main-area">
      <header className="topbar"><div className="breadcrumb">My studio <span>/</span> <b>{selected?.title ?? "Welcome"}</b></div><div className="top-actions"><span className="plan-pill"><span /> FREE PLAN</span><button className="avatar small-avatar" title="Workspace profile">E</button></div></header>
      <div className="content">
        <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-star">✦</span> YOUR IDEAS, IN MOTION</div><h1>Make learning <em>unforgettable.</em></h1><p className="subtitle">What will you teach the world today?</p></div><button className="primary-button" onClick={() => setShowCreate(true)}><span>＋</span> New video</button></div>
        {error && <div className="alert error-alert"><span>!</span>{error}<button onClick={() => setError("")}>×</button></div>}
        {notice && <div className="alert notice-alert"><span>✓</span>{notice}<button onClick={() => setNotice("")}>×</button></div>}

        {loading ? <div className="empty-state"><div className="loader" />Loading your studio…</div> : !selected ? <div className="empty-state"><div className="empty-icon">✦</div><h2>Your next great lesson starts here.</h2><p>Create a project and turn a big idea into a clear, engaging video plan.</p><button className="primary-button" onClick={() => setShowCreate(true)}>＋ Create your first video</button></div> : <>
          <div className="section-heading"><div><h2>Studio overview</h2><p>Your creative space is ready when you are.</p></div><button className="text-button" onClick={refresh}>↻ Refresh</button></div>
          <div className="stat-grid"><div className="stat-card"><span className="stat-icon purple">▤</span><div><small>PROJECTS</small><strong>{projects.length.toString().padStart(2, "0")}</strong></div><span className="stat-note">in your studio</span></div><div className="stat-card"><span className="stat-icon yellow">✦</span><div><small>STORYBOARD SCENES</small><strong>{projects.reduce((sum, p) => sum + p.scenes.length, 0).toString().padStart(2, "0")}</strong></div><span className="stat-note">across all projects</span></div><div className="stat-card"><span className="stat-icon green">▶</span><div><small>VIDEO EXPORTS</small><strong>—</strong></div><span className="stat-note">rendering setup needed</span></div></div>

          <div className="builder-grid">
            <section className="panel idea-panel"><div className="panel-title"><div className="panel-icon">✦</div><div><h2>Start with an idea</h2><p>We’ll shape it into a video storyboard.</p></div><span className="ai-tag">AI ASSIST</span></div><form onSubmit={generate}><label htmlFor="idea">WHAT DO YOU WANT TO TEACH?</label><textarea id="idea" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="e.g. Explain how photosynthesis works, from sunlight to sugar…" required minLength={3} /><div className="prompt-hint"><span>✧</span> Be specific for a more helpful first draft</div><div className="idea-footer"><span>About 2 min to your first draft</span><button className="primary-button" disabled={busy || !prompt.trim()}>{busy ? "Working…" : <>Draft storyboard <span>→</span></>}</button></div></form></section>
            <section className="panel project-panel"><div className="project-cover"><div className="cover-orbit orbit-one"/><div className="cover-orbit orbit-two"/><span className="cover-icon">✺</span><span className="cover-caption">YOUR NEXT<br/>BIG IDEA</span><div className="cover-noise"/></div><div className="project-details"><div className="project-topline"><span className={`status-chip ${selected.status}`}>{icons[selected.status] ?? "◷"} {selected.status}</span><button className="kebab" onClick={removeProject} aria-label="Delete project">···</button></div><h3>{selected.title}</h3><p>{selected.topic || "Add an idea to get your storyboard started."}</p><div className="project-meta"><span>◷ {selected.scenes.length ? `${selected.scenes.length} scenes` : "Not started"}</span><span>·</span><span>{selected.audience}</span></div></div></section>
          </div>

          <div className="section-heading storyboard-heading"><div><h2>Your storyboard <span className="count-badge">{selected.scenes.length}</span></h2><p>Every great video is one clear idea at a time.</p></div>{selected.scenes.length > 0 && <button className="outline-button" disabled={busy} onClick={exportVideo}>▶ &nbsp; Queue video export</button>}</div>
          {selected.scenes.length === 0 ? <div className="story-empty"><span>▤</span><div><b>No scenes yet</b><p>Describe a lesson above and draft your first storyboard.</p></div></div> : <div className="scene-list">{selected.scenes.map((scene, index) => <SceneCard key={scene.id} scene={scene} index={index} onSave={saveScene} />)}</div>}
        </>}
        <footer className="footer"><span>© 2026 EduVideo AI</span><span>Made for educators, everywhere <b>✦</b></span></footer>
      </div>
    </section>

    {showCreate && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowCreate(false); }}><form className="modal" onSubmit={createProject}><button type="button" className="modal-close" onClick={() => setShowCreate(false)}>×</button><div className="modal-spark">✦</div><h2>A new idea takes shape.</h2><p>Give your video project a starting point. You can change these details later.</p><label htmlFor="title">PROJECT NAME</label><input id="title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. The secret life of plants" required maxLength={160} /><label htmlFor="topic">TOPIC <span>OPTIONAL</span></label><input id="topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="What is this lesson about?" maxLength={500} /><label htmlFor="audience">WHO IS THIS FOR?</label><select id="audience" value={audience} onChange={(e) => setAudience(e.target.value)}><option>High school students</option><option>Elementary students</option><option>College students</option><option>Adult learners</option><option>General audience</option></select><button className="primary-button modal-submit" disabled={busy}>{busy ? "Creating…" : "Create project →"}</button></form></div>}
  </main>;
}

function SceneCard({ scene, index, onSave }: { scene: Scene; index: number; onSave: (scene: Scene, narration: string) => void }) {
  const [text, setText] = useState(scene.narration);
  const [editing, setEditing] = useState(false);
  useEffect(() => setText(scene.narration), [scene.narration]);
  const colors = ["scene-lilac", "scene-peach", "scene-mint", "scene-sky", "scene-lemon"];
  return <article className="scene-card"><div className={`scene-art ${colors[index % colors.length]}`}><span className="scene-number">{String(index + 1).padStart(2, "0")}</span><span className="scene-symbol">{["✺", "◉", "✧", "◌", "✳"][index % 5]}</span><span className="scene-duration">◷ {scene.duration_seconds}s</span></div><div className="scene-body"><div className="scene-label">SCENE {String(index + 1).padStart(2, "0")}</div><h3>{scene.title}</h3><p className="visual-prompt"><b>VISUAL</b> {scene.visual_prompt}</p>{editing ? <><textarea className="edit-narration" value={text} onChange={(e) => setText(e.target.value)} /><div className="edit-actions"><button onClick={() => { setText(scene.narration); setEditing(false); }}>Cancel</button><button className="save-button" onClick={() => { onSave(scene, text); setEditing(false); }}>Save narration</button></div></> : <><p className="narration">“{scene.narration}”</p><button className="edit-button" onClick={() => setEditing(true)}>✎ &nbsp; Edit narration</button></>}</div></article>;
}
