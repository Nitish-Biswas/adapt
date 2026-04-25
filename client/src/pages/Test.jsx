import { ArrowLeft, CheckCircle2 } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import Layout from "../components/Layout";
import { api, getErrorMessage } from "../services/api";

export default function Test() {
  const { subjectId } = useParams();
  const [searchParams] = useSearchParams();
  const mode = searchParams.get("mode") === "instant" ? "instant" : "daily";
  const [session, setSession] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(null);
  const [error, setError] = useState("");
  const generatedKeyRef = useRef("");

  useEffect(() => {
    const generationKey = `${subjectId}:${mode}`;
    if (generatedKeyRef.current === generationKey) return;
    generatedKeyRef.current = generationKey;
    setSession(null);
    setSubmitted(null);
    setAnswers({});
    setError("");

    api
      .post(`/tests/${subjectId}/generate`, { mode })
      .then(({ data }) => setSession(data.testSession))
      .catch((err) => setError(getErrorMessage(err)));
  }, [subjectId, mode]);

  async function handleSubmit(event) {
    event.preventDefault();
    const payload = Object.entries(answers).map(([questionId, response]) => ({ questionId, response }));
    const { data } = await api.post(`/tests/${session._id}/submit`, { answers: payload });
    setSubmitted(data.testSession);
  }

  return (
    <Layout>
      <section className="page-heading">
        <div>
          <Link className="inline-link" to={`/subjects/${subjectId}`}>
            <ArrowLeft size={16} />
            Subject
          </Link>
          <h1>{mode === "instant" ? "Mini Test Now" : "Daily Mock Test"}</h1>
          <p className="muted-copy">
            {mode === "instant"
              ? "A short test generated immediately from your notes and weak areas."
              : "Questions adapt from notes, preferences, and prior weak areas."}
          </p>
        </div>
      </section>

      {error && <div className="form-error">{error}</div>}
      {!session && !error && <div className="screen-loader">Generating your test...</div>}

      {session && !submitted && (
        <form className="test-form" onSubmit={handleSubmit}>
          {session.questions.map((question, index) => (
            <article className="question-card" key={question._id}>
              <div className="question-meta">
                <span>Question {index + 1}</span>
                <span>{question.topic}</span>
                <span>{question.difficulty}</span>
              </div>
              <h2>{question.prompt}</h2>
              {question.type === "mcq" ? (
                <div className="option-list">
                  {question.options.map((option) => (
                    <label key={option} className="option-row">
                      <input
                        type="radio"
                        name={question._id}
                        value={option}
                        onChange={(event) =>
                          setAnswers({ ...answers, [question._id]: event.target.value })
                        }
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <textarea
                  rows="4"
                  placeholder="Write a concise answer"
                  onChange={(event) => setAnswers({ ...answers, [question._id]: event.target.value })}
                />
              )}
            </article>
          ))}
          <button className="primary-button" type="submit">
            <CheckCircle2 size={18} />
            Submit Test
          </button>
        </form>
      )}

      {submitted && (
        <section className="result-panel">
          <p className="eyebrow">Submitted</p>
          <h2>{submitted.score}%</h2>
          <p>
            Weak areas: {submitted.weakTopics.length ? submitted.weakTopics.join(", ") : "none marked today"}.
          </p>
          <Link className="primary-button" to={`/subjects/${subjectId}/report`}>
            View Analysis
          </Link>
        </section>
      )}
    </Layout>
  );
}
