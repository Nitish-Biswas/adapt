import { Plus } from "lucide-react";
import React, { useEffect, useState } from "react";
import Layout from "../components/Layout";
import NewSubjectModal from "../components/NewSubjectModal";
import SubjectCard from "../components/SubjectCard";
import UploadModal from "../components/UploadModal";
import { useAuth } from "../context/AuthContext";
import { api, getErrorMessage } from "../services/api";

export default function Dashboard() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [newSubjectOpen, setNewSubjectOpen] = useState(false);
  const [uploadSubject, setUploadSubject] = useState(null);
  const [error, setError] = useState("");

  async function loadSubjects() {
    const { data } = await api.get("/subjects");
    setSubjects(data.subjects);
  }

  useEffect(() => {
    loadSubjects().catch((err) => setError(getErrorMessage(err)));
  }, []);

  async function createSubject(payload) {
    const { data } = await api.post("/subjects", payload);
    setSubjects((current) => [data.subject, ...current]);
  }

  async function uploadNotes(subject, file) {
    const formData = new FormData();
    formData.append("note", file);
    await api.post(`/notes/${subject._id}/upload`, formData);
    await loadSubjects();
  }

  return (
    <Layout>
      <section className="page-heading">
        <div>
          <p className="eyebrow">Student Dashboard</p>
          <h1>Your Subjects</h1>
          <p className="muted-copy">
            Revision window: {user.preferences?.revisionTime || "18:00"} for two hours.
          </p>
        </div>
        <button className="primary-button" type="button" onClick={() => setNewSubjectOpen(true)}>
          <Plus size={18} />
          New Subject
        </button>
      </section>

      {error && <div className="form-error">{error}</div>}

      {subjects.length ? (
        <section className="subject-grid">
          {subjects.map((subject) => (
            <SubjectCard
              key={subject._id}
              subject={subject}
              onUpload={setUploadSubject}
            />
          ))}
        </section>
      ) : (
        <section className="empty-state">
          <h2>No subjects yet</h2>
          <p>Create your first subject, then upload notes to begin adaptive revision.</p>
          <button className="primary-button" type="button" onClick={() => setNewSubjectOpen(true)}>
            <Plus size={18} />
            New Subject
          </button>
        </section>
      )}

      {newSubjectOpen && (
        <NewSubjectModal onClose={() => setNewSubjectOpen(false)} onCreate={createSubject} />
      )}
      {uploadSubject && (
        <UploadModal
          subject={uploadSubject}
          onClose={() => setUploadSubject(null)}
          onUpload={uploadNotes}
        />
      )}
    </Layout>
  );
}
