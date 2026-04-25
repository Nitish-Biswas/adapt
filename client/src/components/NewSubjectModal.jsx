import { X } from "lucide-react";
import React, { useState } from "react";

const colors = ["#b7791f", "#3d7c75", "#8f4664", "#496a9a", "#657a3f"];

export default function NewSubjectModal({ onClose, onCreate }) {
  const [form, setForm] = useState({ name: "", semester: "", color: colors[0] });

  async function handleSubmit(event) {
    event.preventDefault();
    await onCreate(form);
    onClose();
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <form className="modal" onSubmit={handleSubmit}>
        <div className="modal-header">
          <h2>New Subject</h2>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <label>
          Subject name
          <input
            required
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            placeholder="Data Structures"
          />
        </label>
        <label>
          Semester
          <input
            required
            value={form.semester}
            onChange={(event) => setForm({ ...form, semester: event.target.value })}
            placeholder="Semester 3"
          />
        </label>
        <div className="swatches" role="radiogroup" aria-label="Subject color">
          {colors.map((color) => (
            <button
              key={color}
              className={`swatch ${form.color === color ? "selected" : ""}`}
              style={{ background: color }}
              type="button"
              onClick={() => setForm({ ...form, color })}
              aria-label={`Use color ${color}`}
            />
          ))}
        </div>
        <button className="primary-button" type="submit">
          Create Subject
        </button>
      </form>
    </div>
  );
}
