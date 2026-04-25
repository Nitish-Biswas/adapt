import React from "react";
import { BarChart3, BookOpenCheck, BrainCircuit, GraduationCap } from "lucide-react";
import { Link } from "react-router-dom";

export default function Landing() {
  return (
    <main className="landing">
      <nav className="landing-nav">
        <Link className="brand-mark" to="/">
          <GraduationCap size={24} />
          <span>Adapt</span>
        </Link>
        <div className="landing-actions">
          <Link className="ghost-button" to="/login">
            Login
          </Link>
          <Link className="primary-button" to="/signup">
            Sign Up
          </Link>
        </div>
      </nav>

      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow">AI revision for the whole semester</p>
          <h1>Adapt</h1>
          <p>
            A focused learning companion that turns uploaded notes into daily revision,
            adaptive mock tests, and calm performance insight.
          </p>
          <div className="hero-actions">
            <Link className="primary-button" to="/signup">
              Start Learning
            </Link>
            <Link className="outline-button" to="/login">
              Continue Study
            </Link>
          </div>
        </div>
        <div className="study-board" aria-label="Learning progress preview">
          <div className="board-header">
            <span>Today</span>
            <strong>45 min</strong>
          </div>
          <div className="focus-row">
            <BookOpenCheck size={22} />
            <div>
              <strong>Operating Systems</strong>
              <span>3 weak areas queued</span>
            </div>
          </div>
          <div className="mini-chart">
            <i style={{ height: "42%" }} />
            <i style={{ height: "64%" }} />
            <i style={{ height: "51%" }} />
            <i style={{ height: "78%" }} />
            <i style={{ height: "83%" }} />
          </div>
          <div className="next-test">
            <BrainCircuit size={22} />
            <span>Adaptive mock test ready at 6:00 PM</span>
          </div>
        </div>
      </section>

      <section className="feature-strip">
        <article>
          <BrainCircuit size={24} />
          <h2>Adaptive Tests</h2>
          <p>Question difficulty and topic balance evolve from previous scores.</p>
        </article>
        <article>
          <BookOpenCheck size={24} />
          <h2>Smart Revision</h2>
          <p>Notes are organized by GPT-extracted topics and concepts.</p>
        </article>
        <article>
          <BarChart3 size={24} />
          <h2>Progress Analytics</h2>
          <p>Track scores, weak areas, coverage, and the next best focus area.</p>
        </article>
      </section>
    </main>
  );
}
