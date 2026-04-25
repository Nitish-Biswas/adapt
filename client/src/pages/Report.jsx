import { ArrowLeft, Award, ClipboardCheck, Target, TrendingUp } from "lucide-react";
import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import Layout from "../components/Layout";
import { api, getErrorMessage } from "../services/api";

function formatPercent(value) {
  return value === null || value === undefined ? "New" : `${value}%`;
}

export default function Report() {
  const { subjectId } = useParams();
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(`/reports/${subjectId}`)
      .then(({ data }) => setReport(data))
      .catch((err) => setError(getErrorMessage(err)));
  }, [subjectId]);

  if (!report) {
    return (
      <Layout>
        <div className="screen-loader">{error || "Building report..."}</div>
      </Layout>
    );
  }

  const scoreData = report.scores.map((item) => ({
    ...item,
    date: new Date(item.date).toLocaleDateString()
  }));
  const summaryCards = [
    {
      label: "Tests Completed",
      value: report.summary.testsCompleted,
      icon: ClipboardCheck
    },
    {
      label: "Average Score",
      value: formatPercent(report.summary.averageScore),
      icon: Target
    },
    {
      label: "Best Score",
      value: formatPercent(report.summary.bestScore),
      icon: Award
    },
    {
      label: "Improvement",
      value:
        report.summary.improvement === null
          ? "New"
          : `${report.summary.improvement >= 0 ? "+" : ""}${report.summary.improvement}%`,
      icon: TrendingUp
    }
  ];

  return (
    <Layout>
      <section className="page-heading">
        <div>
          <Link className="inline-link" to={`/subjects/${subjectId}`}>
            <ArrowLeft size={16} />
            Subject
          </Link>
          <h1>{report.subject.name} Report</h1>
          <p className="muted-copy">{report.insight}</p>
        </div>
      </section>

      <section className="summary-grid">
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <article className="summary-card" key={card.label}>
              <Icon size={20} />
              <span>{card.label}</span>
              <strong>{card.value}</strong>
            </article>
          );
        })}
      </section>

      <section className="report-grid">
        <article className="report-panel wide">
          <h2>Scores Over Time</h2>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={scoreData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4ded0" />
                <XAxis dataKey="date" stroke="#5b6472" />
                <YAxis domain={[0, 100]} stroke="#5b6472" />
                <Tooltip />
                <Line type="monotone" dataKey="score" stroke="#3d7c75" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="report-panel">
          <h2>Weak Areas</h2>
          <div className="weak-list">
            {report.weakAreas.length ? (
              report.weakAreas.map((area) => (
                <div key={area._id}>
                  <span>{area.topic}</span>
                  <strong>{area.masteryScore}%</strong>
                </div>
              ))
            ) : (
              <p className="muted-copy">No persistent weak areas yet.</p>
            )}
          </div>
        </article>

        <article className="report-panel">
          <h2>Topic Accuracy</h2>
          {report.topicAccuracy.length ? (
            <div className="chart-box compact">
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={report.topicAccuracy} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4ded0" />
                  <XAxis type="number" domain={[0, 100]} stroke="#5b6472" />
                  <YAxis
                    dataKey="topic"
                    type="category"
                    width={118}
                    tick={{ fontSize: 12 }}
                    stroke="#5b6472"
                  />
                  <Tooltip />
                  <Bar dataKey="accuracy" fill="#3d7c75" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="muted-copy">Submit a test to unlock topic-level accuracy.</p>
          )}
        </article>

        <article className="report-panel">
          <h2>Score Distribution</h2>
          {report.summary.testsCompleted ? (
            <div className="chart-box compact">
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={report.scoreDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4ded0" />
                  <XAxis dataKey="range" stroke="#5b6472" />
                  <YAxis allowDecimals={false} stroke="#5b6472" />
                  <Tooltip />
                  <Bar dataKey="count" fill="#b7791f" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="muted-copy">Score distribution appears after your first submitted test.</p>
          )}
        </article>
      </section>
    </Layout>
  );
}
