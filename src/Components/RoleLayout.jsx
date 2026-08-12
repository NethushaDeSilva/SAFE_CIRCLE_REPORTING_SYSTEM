import { NavLink, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  BarChart3,
  ClipboardList,
  FileText,
  Headphones,
  Home,
  LogOut,
  Monitor,
  Moon,
  Plus,
  Radio,
  Settings,
  Sun,
  User,
  Users,
} from "lucide-react";
import { useApp } from "../Context/AppContextBase";
import InstallButton from "./InstallButton";
import OfflineBanner from "./OfflineBanner";

const ROLE_NAV = {
  reporter: [
    { name: "Dashboard", path: "/reporter", icon: Home },
    { name: "New Incident", path: "/reporter/report", icon: Plus },
    { name: "View Reports", path: "/reporter/my-reports", icon: FileText },
    { name: "Edit Profile", path: "/reporter/profile", icon: User },
    { name: "Support", path: "/reporter/support", icon: Headphones },
  ],
  dispatcher: [
    { name: "Dashboard", path: "/dispatcher", icon: Home },
    { name: "All Incidents", path: "/dispatcher/all", icon: ClipboardList },
    { name: "Active Incidents", path: "/dispatcher/assign", icon: Radio },
    { name: "View Reports", path: "/dispatcher/reports", icon: BarChart3 },
  ],
  paramedic: [{ name: "Dashboard", path: "/paramedic", icon: Home }],
  admin: [
    { name: "Dashboard", path: "/admin", icon: Home },
    { name: "Manage Incidents", path: "/admin/incidents", icon: AlertTriangle },
    { name: "Manage Users", path: "/admin/users", icon: Users },
    { name: "Add User", path: "/admin/add-user", icon: Plus },
    { name: "View Reports", path: "/admin/reports", icon: BarChart3 },
    { name: "Settings", path: "/admin/settings", icon: Settings },
  ],
};

function ThemeIcon({ theme }) {
  if (theme === "dark") return <Moon size={18} aria-hidden="true" />;
  if (theme === "light") return <Sun size={18} aria-hidden="true" />;
  return <Monitor size={18} aria-hidden="true" />;
}

/*
 * Shared shell for the reporter, dispatcher and admin areas.
 *
 * The navigation takes a different shape at each breakpoint, because the same
 * arrangement does not suit a thumb on a phone and a mouse on a desktop:
 *
 *   phone   (< md)      bottom bar, icon above label, within thumb reach
 *   tablet  (md .. lg)  top bar, icons beside labels
 *   desktop (lg +)      fixed left sidebar, vertical list
 *
 * Only one is ever visible; the others are hidden with Tailwind's responsive
 * prefixes rather than being conditionally rendered, so there is no layout
 * flash while React works out the screen width.
 */
export default function RoleLayout({ children, role = "reporter" }) {
  const { activeTheme, appConfig, cycleTheme, logout, themePreference } = useApp();
  const navigate = useNavigate();
  const navItems = ROLE_NAV[role] || ROLE_NAV.reporter;

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  const themeButton = (
    <button
      type="button"
      onClick={cycleTheme}
      className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 bg-white text-brand-700 transition hover:border-slate-300 dark:border-white/10 dark:bg-white/5 dark:text-white"
      title={`Theme: ${themePreference}`}
      aria-label={`Theme: ${themePreference}`}
    >
      <ThemeIcon theme={themePreference === "system" ? activeTheme : themePreference} />
    </button>
  );

  return (
    <div className="flex min-h-screen flex-col bg-surface text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <OfflineBanner />

      <div className="flex flex-1">
        {/* Desktop: sidebar. Sticky so it stays put while the page scrolls. */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col dark:border-white/10 dark:bg-slate-900">
          <NavLink to={`/${role}`} className="flex items-center gap-3 border-b border-slate-200 px-5 py-5 dark:border-white/10">
            <BrandMark />
            <span className="min-w-0">
              <span className="block text-base font-bold tracking-tight text-brand-700 dark:text-white">
                {appConfig.brand.name}
              </span>
              <span className="block text-xs font-medium uppercase tracking-widest text-slate-500 dark:text-slate-400">
                {role}
              </span>
            </span>
          </NavLink>

          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {navItems.map((item) => (
              <SidebarNavItem key={item.path} item={item} />
            ))}
          </nav>

          {/* Account controls live at the foot of the sidebar on desktop. */}
          <div className="space-y-2 border-t border-slate-200 px-3 py-4 dark:border-white/10">
            <InstallButton className="w-full justify-center" />
            <div className="flex items-center gap-2">
              {themeButton}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-brand-700 text-sm font-semibold text-white transition hover:bg-brand-800"
              >
                <LogOut size={16} aria-hidden="true" />
                Logout
              </button>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Phone and tablet: top bar. Hidden once the sidebar appears. */}
          <header className="sticky top-0 z-40 border-b border-slate-200 bg-surface/95 px-4 py-3 backdrop-blur lg:hidden dark:border-white/10 dark:bg-slate-950/95 sm:px-6">
            <div className="flex items-center justify-between gap-4">
              <NavLink to={`/${role}`} className="flex items-center gap-3">
                <BrandMark />
                <span className="min-w-0">
                  <span className="block text-base font-bold tracking-tight text-brand-700 dark:text-white">
                    {appConfig.brand.name}
                  </span>
                  <span className="hidden text-xs font-medium uppercase tracking-widest text-slate-500 dark:text-slate-400 sm:block">
                    {role}
                  </span>
                </span>
              </NavLink>

              {/* Tablet only: horizontal links between the two extremes. */}
              <nav className="hidden flex-1 items-center justify-center gap-1 md:flex">
                {navItems.map((item) => (
                  <TopNavItem key={item.path} item={item} />
                ))}
              </nav>

              <div className="flex items-center gap-2">
                <InstallButton compact />
                {themeButton}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="hidden h-10 items-center gap-2 rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white transition hover:bg-brand-800 md:inline-flex"
                >
                  <LogOut size={16} aria-hidden="true" />
                  Logout
                </button>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-28 sm:px-6 md:pb-8 lg:px-8 lg:py-8">
            {children}
          </main>

          <Footer
            brandName={appConfig.brand.name}
            tagline={appConfig.brand.tagline}
            supportPhone={appConfig.brand.supportPhone}
            emergencyPhone={appConfig.brand.emergencyPhone}
          />
        </div>
      </div>

      {/* Phone only: bottom bar, icon stacked above the label. */}
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/95 px-2 py-1 backdrop-blur md:hidden dark:border-white/10 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-md items-stretch justify-around gap-1">
          {navItems.slice(0, 4).map((item) => (
            <BottomNavItem key={item.path} item={item} />
          ))}
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 border-t-2 border-transparent px-1 text-[10px] font-medium text-rose-600"
          >
            <LogOut size={18} aria-hidden="true" />
            Exit
          </button>
        </div>
      </nav>
    </div>
  );
}

function BrandMark() {
  return (
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-700 text-xs font-bold text-white">
      SC
    </span>
  );
}

// Desktop sidebar link: icon left, label right, active row filled.
function SidebarNavItem({ item }) {
  const Icon = item.icon;

  return (
    <NavLink
      to={item.path}
      end={item.path.split("/").length <= 2}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
          isActive
            ? "bg-brand-50 font-semibold text-brand-700 dark:bg-white/10 dark:text-white"
            : "font-medium text-slate-600 hover:bg-slate-50 hover:text-brand-700 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"
        }`
      }
    >
      {({ isActive }) => (
        <>
          {/* Small bar marks the active row without moving the text. */}
          <span
            aria-hidden="true"
            className={`h-6 w-1 rounded-full ${isActive ? "bg-accent-500" : "bg-transparent"}`}
          />
          <Icon size={18} aria-hidden="true" />
          {item.name}
        </>
      )}
    </NavLink>
  );
}

// Tablet top bar link. Icon only: at this width there is not room for six
// labels beside the brand and the account controls. The accessible name comes
// from aria-label, and the title gives sighted users a tooltip.
function TopNavItem({ item }) {
  const Icon = item.icon;

  return (
    <NavLink
      to={item.path}
      end={item.path.split("/").length <= 2}
      aria-label={item.name}
      title={item.name}
      className={({ isActive }) =>
        `grid h-11 w-11 place-items-center rounded-lg border-b-2 transition ${
          isActive
            ? "border-accent-500 bg-brand-50 text-brand-700 dark:bg-white/10 dark:text-white"
            : "border-transparent text-slate-500 hover:bg-slate-100 hover:text-brand-700 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"
        }`
      }
    >
      <Icon size={19} aria-hidden="true" />
    </NavLink>
  );
}

// Phone bottom bar link: icon above label, indicator on the top edge because
// the bottom of the button sits against the edge of the screen.
function BottomNavItem({ item }) {
  const Icon = item.icon;

  return (
    <NavLink
      to={item.path}
      end={item.path.split("/").length <= 2}
      className={({ isActive }) =>
        `flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 border-t-2 px-1 text-[10px] transition ${
          isActive
            ? "border-accent-500 font-semibold text-brand-700 dark:text-white"
            : "border-transparent font-medium text-slate-500 dark:text-slate-400"
        }`
      }
    >
      <Icon size={18} aria-hidden="true" />
      <span className="max-w-full truncate">{item.name}</span>
    </NavLink>
  );
}

// Stacks on phones, then splits into brand-left / contacts-right from tablet up.
// The numbers are tel: links so they dial straight from a mobile device.
function Footer({ brandName, tagline, emergencyPhone, supportPhone }) {
  return (
    <footer className="border-t border-slate-200 bg-surface-alt px-4 py-8 pb-28 text-sm text-slate-600 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 sm:px-6 md:pb-8 lg:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-bold text-brand-700 dark:text-white">{brandName}</p>
          <p className="mt-1 text-xs font-medium">{tagline}</p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <FooterContact label="Emergency" phone={emergencyPhone} highlight />
          <FooterContact label="Support desk" phone={supportPhone} />
        </div>
      </div>

      <p className="mx-auto mt-6 w-full max-w-6xl border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
        &copy; {new Date().getFullYear()} {brandName}. Student project.
      </p>
    </footer>
  );
}

function FooterContact({ label, phone, highlight = false }) {
  return (
    <a
      href={`tel:${phone}`}
      className={`rounded-lg border px-4 py-3 transition ${
        highlight
          ? "border-rose-200 bg-rose-50 hover:border-rose-300 dark:border-rose-500/30 dark:bg-rose-500/10"
          : "border-slate-200 bg-white hover:border-slate-300 dark:border-white/10 dark:bg-white/5"
      }`}
    >
      <span className="block text-xs font-medium uppercase tracking-widest text-slate-500 dark:text-slate-400">
        {label}
      </span>
      <span
        className={`mt-0.5 block text-base font-bold ${
          highlight ? "text-rose-700 dark:text-rose-300" : "text-slate-800 dark:text-white"
        }`}
      >
        {phone}
      </span>
    </a>
  );
}
