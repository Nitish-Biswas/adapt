import { ArrowLeft, FileText, Sparkles, Zap } from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Layout from "../components/Layout";
import UploadModal from "../components/UploadModal";
import { api, getErrorMessage } from "../services/api";

export default function Subject() {
  const { subjectId } = useParams();
  const [subject, setSubject] = useState(null);
  const [notes, setNotes] = useState([]);
  const [dailyRevision, setDailyRevision] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [error, setError] = useState("");

  async function loadSubject() {
    const { data } = await api.get(`/subjects/${subjectId}`);
    setSubject(data.subject);
    setNotes(data.notes);
    setDailyRevision(data.dailyRevision);
  }

  useEffect(() => {
    loadSubject().catch((err) => setError(getErrorMessage(err)));
  }, [subjectId]);

  const groupedNotes = useMemo(() => {
    return notes.reduce((acc, note) => {
      const topics = note.extractedTopics.length ? note.extractedTopics : [{ topic: "Unsorted" }];
      topics.forEach((topic) => {
        acc[topic.topic] = acc[topic.topic] || [];
        acc[topic.topic].push(note);
      });
      return acc;
    }, {});
  }, [notes]);

  async function uploadNotes(_subject, file) {
    const formData = new FormData();
    formData.append("note", file);
    await api.post(`/notes/${subjectId}/upload`, formData);
    await loadSubject();
  }

  if (!subject) {
    return (
      <Layout>
        <div className="screen-loader">{error || "Loading subject..."}</div>
      </Layout>
    );
  }

  const dailyAvailable = dailyRevision?.active && dailyRevision?.status !== "submitted";
  const dailyLabel =
    dailyRevision?.status === "submitted"
      ? "Daily Done"
      : dailyRevision?.status === "generated"
        ? "Continue Revise"
        : "Revise";

  return (
    <Layout>
      <section className="page-heading">
        <div>
          <Link className="inline-link" to="/dashboard">
            <ArrowLeft size={16} />
            Dashboard
          </Link>
          <div className="title-with-chip">
            <h1>{subject.name}</h1>
            <span>{String(subject.semester).toLowerCase().includes("semester") ? subject.semester : `Semester ${subject.semester}`}</span>
          </div>
        </div>
        <div className="heading-actions">
          <button className="outline-button" type="button" onClick={() => setUploadOpen(true)}>
            <FileText size={18} />
            Upload Notes
          </button>
          <Link
            className={`primary-button ${dailyAvailable ? "" : "disabled"}`}
            to={`/subjects/${subjectId}/test?mode=daily`}
          >
            <Sparkles size={18} />
            {dailyLabel}
          </Link>
          <Link className="outline-button" to={`/subjects/${subjectId}/test?mode=instant`}>
            <Zap size={18} />
            Test Now
          </Link>
        </div>
      </section>

      {error && <div className="form-error">{error}</div>}

      <section className="topic-list">
        {Object.entries(groupedNotes).length ? (
          Object.entries(groupedNotes).map(([topic, files]) => (
            <article key={topic} className="topic-section">
              <h2>{topic}</h2>
              <div className="note-list">
                {files.map((note) => (
                  <div className="note-row" key={`${topic}-${note._id}`}>
                    <FileText size={18} />
                    <div>
                      <strong>{note.originalName}</strong>
                      <span>{new Date(note.uploadDate).toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ))
        ) : (
          <section className="empty-state">
            <h2>No notes uploaded</h2>
            <p>Upload PDFs or images and Adapt will organize them by extracted topic.</p>
          </section>
        )}
      </section>

      {uploadOpen && (
        <UploadModal subject={subject} onClose={() => setUploadOpen(false)} onUpload={uploadNotes} />
      )}
    </Layout>
  );
}
