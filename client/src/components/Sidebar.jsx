import { Clock, Save, SlidersHorizontal, UserRound } from "lucide-react";
import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function Sidebar({ open, onClose }) {
  const { user, savePreferences } = useAuth();
  const [form, setForm] = useState({
    revisionTime: user.preferences?.revisionTime || "18:00",
    difficulty: user.preferences?.difficulty || "Medium",
    dailyStudyMinutes: user.preferences?.dailyStudyMinutes || 45
  });
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    await savePreferences({
      ...form,
      dailyStudyMinutes: Number(form.dailyStudyMinutes)
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  return (
    <>
      <aside className={`sidebar ${open ? "is-open" : ""}`}>
        <div className="profile-block">
          <div className="avatar">{user.name?.slice(0, 1).toUpperCase()}</div>
          <div>
            <strong>{user.name}</strong>
            <span>{user.email}</span>
          </div>
        </div>

        <form className="preferences-form" onSubmit={handleSubmit}>
          <h2>
            <SlidersHorizontal size={18} />
            Preferences
          </h2>

          <label>
            <span>
              <Clock size={16} />
              Revision Time
            </span>
            <input
              type="time"
              value={form.revisionTime}
              onChange={(event) => setForm({ ...form, revisionTime: event.target.value })}
            />
          </label>

          <label>
            <span>
              <UserRound size={16} />
              Difficulty
            </span>
            <select
              value={form.difficulty}
              onChange={(event) => setForm({ ...form, difficulty: event.target.value })}
            >
              <option>Easy</option>
              <option>Medium</option>
              <option>Hard</option>
            </select>
          </label>

          <label>
            <span>Daily Study Time</span>
            <input
              type="number"
              min="10"
              max="360"
              step="5"
              value={form.dailyStudyMinutes}
              onChange={(event) => setForm({ ...form, dailyStudyMinutes: event.target.value })}
            />
          </label>

          <button className="primary-button" type="submit">
            <Save size={18} />
            {saved ? "Saved" : "Save"}
          </button>
        </form>
      </aside>
      <button className={`scrim ${open ? "is-open" : ""}`} onClick={onClose} aria-label="Close sidebar" />
    </>
  );
}
