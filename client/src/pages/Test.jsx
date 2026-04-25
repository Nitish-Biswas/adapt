import { ArrowLeft, CheckCircle2, Clock, Play } from "lucide-react";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import Layout from "../components/Layout";
import { api, getErrorMessage } from "../services/api";

export default function Test() {
  const { subjectId } = useParams();
  const [searchParams] = useSearchParams();
  const mode = searchParams.get("mode") === "instant" ? "instant" : "daily";
  const [session, setSession] = useState(null);
  const [setup, setSetup] = useState({
    questionCount: mode === "instant" ? 4 : 6,
    timeLimitMinutes: mode === "instant" ? 10 : 30
  });
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(null);
  const generatedKeyRef = useRef("");
  const answersRef = useRef({});
  const submittingRef = useRef(false);

  useEffect(() => {
    const generationKey = `${subjectId}:${mode}`;
    if (generatedKeyRef.current === generationKey) return;
    generatedKeyRef.current = generationKey;
    setSession(null);
    setSubmitted(null);
    setAnswers({});
    setError("");
    setLoading(false);
    setSubmitting(false);
    setRemainingSeconds(null);
    setSetup({
      questionCount: mode === "instant" ? 4 : 6,
      timeLimitMinutes: mode === "instant" ? 10 : 30
    });
  }, [subjectId, mode]);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  async function startTest(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data } = await api.post(`/tests/${subjectId}/generate`, {
        mode,
        questionCount: setup.questionCount,
        timeLimitMinutes: setup.timeLimitMinutes
      });
      setSession(data.testSession);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const submitTest = useCallback(
    async (event) => {
      event?.preventDefault();
      if (!session || submittingRef.current) return;

      submittingRef.current = true;
      setSubmitting(true);
      try {
        const payload = Object.entries(answersRef.current).map(([questionId, response]) => ({
          questionId,
          response
        }));
        const { data } = await api.post(`/tests/${session._id}/submit`, { answers: payload });
        setSubmitted(data.testSession);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [session]
  );

  useEffect(() => {
    if (!session || submitted) return undefined;

    const startedAt = new Date(session.createdAt || session.date).getTime();
    const limitSeconds = Number(session.timeLimitMinutes || setup.timeLimitMinutes || 10) * 60;
    const calculateRemaining = () =>
      Math.max(0, limitSeconds - Math.floor((Date.now() - startedAt) / 1000));

    setRemainingSeconds(calculateRemaining());
    const interval = window.setInterval(() => {
      const nextRemaining = calculateRemaining();
      setRemainingSeconds(nextRemaining);

      if (nextRemaining <= 0) {
        window.clearInterval(interval);
        submitTest();
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [session, setup.timeLimitMinutes, submitted, submitTest]);

  function updateAnswer(questionId, response) {
    setAnswers((current) => ({ ...current, [questionId]: response }));
  }

  function formatTime(seconds) {
    if (seconds === null) return "--:--";

    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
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
        {session && !submitted && (
          <div className={`test-timer ${remainingSeconds <= 60 ? "urgent" : ""}`}>
            <Clock size={18} />
            <span>{formatTime(remainingSeconds)}</span>
          </div>
        )}
      </section>

      {error && <div className="form-error">{error}</div>}
      {loading && <div className="screen-loader">Generating your test...</div>}

      {!session && !loading && (
        <form className="test-setup" onSubmit={startTest}>
          <div>
            <p className="eyebrow">Test Setup</p>
            <h2>Choose your test size</h2>
            <p className="muted-copy">
              Set the number of questions and the time limit before the test begins.
            </p>
          </div>

          <label>
            Number of Questions
            <input
              type="number"
              min="1"
              max="30"
              value={setup.questionCount}
              onChange={(event) =>
                setSetup({ ...setup, questionCount: Number(event.target.value) })
              }
            />
          </label>

          <label>
            Time Limit in Minutes
            <input
              type="number"
              min="1"
              max="180"
              value={setup.timeLimitMinutes}
              onChange={(event) =>
                setSetup({ ...setup, timeLimitMinutes: Number(event.target.value) })
              }
            />
          </label>

          <button className="primary-button" type="submit">
            <Play size={18} />
            Start Test
          </button>
        </form>
      )}

      {session && !submitted && (
        <form className="test-form" onSubmit={submitTest}>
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
                        onChange={(event) => updateAnswer(question._id, event.target.value)}
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <textarea
                  rows="4"
                  placeholder="Write a concise answer"
                  onChange={(event) => updateAnswer(question._id, event.target.value)}
                />
              )}
            </article>
          ))}
          <button className="primary-button" type="submit">
            <CheckCircle2 size={18} />
            {submitting ? "Submitting..." : "Submit Test"}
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
