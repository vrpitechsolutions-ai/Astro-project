import {
  LayoutDashboard,
  Phone,
  UsersRound,
  Banknote,
} from "lucide-react";

export default function AstrologersNavigation() {
  return (
    <nav className="astrologers-navigation">
      <button className="nav-item" disabled>
        <span className="nav-icon">
          <LayoutDashboard size={20} />
        </span>
        <span>Dashboard</span>
      </button>

      <button className="nav-item" disabled>
        <span className="nav-icon">
          <Phone size={20} />
        </span>
        <span>Live</span>
      </button>

      <button
        className="nav-item selected"
        aria-current="page"
      >
        <span className="nav-icon">
          <UsersRound size={20} />
        </span>
        <span>Astrologers</span>
      </button>

      <button className="nav-item" disabled>
        <span className="nav-icon">
          <Banknote size={20} />
        </span>
        <span>Finance</span>
      </button>
    </nav>
  );
}