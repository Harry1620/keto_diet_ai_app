import { NavLink } from "react-router-dom";
import "../App.css";

function BottomNav() {
  return (
    <nav className="bottom-nav">
      <NavLink
        to="/"
        className={({ isActive }) =>
          `nav-item ${isActive ? "nav-active" : ""}`
        }
      >
        <span className="nav-icon">🏠</span>
        <span className="nav-label">Home</span>
      </NavLink>

      <NavLink
        to="/diet"
        className={({ isActive }) =>
          `nav-item ${isActive ? "nav-active" : ""}`
        }
      >
        <span className="nav-icon">🥗</span>
        <span className="nav-label">Diet</span>
      </NavLink>

      <NavLink
        to="/mental"
        className={({ isActive }) =>
          `nav-item ${isActive ? "nav-active" : ""}`
        }
      >
        <span className="nav-icon">🧘</span>
        <span className="nav-label">Mental</span>
      </NavLink>
    </nav>
  );
}

export default BottomNav;
