import React from "react";
import { BookOpen, LogOut, Menu } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function TopNav({ onMenu }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className="topnav">
      <button className="icon-button mobile-only" type="button" onClick={onMenu} aria-label="Open sidebar">
        <Menu size={20} />
      </button>
      <Link className="brand-mark" to="/dashboard">
        <BookOpen size={22} />
        <span>Adapt</span>
      </Link>
      <button className="ghost-button" type="button" onClick={handleLogout}>
        <LogOut size={18} />
        Logout
      </button>
    </header>
  );
}
