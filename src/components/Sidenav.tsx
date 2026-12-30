"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import norbielinkLogo from "@/assets/norbielink-logo.png";
import norbielinkLogoDark from "@/assets/norbielink-logo-dark.png";
import norbieface from "@/assets/norbieface.png";
import jungleBg from "@/assets/sidebar-bg.png";
import {
  LayoutGrid, Sparkles, FileText, Shield,
  Briefcase, CreditCard, Calculator, FileEdit,
  Wrench, HelpCircle, UserCog, Building2, Globe, ChevronDown, Users, BarChart3,
  User, LogOut, X, Images, Pencil, ZoomIn, ZoomOut, AlertTriangle, Rocket,
  Mail, MessageSquare, Check, UserPlus,
} from "lucide-react";

interface NavItemProps {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  badge?: string;
  hasChevron?: boolean;
  isDark?: boolean;
  onClick?: () => void;
}

function NavItem({ icon, label, active, badge, hasChevron, isDark, onClick }: NavItemProps) {
  const [hovered, setHovered] = useState(false);

  const getStyle = () => {
    if (active) {
      return isDark
        ? { background: "linear-gradient(to bottom, #191D35 0%, #582A75 48%, #9D37BC 100%)", border: "1px solid rgba(166,20,195,0.8)", boxShadow: "0 0 8px rgba(166,20,195,0.5)" }
        : { background: "linear-gradient(white,white) padding-box, linear-gradient(to right,#5C2ED4 0%,#A614C3 65%) border-box", border: "1px solid transparent", boxShadow: "0 0 8px rgba(166,20,195,0.4)" };
    }
    if (hovered) {
      return isDark
        ? { background: "linear-gradient(to bottom, #191D35 0%, #582A75 48%, #9D37BC 100%)", border: "1px solid transparent" }
        : { background: "linear-gradient(white,white) padding-box, linear-gradient(to right,#5C2ED4 0%,#A614C3 65%) border-box", border: "1px solid transparent" };
    }
    return { border: "1px solid transparent" };
  };

  const isHoveredDark = hovered && isDark && !active;
  const isActiveDark = active && isDark;
  const iconColor  = isActiveDark ? "#A614C3" : active ? "#A614C3" : isHoveredDark ? "#ffffff" : isDark ? "#8B8FA8" : "#9CA3AF";
  const textColor  = isActiveDark ? "#ffffff" : active ? "#2D3653" : isHoveredDark ? "#ffffff" : isDark ? "#8B8FA8" : "#6B7280";
  const chevronColor = isActiveDark ? "#ffffff" : isHoveredDark ? "#ffffff" : isDark ? "#8B8FA8" : "#9CA3AF";

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="w-full flex items-center gap-3 px-3 py-[7px] rounded-xl text-left transition-all cursor-pointer"
      style={getStyle()}
      data-wt-nav={label}
    >
      <span className="w-[18px] h-[18px] flex-shrink-0" style={{ color: iconColor }}>
        {icon}
      </span>
      <span className="flex-1 font-medium text-[13px] whitespace-nowrap truncate" style={{ color: textColor }}>
        {label}
      </span>
      {badge && (
        isDark ? (
          <span
            className="text-[10px] font-semibold px-[7px] py-[2px] rounded-full leading-tight"
            style={isActiveDark ? {
              background: "rgba(255,255,255,0.2)",
              border: "1px solid rgba(255,255,255,0.4)",
              color: "#ffffff",
            } : {
              background: "linear-gradient(#1E2240, #1E2240) padding-box, linear-gradient(to right,#5C2ED4 0%,#A614C3 65%) border-box",
              border: "1px solid transparent",
              color: "#C084FC",
            }}
          >
            {badge}
          </span>
        ) : (
          <span className="text-[10px] font-semibold px-[6px] py-[1px] rounded-full leading-tight" style={{ border: "1px solid #74C3B7", color: "#74C3B7" }}>
            {badge}
          </span>
        )
      )}
      {hasChevron && (
        <ChevronDown className="w-3.5 h-3.5 flex-shrink-0" style={{ color: chevronColor }} />
      )}
    </button>
  );
}

interface SidenavProps {
  isDark?: boolean;
  onToggleDark?: () => void;
  activeItem?: string;
  onActiveChange?: (item: string) => void;
  // Demo: which onboarding view is loaded, so its submenu entry stays
  // highlighted even though the current page is something else.
  activeDemoItem?: string;
  // New agencies never had the legacy portal, so they don't get the
  // Legacy View toggle (we don't want them starting on a sunset system).
  hideLegacyView?: boolean;
}

export default function Sidenav({ isDark = false, onToggleDark, activeItem = "Marketplace", onActiveChange, activeDemoItem, hideLegacyView = false }: SidenavProps) {
  const [legacyView, setLegacyView] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement | null>(null);
  // Profile modal — opens on both "Profile" and "Sign Out" for the demo.
  // Two steps: "overview" (avatar + Change Profile Picture + User ID editor) and "photo" (drag/drop + crop).
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileStep, setProfileStep] = useState<"overview" | "photo">("overview");
  const [profileDrag, setProfileDrag] = useState(false);
  const [profilePreview, setProfilePreview] = useState<string | null>(null);
  // User Name = First Name + Last Name (what the user picks). User ID = system-assigned identifier with numbers (read-only).
  // Stored as two separate fields so first / last can be addressed independently downstream
  // (e.g. "Hi John" greetings, sortable by last name, etc.).
  const [firstName, setFirstName] = useState("John");
  const [lastName,  setLastName]  = useState("Smith");
  const [savedFirstName, setSavedFirstName] = useState("John");
  const [savedLastName,  setSavedLastName]  = useState("Smith");
  // Contact + security fields — profile-scoped so users can add their phone
  // and choose how they receive the login one-time code. Admin-only fields
  // (Admin toggle, Job title, Status, Address, Ext) live in the Agencies
  // user editor, not here.
  const [mobilePhone, setMobilePhone] = useState("");
  const [smsOptIn, setSmsOptIn] = useState(false);
  const [mfaPref, setMfaPref] = useState<"email" | "phone">("email");
  const formatPhone = (v: string) => {
    const d = v.replace(/\D/g, "").slice(0, 10);
    if (d.length <= 3) return d;
    if (d.length <= 6) return `${d.slice(0, 3)}-${d.slice(3)}`;
    return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  };
  const userId = "johnsmith01"; // system-assigned, shown as @userId, never edited by the user
  // The agency this external user belongs to. Mirrors mockAgencies[0] (Acme Insurance Agency)
  // in Agencies.tsx, which is what clientMode pins the Agency detail view to.
  const agencyName = "Acme Insurance Agency";
  // Whether this user's agency is on the ProSuite plan. Gates the small razz PRO
  // badge on the avatar — non-Pro users shouldn't see it (they're on the base plan).
  const isProSuite = true;
  // Inline validation (required-field) for the User Name fields. Duplicates are allowed.
  const [userNameError, setUserNameError] = useState<string | null>(null);
  // Top-right success toast that appears after a successful profile save.
  const [profileToast, setProfileToast] = useState<{ title: string; description: string } | null>(null);
  useEffect(() => {
    if (!profileToast) return;
    const t = setTimeout(() => setProfileToast(null), 4000);
    return () => clearTimeout(t);
  }, [profileToast]);
  // Photo crop controls — zoom and offset within the crop circle.
  const [imageZoom, setImageZoom]       = useState(1);
  const [imageOffsetX, setImageOffsetX] = useState(0);
  const [imageOffsetY, setImageOffsetY] = useState(0);
  const dragRef = useRef<{ startX: number; startY: number; baseX: number; baseY: number } | null>(null);
  const resetCrop = () => { setImageZoom(1); setImageOffsetX(0); setImageOffsetY(0); };
  // Display name is the saved First + Last. Initials are the first character of each
  // so the avatar chip and the sidebar button stay in sync when the user edits their name.
  const displayName = `${savedFirstName} ${savedLastName}`.trim();
  const initials = ((savedFirstName[0] ?? "") + (savedLastName[0] ?? "")).toUpperCase();

  // Close the My Account menu on outside click.
  useEffect(() => {
    if (!accountOpen) return;
    const handler = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) setAccountOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [accountOpen]);

  const darkMode = isDark;

  const navItems: { label: string; icon: React.ReactNode; badge?: string; hasChevron?: boolean; children?: { label: string }[] }[] = [
    { label: "Marketplace",       icon: <LayoutGrid className="w-[18px] h-[18px]" /> },
    { label: "Appetite Assistant", icon: <Sparkles  className="w-[16px] h-[16px]" /> },
    { label: "Quotes",            icon: <FileText   className="w-[18px] h-[18px]" /> },
    { label: "Policies",          icon: <Shield     className="w-[18px] h-[18px]" /> },
    { label: "Clients",           icon: <Users      className="w-[18px] h-[18px]" /> },
    { label: "ProSuite",          icon: <Briefcase  className="w-[18px] h-[18px]" />, badge: "PRO", hasChevron: true },
    { label: "Make a Payment",    icon: <CreditCard className="w-[18px] h-[18px]" /> },
    { label: "Accounting",        icon: <Calculator className="w-[18px] h-[18px]" />, hasChevron: true, children: [
      { label: "eCheck / Credit Authorization Form" },
      { label: "Payment Types" },
      { label: "Statements" },
    ] },
    { label: "Endorsements",      icon: <FileEdit   className="w-[18px] h-[18px]" /> },
    { label: "Tools & Resources", icon: <Wrench     className="w-[18px] h-[18px]" />, hasChevron: true, children: [
      { label: "Learning Center" },
      { label: "How to Report a Claim" },
      { label: "Forms & Applications" },
      { label: "Loss Run Request" },
    ] },
    { label: "Support",           icon: <HelpCircle className="w-[18px] h-[18px]" /> },
    { label: "Admin",             icon: <UserCog    className="w-[18px] h-[18px]" /> },
    { label: "Agencies",          icon: <Building2  className="w-[18px] h-[18px]" /> },
    { label: "Reports",           icon: <BarChart3  className="w-[18px] h-[18px]" />, hasChevron: true, children: [
      { label: "report01" },
      { label: "report02" },
      { label: "report03" },
      { label: "report04" },
    ] },
    { label: "Website",           icon: <Globe      className="w-[18px] h-[18px]" /> },
    { label: "Pricing",           icon: <Rocket     className="w-[18px] h-[18px]" />, hasChevron: true, children: [
      { label: "Phase 1" },
      { label: "Phase 2" },
    ] },
    // Demo switcher — reloads the app into one of the two first-run admin
    // popups (see DashboardShell ONBOARDING_VIEWS).
    { label: "Onboarding",        icon: <UserPlus   className="w-[18px] h-[18px]" />, hasChevron: true, children: [
      { label: "New agency admin" },
      { label: "Legacy agency admin" },
    ] },
  ];

  // Which parent nav is currently showing its children.
  const [expandedNav, setExpandedNav] = useState<string | null>(null);

  // When a submenu opens on a small viewport it can push the tail of the
  // nav below the fold — scroll the newly-opened block into view so at
  // minimum the whole parent + its children are visible, and let the
  // native scroll behavior handle anything beyond that.
  const submenuRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (expandedNav && submenuRef.current) {
      submenuRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [expandedNav]);

  return (
    <aside
      className="w-[220px] min-h-screen flex flex-col relative overflow-hidden flex-shrink-0 transition-colors duration-300"
      style={{
        background: isDark ? "#191D35" : "#ffffff",
        borderRight: isDark ? "1px solid rgba(255,255,255,0.12)" : "1px solid #F3F4F6",
      }}
    >
      {/* Jungle bg — full image, no crop */}
      <Image
        src={jungleBg} alt=""
        className="absolute bottom-0 left-0 w-full pointer-events-none select-none"
        style={{ height: "auto", opacity: 1, clipPath: "inset(0 1px 0 0)" }}
      />

      {/* Logo */}
      <div className="px-4 pt-5 pb-3 relative z-10">
        <Image src={isDark ? norbielinkLogoDark : norbielinkLogo} alt="Norbielink" className="h-7 w-auto" />
      </div>

      {/* User Profile */}
      <div className={`px-3 pb-3 relative ${accountOpen ? "z-40" : "z-10"}`} ref={accountRef}>
        <button onClick={() => setAccountOpen(o => !o)}
          className="w-full flex items-center gap-3 px-2 py-2 rounded-xl transition-colors"
          style={{ background: accountOpen ? (isDark ? "rgba(255,255,255,0.06)" : "#F9FAFB") : "transparent" }}
          onMouseEnter={e => { if (!accountOpen) e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.06)" : "#F9FAFB"; }}
          onMouseLeave={e => { if (!accountOpen) e.currentTarget.style.background = "transparent"; }}>
          {/* Avatar + corner PRO badge. The PRO pill sits as a crown-style badge
              in the bottom-right of the avatar — same trick the TopBar bell uses
              for unread count — so the plan tier is always visible without
              competing with the name for horizontal space. */}
          <div className="relative flex-shrink-0">
            <div className="w-9 h-9 rounded-full flex items-center justify-center overflow-hidden relative"
              style={{
                border: profilePreview ? `1px solid ${isDark ? "rgba(255,255,255,0.12)" : "#E5E7EB"}` : "2.5px solid #73C9B7",
                background: profilePreview ? "transparent" : (isDark ? "rgba(115,201,183,0.18)" : "rgba(115,201,183,0.10)"),
              }}>
              {profilePreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profilePreview} alt="Avatar"
                  className="absolute"
                  style={{
                    left: "50%", top: "50%",
                    transform: `translate(-50%, -50%) translate(${imageOffsetX * 0.22}px, ${imageOffsetY * 0.22}px) scale(${imageZoom})`,
                    transformOrigin: "center",
                    width: "100%", height: "100%",
                    objectFit: "cover",
                  }} />
              ) : (
                <span
                  style={{
                    fontFamily: "var(--font-montserrat), Montserrat, sans-serif",
                    fontSize: "13px",
                    fontWeight: 600,
                    letterSpacing: "0.02em",
                    background: "linear-gradient(135deg, #73C9B7 0%, #4FA897 100%)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                  }}
                >
                  {initials}
                </span>
              )}
            </div>
            {/* Razz-gradient PRO pill, anchored to the avatar's bottom-right.
                Only rendered for ProSuite users — base-plan agencies shouldn't
                see it. */}
            {isProSuite && (
              <span
                className="absolute pointer-events-none"
                style={{
                  bottom: -3, right: -6,
                  padding: "1.5px 4.5px",
                  borderRadius: 9999,
                  background: "linear-gradient(to right, #5C2ED4 0%, #A614C3 65%)",
                  color: "#FFFFFF",
                  fontFamily: "var(--font-montserrat), Montserrat, sans-serif",
                  fontSize: 7.5,
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  lineHeight: 1,
                  boxShadow: `0 0 0 2px ${isDark ? "#0F1120" : "#FFFFFF"}, 0 1px 3px rgba(92,46,212,0.35)`,
                }}
              >
                PRO
              </span>
            )}
          </div>
          <div className="flex-1 text-left min-w-0">
            <div className="text-[13px] font-bold truncate leading-tight" style={{ color: isDark ? "#F9FAFB" : "#2D3653" }}>
              {displayName}
            </div>
            {/* Agency subtext — the practical "who am I acting as" context. */}
            <div className="text-[11px] truncate mt-0.5 leading-tight" style={{ color: isDark ? "#D1D5DB" : "#6B7280", fontWeight: 500 }}>
              {agencyName}
            </div>
          </div>
          <ChevronDown className={`w-3.5 h-3.5 flex-shrink-0 transition-transform ${accountOpen ? "rotate-180" : ""}`}
            style={{ color: isDark ? "#8B8FA8" : "#9CA3AF" }} />
        </button>

        {/* My Account dropdown */}
        {accountOpen && (
          <div className="absolute z-50"
            style={{
              left: 12, right: 12, top: "calc(100% - 4px)",
              fontFamily: "var(--font-montserrat), Montserrat, sans-serif",
              background: isDark ? "#1E2240" : "#fff",
              border: `1px solid ${isDark ? "rgba(255,255,255,0.12)" : "#E5E7EB"}`,
              borderRadius: 12,
              boxShadow: "0 12px 32px rgba(0,0,0,0.14)",
              padding: 4,
            }}>
            <div className="px-3 py-2"
              style={{ borderBottom: `1px solid ${isDark ? "rgba(255,255,255,0.06)" : "#F3F4F6"}` }}>
              <span className="text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: isDark ? "#8B8FA8" : "#9CA3AF", letterSpacing: "0.06em" }}>My Account</span>
            </div>
            {([
              { label: "Profile",  Icon: User,   onClick: () => { setAccountOpen(false); setProfileStep("overview"); setProfileOpen(true); } },
              { label: "Sign Out", Icon: LogOut, onClick: () => { setAccountOpen(false); setProfileStep("overview"); setProfileOpen(true); } },
            ] as const).map(({ label, Icon, onClick }) => {
              const dropBg = isDark ? "#1E2240" : "#ffffff";
              return (
                <button key={label} onClick={onClick}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-all"
                  style={{
                    color: isDark ? "#F9FAFB" : "#2D3653",
                    background: "transparent",
                    border: "1px solid transparent",
                  }}
                  onMouseEnter={e => {
                    // Gradient-border + purple glow — same treatment as the active nav item (e.g. Admin)
                    e.currentTarget.style.background = `linear-gradient(${dropBg}, ${dropBg}) padding-box, linear-gradient(to right, #5C2ED4 0%, #A614C3 65%) border-box`;
                    e.currentTarget.style.boxShadow = "0 0 8px rgba(166,20,195,0.4)";
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = "transparent";
                    e.currentTarget.style.boxShadow = "none";
                  }}>
                  <Icon className="w-4 h-4 flex-shrink-0" style={{ color: isDark ? "#8B8FA8" : "#6B7280" }} strokeWidth={1.75} />
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="mx-4 mb-2 relative z-10" style={{ borderBottom: `1px solid ${isDark ? "rgba(255,255,255,0.06)" : "#F3F4F6"}` }} />

      {/* Nav Items + Bottom Section share ONE scroll container so an
          expanded submenu can push the tail past viewport without
          clipping Chat with Norbie / Dark Mode / Legacy View — they
          scroll along with the nav. `mt-auto` on the bottom block keeps
          it pinned to the visible bottom whenever the nav is short
          enough to fit. */}
      <div className="flex-1 flex flex-col overflow-y-auto relative z-10" style={{ scrollbarWidth: "none" }}>
      <nav className="px-2 space-y-0.5">
        {navItems.map((item) => {
          const hasKids = !!item.children?.length;
          const isExpanded = expandedNav === item.label;
          const childActive = hasKids && item.children!.some(ch => activeItem === `${item.label} · ${ch.label}`);
          return (
            <React.Fragment key={item.label}>
              <NavItem
                icon={item.icon}
                label={item.label}
                // Parent lights up as "active" whenever one of its children is the current page.
                active={activeItem === item.label || childActive}
                badge={item.badge}
                hasChevron={item.hasChevron}
                isDark={isDark}
                onClick={() => {
                  if (hasKids) setExpandedNav(prev => (prev === item.label ? null : item.label));
                  else onActiveChange?.(item.label);
                }}
              />
              {hasKids && isExpanded && (
                <div ref={submenuRef} className="pl-8 py-0.5 space-y-0.5">
                  {item.children!.map(ch => {
                    const childLabel = `${item.label} · ${ch.label}`;
                    const isActive = activeItem === childLabel || activeDemoItem === childLabel;
                    return (
                      <button
                        key={ch.label}
                        onClick={() => onActiveChange?.(childLabel)}
                        className="w-full text-left px-2 py-1 rounded-md text-[12px] transition-colors"
                        style={{
                          fontFamily: "var(--font-montserrat), Montserrat, sans-serif",
                          fontWeight: isActive ? 600 : 500,
                          color: isActive ? "#A614C3" : (isDark ? "#8B8FA8" : "#6B7280"),
                          background: isActive ? (isDark ? "rgba(168,85,247,0.14)" : "rgba(168,85,247,0.08)") : "transparent",
                        }}
                        onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.05)" : "#F3F4F6"; }}
                        onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = "transparent"; }}
                      >
                        {ch.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </React.Fragment>
          );
        })}
      </nav>

      {/* Bottom Section — `mt-auto` pins to the visible bottom whenever
          the nav fits; when a submenu expands past viewport, the whole
          block scrolls along with the nav inside the shared container. */}
      <div className="px-3 pb-4 pt-2 space-y-2 mt-auto">

        {/* Chat with Norbie — always has border + subtle bg */}
        <button
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all"
          style={{
            background: isDark ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.7)",
            border: isDark ? "1.5px solid rgba(255,255,255,0.12)" : "1.5px solid #E5E7EB",
          }}
        >
          <Image src={norbieface} alt="Norbie" className="w-8 h-8 rounded-full flex-shrink-0 object-cover" />
          <div className="text-left">
            <div className="text-[12px] font-semibold" style={{ color: isDark ? "#F9FAFB" : "#2D3653" }}>
              Chat with Norbie
            </div>
            <div className="text-[10px]" style={{ color: isDark ? "#8B8FA8" : "#9CA3AF" }}>AI Assistant</div>
          </div>
        </button>

        {/* Divider */}
        <div style={{ borderBottom: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "#F3F4F6"}` }} />

        {/* Dark Mode — no border */}
        <button
          onClick={onToggleDark}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all"
          style={{ background: isDark ? "rgba(255,255,255,0.06)" : "transparent" }}
        >
          <div className="w-9 h-5 rounded-full relative transition-all shrink-0"
            style={{ background: isDark ? "#E8622A" : "#D1D5DB" }}>
            <div className="absolute top-0.5 w-4 h-4 rounded-full shadow transition-all flex items-center justify-center bg-white"
              style={{ left: isDark ? "19px" : "2px" }}>
              {isDark ? (
                <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="#6B7280" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>
                </svg>
              ) : (
                <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="#6B7280" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="5"/>
                  <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                  <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                </svg>
              )}
            </div>
          </div>
          <span style={{ fontSize: "13px", fontWeight: 400, color: isDark ? "#F9FAFB" : "#6B7280" }}>Dark Mode</span>
        </button>

        {/* Legacy View — no border, no icon in knob. Hidden for new agencies. */}
        {!hideLegacyView && (
        <button
          onClick={() => setLegacyView(!legacyView)}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all"
          style={{ background: legacyView && isDark ? "rgba(255,255,255,0.06)" : "transparent" }}
        >
          <div className="w-9 h-5 rounded-full relative transition-all shrink-0"
            style={{ background: legacyView ? "#E8622A" : "#D1D5DB" }}>
            <div className="absolute top-0.5 w-4 h-4 rounded-full shadow-sm bg-white transition-all"
              style={{ left: legacyView ? "19px" : "2px" }} />
          </div>
          <span style={{ fontSize: "13px", fontWeight: 400, color: isDark ? "#F9FAFB" : "#6B7280" }}>Legacy View</span>
        </button>
        )}

      </div>
      </div>

      {/* Profile picture modal */}
      {profileOpen && (() => {
        const cardBg = isDark ? "#191D35" : "#ffffff";
        const text   = isDark ? "#F9FAFB" : "#1F2937";
        const muted  = isDark ? "#8B8FA8" : "#6B7280";
        const border = isDark ? "rgba(255,255,255,0.12)" : "#E5E7EB";
        const subtle = isDark ? "rgba(255,255,255,0.04)" : "#F9FAFB";
        const handlePick = (file?: File) => {
          if (!file) return;
          const url = URL.createObjectURL(file);
          setProfilePreview(url);
          resetCrop();
        };
        const close = () => { setProfileOpen(false); setProfileDrag(false); setProfilePreview(null); resetCrop(); setUserNameError(null); };
        return (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-6"
            style={{ background: "rgba(0,0,0,0.45)" }}
            onClick={close}>
            <div className="rounded-2xl flex flex-col"
              style={{
                fontFamily: "var(--font-montserrat), Montserrat, sans-serif",
                background: cardBg, border: `1px solid ${border}`,
                width: "min(560px, 92vw)",
                boxShadow: "0 20px 50px rgba(0,0,0,0.20)",
              }}
              onClick={e => e.stopPropagation()}>
              {/* Header */}
              <div className="flex items-start justify-between px-6 pt-5 pb-4"
                style={{ borderBottom: `1px solid ${border}` }}>
                <h3 className="text-[16px] font-bold" style={{ color: text }}>
                  {profileStep === "overview" ? "Profile" : "Add a Profile Photo"}
                </h3>
                <button onClick={close}
                  className="flex-shrink-0 transition-colors"
                  style={{ background: "transparent", border: "none", color: muted, cursor: "pointer", padding: 2 }}
                  aria-label="Close">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Step 1 — Profile overview */}
              {profileStep === "overview" && (
                <>
                  {/* Identity hero — clean centered layout, no colored background */}
                  <div className="relative flex flex-col items-center px-6 pt-8 pb-5">
                    <button onClick={() => { setProfileStep("photo"); setProfileDrag(false); }}
                      className="relative group flex-shrink-0 mb-3"
                      style={{ background: "transparent", border: "none", padding: 0, cursor: "pointer" }}
                      aria-label="Change profile picture">
                      <div className="w-[88px] h-[88px] rounded-full flex items-center justify-center overflow-hidden transition-all relative"
                        style={{
                          border: profilePreview ? `1px solid ${border}` : "3px solid #73C9B7",
                          background: profilePreview ? "transparent" : (isDark ? "rgba(115,201,183,0.18)" : "rgba(115,201,183,0.10)"),
                        }}>
                        {profilePreview ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={profilePreview} alt="Avatar"
                            className="absolute"
                            style={{
                              left: "50%", top: "50%",
                              transform: `translate(-50%, -50%) translate(${imageOffsetX * 0.52}px, ${imageOffsetY * 0.52}px) scale(${imageZoom})`,
                              transformOrigin: "center",
                              width: "100%", height: "100%",
                              objectFit: "cover",
                            }} />
                        ) : (
                          <span style={{
                            fontSize: 28, fontWeight: 600, letterSpacing: "0.02em",
                            background: "linear-gradient(135deg, #73C9B7 0%, #4FA897 100%)",
                            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
                          }}>{initials}</span>
                        )}
                      </div>
                      {/* Edit chip — clean circle that contrasts against the modal in both themes */}
                      <span className="absolute flex items-center justify-center transition-all group-hover:shadow-md"
                        style={{
                          right: 0, bottom: 2,
                          width: 28, height: 28, borderRadius: 9999,
                          background: isDark ? "#F9FAFB" : "#ffffff",
                          border: `1px solid ${isDark ? "rgba(0,0,0,0.10)" : "#E5E7EB"}`,
                          boxShadow: isDark ? "0 2px 8px rgba(0,0,0,0.35)" : "0 2px 6px rgba(15,23,42,0.12)",
                        }}>
                        <Pencil className="w-3 h-3" style={{ color: "#A614C3" }} strokeWidth={2} />
                      </span>
                    </button>
                    {/* User ID is the prominent identity — it's the unique handle that never
                        changes. The display name + member status sits below as secondary info.
                        "User ID:" label kept at lighter weight + muted color so the focus lands
                        on the ID itself, not the label. */}
                    <div className="text-[18px] font-bold leading-tight" style={{ color: text }}>
                      <span style={{ fontWeight: 500, color: muted }}>User ID:</span> {userId}
                    </div>
                    <div className="text-[12px] mt-0.5" style={{ color: muted }}>
                      {displayName}{isProSuite ? " · ProSuite Member" : ""} · {agencyName}
                    </div>
                  </div>


                  {/* User Name — split into First + Last Name. "User Name" is the section
                      header; each input gets its own small caption so the user can still tell
                      which is which after the placeholder disappears. No input sanitizer —
                      users may have names with accented characters, periods (e.g. "John A."),
                      or other punctuation we shouldn't pre-filter. Validation only checks
                      that both fields are non-empty on save. */}
                  <div className="px-6 pt-2 pb-2">
                    <label className="text-[12px] font-semibold block mb-1.5" style={{ color: text }}>User Name</label>
                    <div className="flex gap-2">
                      <div className="flex-1 min-w-0">
                        <label className="text-[11px] block mb-1" style={{ color: muted }}>First Name</label>
                        <input value={firstName}
                          onChange={e => {
                            setFirstName(e.target.value);
                            if (userNameError) setUserNameError(null);
                          }}
                          placeholder="First Name"
                          className="w-full px-3 py-2 rounded-lg text-[13px] outline-none transition-colors"
                          style={{
                            background: cardBg,
                            border: `1px solid ${userNameError ? "#EF4444" : border}`,
                            color: text,
                          }}
                          onFocus={e => { if (!userNameError) e.currentTarget.style.borderColor = "#A614C3"; }}
                          onBlur={e => { e.currentTarget.style.borderColor = userNameError ? "#EF4444" : border; }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <label className="text-[11px] block mb-1" style={{ color: muted }}>Last Name</label>
                        <input value={lastName}
                          onChange={e => {
                            setLastName(e.target.value);
                            if (userNameError) setUserNameError(null);
                          }}
                          placeholder="Last Name"
                          className="w-full px-3 py-2 rounded-lg text-[13px] outline-none transition-colors"
                          style={{
                            background: cardBg,
                            border: `1px solid ${userNameError ? "#EF4444" : border}`,
                            color: text,
                          }}
                          onFocus={e => { if (!userNameError) e.currentTarget.style.borderColor = "#A614C3"; }}
                          onBlur={e => { e.currentTarget.style.borderColor = userNameError ? "#EF4444" : border; }} />
                      </div>
                    </div>
                    {userNameError && (
                      <div className="text-[11px] mt-1.5 flex items-center gap-1.5" style={{ color: "#EF4444", lineHeight: "16px" }}>
                        <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" strokeWidth={2} />
                        {userNameError}
                      </div>
                    )}
                  </div>

                  {/* Contact info — personal fields the user can update. Admin-only
                      fields (Admin toggle, Job Title, Status, Ext) stay in the
                      Agencies user editor. */}
                  <div className="px-6 pt-3 pb-2">
                    <label className="text-[12px] font-semibold block mb-1.5" style={{ color: text }}>Mobile phone</label>
                    <input
                      value={mobilePhone}
                      onChange={e => setMobilePhone(formatPhone(e.target.value))}
                      inputMode="numeric"
                      maxLength={12}
                      placeholder="(555) 555-5555"
                      className="w-full px-3 py-2 rounded-lg text-[13px] outline-none transition-colors"
                      style={{ background: cardBg, border: `1px solid ${border}`, color: text }}
                      onFocus={e => (e.currentTarget.style.borderColor = "#A614C3")}
                      onBlur={e => (e.currentTarget.style.borderColor = border)}
                    />
                    <label className="mt-2 flex items-center gap-2 cursor-pointer" style={{ fontSize: 11.5, color: muted }}>
                      <input
                        type="checkbox"
                        checked={smsOptIn}
                        onChange={e => setSmsOptIn(e.target.checked)}
                        className="sr-only"
                      />
                      <span
                        className="flex-shrink-0 flex items-center justify-center"
                        style={{
                          width: 14, height: 14, borderRadius: 3,
                          border: `1.5px solid ${smsOptIn ? "transparent" : border}`,
                          background: smsOptIn ? "linear-gradient(88.54deg, #5C2ED4 0.1%, #A614C3 63.88%)" : "transparent",
                        }}
                      >
                        {smsOptIn && <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />}
                      </span>
                      I agree to receive SMS texts for verification
                    </label>
                  </div>

                  <div className="px-6 pt-3 pb-2">
                    <label className="text-[12px] font-semibold block mb-1.5" style={{ color: text }}>Email</label>
                    <input
                      type="email"
                      placeholder="you@example.com"
                      defaultValue="john.smith@example.com"
                      className="w-full px-3 py-2 rounded-lg text-[13px] outline-none transition-colors"
                      style={{ background: cardBg, border: `1px solid ${border}`, color: text }}
                      onFocus={e => (e.currentTarget.style.borderColor = "#A614C3")}
                      onBlur={e => (e.currentTarget.style.borderColor = border)}
                    />
                  </div>

                  <div className="px-6 pt-3 pb-2">
                    <label className="text-[12px] font-semibold block mb-1.5" style={{ color: text }}>Address</label>
                    <input
                      placeholder="123 Main Street"
                      className="w-full px-3 py-2 rounded-lg text-[13px] outline-none transition-colors"
                      style={{ background: cardBg, border: `1px solid ${border}`, color: text }}
                      onFocus={e => (e.currentTarget.style.borderColor = "#A614C3")}
                      onBlur={e => (e.currentTarget.style.borderColor = border)}
                    />
                    <div className="flex gap-2 mt-2">
                      <div className="flex-1 min-w-0">
                        <label className="text-[11px] block mb-1" style={{ color: muted }}>City</label>
                        <input
                          placeholder="Anytown"
                          className="w-full px-3 py-2 rounded-lg text-[13px] outline-none transition-colors"
                          style={{ background: cardBg, border: `1px solid ${border}`, color: text }}
                          onFocus={e => (e.currentTarget.style.borderColor = "#A614C3")}
                          onBlur={e => (e.currentTarget.style.borderColor = border)}
                        />
                      </div>
                      <div style={{ width: 72 }}>
                        <label className="text-[11px] block mb-1" style={{ color: muted }}>State</label>
                        <input
                          placeholder="CA"
                          maxLength={2}
                          className="w-full px-3 py-2 rounded-lg text-[13px] outline-none transition-colors uppercase"
                          style={{ background: cardBg, border: `1px solid ${border}`, color: text }}
                          onFocus={e => (e.currentTarget.style.borderColor = "#A614C3")}
                          onBlur={e => (e.currentTarget.style.borderColor = border)}
                        />
                      </div>
                      <div style={{ width: 96 }}>
                        <label className="text-[11px] block mb-1" style={{ color: muted }}>Zip</label>
                        <input
                          placeholder="21354"
                          inputMode="numeric"
                          maxLength={5}
                          className="w-full px-3 py-2 rounded-lg text-[13px] outline-none transition-colors"
                          style={{ background: cardBg, border: `1px solid ${border}`, color: text }}
                          onFocus={e => (e.currentTarget.style.borderColor = "#A614C3")}
                          onBlur={e => (e.currentTarget.style.borderColor = border)}
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Step 2 — Photo upload (drag/drop OR crop adjuster) */}
              {profileStep === "photo" && (
                <>
                  {!profilePreview ? (
                    /* Drag and drop zone — only shown when no image picked yet */
                    <div className="px-6 pt-5 pb-4">
                      <label className="flex flex-col items-center justify-center cursor-pointer transition-colors rounded-xl"
                        style={{
                          background: profileDrag ? "rgba(168,85,247,0.06)" : subtle,
                          border: `1.5px dashed ${profileDrag ? "#A614C3" : border}`,
                          padding: "36px 16px",
                        }}
                        onDragOver={e => { e.preventDefault(); setProfileDrag(true); }}
                        onDragLeave={() => setProfileDrag(false)}
                        onDrop={e => { e.preventDefault(); setProfileDrag(false); handlePick(e.dataTransfer.files?.[0]); }}>
                        <input type="file" className="hidden" accept="image/jpeg,image/png,image/gif"
                          onChange={e => handlePick(e.target.files?.[0] ?? undefined)} />
                        <span className="flex items-center justify-center mb-3"
                          style={{ width: 48, height: 48, borderRadius: 12, background: isDark ? "rgba(255,255,255,0.04)" : "#F3F4F6" }}>
                          <Images className="w-6 h-6" style={{ color: muted }} strokeWidth={1.5} />
                        </span>
                        <div className="text-[14px] font-medium mb-2" style={{ color: text }}>Drag and drop your photo</div>
                        <span className="px-3 py-1.5 rounded-lg text-[12px] font-medium"
                          style={{
                            background: isDark ? "rgba(255,255,255,0.06)" : "#fff",
                            border: `1px solid ${isDark ? "rgba(255,255,255,0.16)" : "#E5E7EB"}`,
                            color: text,
                          }}>
                          Upload Photo
                        </span>
                        <div className="text-[11px] mt-2" style={{ color: muted }}>JPG, PNG or GIF · Max 5MB</div>
                      </label>
                    </div>
                  ) : (
                    /* Crop adjuster — click + drag to reposition, slider to zoom */
                    <div className="px-6 pt-5 pb-3">
                      <div className="flex flex-col items-center">
                        <div className="relative select-none mb-4"
                          style={{
                            width: 160, height: 160, borderRadius: 9999,
                            overflow: "hidden",
                            border: `2px solid ${border}`,
                            background: subtle,
                            cursor: dragRef.current ? "grabbing" : "grab",
                          }}
                          onMouseDown={e => {
                            dragRef.current = { startX: e.clientX, startY: e.clientY, baseX: imageOffsetX, baseY: imageOffsetY };
                            const onMove = (ev: MouseEvent) => {
                              if (!dragRef.current) return;
                              setImageOffsetX(dragRef.current.baseX + (ev.clientX - dragRef.current.startX));
                              setImageOffsetY(dragRef.current.baseY + (ev.clientY - dragRef.current.startY));
                            };
                            const onUp = () => {
                              dragRef.current = null;
                              window.removeEventListener("mousemove", onMove);
                              window.removeEventListener("mouseup", onUp);
                            };
                            window.addEventListener("mousemove", onMove);
                            window.addEventListener("mouseup", onUp);
                          }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={profilePreview} alt="Adjust"
                            draggable={false}
                            className="absolute pointer-events-none"
                            style={{
                              left: "50%", top: "50%",
                              transform: `translate(-50%, -50%) translate(${imageOffsetX}px, ${imageOffsetY}px) scale(${imageZoom})`,
                              transformOrigin: "center",
                              width: "100%", height: "100%",
                              objectFit: "cover",
                            }} />
                        </div>

                        {/* Custom-styled zoom slider with brand-gradient fill + bordered thumb */}
                        <style>{`
                          .nl-zoom-slider {
                            -webkit-appearance: none;
                            appearance: none;
                            height: 6px;
                            border-radius: 9999px;
                            outline: none;
                            background: linear-gradient(to right,
                              #A614C3 0%, #A614C3 var(--fill, 0%),
                              ${isDark ? "rgba(255,255,255,0.12)" : "#E5E7EB"} var(--fill, 0%),
                              ${isDark ? "rgba(255,255,255,0.12)" : "#E5E7EB"} 100%);
                          }
                          .nl-zoom-slider::-webkit-slider-thumb {
                            -webkit-appearance: none;
                            appearance: none;
                            width: 18px; height: 18px; border-radius: 9999px;
                            background: ${cardBg};
                            border: 2.5px solid #A614C3;
                            box-shadow: 0 2px 5px rgba(166,20,195,0.25);
                            cursor: grab; transition: transform 0.1s;
                          }
                          .nl-zoom-slider::-webkit-slider-thumb:active { cursor: grabbing; transform: scale(1.1); }
                          .nl-zoom-slider::-moz-range-thumb {
                            width: 18px; height: 18px; border-radius: 9999px;
                            background: ${cardBg};
                            border: 2.5px solid #A614C3;
                            box-shadow: 0 2px 5px rgba(166,20,195,0.25);
                            cursor: grab;
                          }
                        `}</style>

                        {/* Zoom slider row — clean, contained, full-width within the centered column */}
                        <div className="w-full max-w-[320px] flex items-center gap-3 mb-4">
                          <ZoomOut className="w-3.5 h-3.5 flex-shrink-0" style={{ color: muted }} strokeWidth={2} />
                          <input
                            type="range" min={1} max={3} step={0.01} value={imageZoom}
                            onChange={e => setImageZoom(Number(e.target.value))}
                            className="nl-zoom-slider flex-1 block"
                            style={{ "--fill": `${((imageZoom - 1) / 2) * 100}%` } as React.CSSProperties}
                          />
                          <ZoomIn className="w-3.5 h-3.5 flex-shrink-0" style={{ color: muted }} strokeWidth={2} />
                        </div>

                        {/* Action buttons — bordered ghost style matching the modal's Cancel/Back button language */}
                        {(() => {
                          const darkGhostBg = "linear-gradient(rgba(255,255,255,0.10) -0.44%, rgba(192,192,192,0.10) 49.45%, rgba(172,172,172,0.10) 99.33%)";
                          const darkGhostHoverBg = "linear-gradient(rgba(255,255,255,0.16) -0.44%, rgba(192,192,192,0.16) 49.45%, rgba(172,172,172,0.16) 99.33%)";
                          return (
                            <div className="flex items-center gap-2">
                              <button type="button" onClick={resetCrop}
                                className="px-4 py-1.5 rounded-lg text-[12px] font-medium transition-colors"
                                style={{
                                  border: `1px solid ${isDark ? "rgba(255,255,255,0.15)" : border}`,
                                  background: isDark ? darkGhostBg : "transparent",
                                  color: text, cursor: "pointer",
                                }}
                                onMouseEnter={e => (e.currentTarget.style.background = isDark ? darkGhostHoverBg : subtle)}
                                onMouseLeave={e => (e.currentTarget.style.background = isDark ? darkGhostBg : "transparent")}>
                                Reset
                              </button>
                              <label
                                className="px-4 py-1.5 rounded-lg text-[12px] font-medium transition-colors cursor-pointer"
                                style={{
                                  border: `1px solid ${isDark ? "rgba(255,255,255,0.15)" : border}`,
                                  background: isDark ? darkGhostBg : "transparent",
                                  color: text,
                                }}
                                onMouseEnter={e => (e.currentTarget.style.background = isDark ? darkGhostHoverBg : subtle)}
                                onMouseLeave={e => (e.currentTarget.style.background = isDark ? darkGhostBg : "transparent")}>
                                <input type="file" className="hidden" accept="image/jpeg,image/png,image/gif"
                                  onChange={e => handlePick(e.target.files?.[0] ?? undefined)} />
                                Change photo
                              </label>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  )}

                  {/* Preview */}
                  <div className="px-6 pb-2">
                    <div className="text-[12px] font-semibold mb-2" style={{ color: muted }}>Preview</div>
                    <div className="flex items-center gap-3 rounded-xl px-3.5 py-3"
                      style={{ border: `1px solid ${border}`, background: subtle }}>
                      <div className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden relative"
                        style={{
                          border: profilePreview ? `1px solid ${border}` : "2.5px solid #73C9B7",
                          background: profilePreview ? "transparent" : (isDark ? "rgba(115,201,183,0.18)" : "rgba(115,201,183,0.10)"),
                        }}>
                        {profilePreview ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={profilePreview} alt="Preview"
                            className="absolute"
                            style={{
                              left: "50%", top: "50%",
                              transform: `translate(-50%, -50%) translate(${imageOffsetX * 0.3}px, ${imageOffsetY * 0.3}px) scale(${imageZoom})`,
                              transformOrigin: "center",
                              width: "100%", height: "100%",
                              objectFit: "cover",
                            }} />
                        ) : (
                          <span style={{
                            fontSize: 14, fontWeight: 600, letterSpacing: "0.02em",
                            background: "linear-gradient(135deg, #73C9B7 0%, #4FA897 100%)",
                            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
                          }}>{initials}</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[14px] font-bold" style={{ color: text }}>{displayName}</div>
                        <div className="text-[12px]" style={{ color: muted, marginTop: 1 }}>
                          <span style={{ fontWeight: 600 }}>User ID:</span> {userId}{isProSuite ? " · ProSuite Member" : ""} · {agencyName}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Footer */}
              <div className="flex items-center justify-between gap-2 px-6 pb-5 pt-4">
                {(() => {
                  // Ghost-button gradient used elsewhere in dark mode (e.g. Import Users) — subtle gray gradient.
                  const darkGhostBg = "linear-gradient(rgba(255,255,255,0.10) -0.44%, rgba(192,192,192,0.10) 49.45%, rgba(172,172,172,0.10) 99.33%)";
                  const darkGhostHoverBg = "linear-gradient(rgba(255,255,255,0.16) -0.44%, rgba(192,192,192,0.16) 49.45%, rgba(172,172,172,0.16) 99.33%)";
                  return (
                    <button onClick={() => { if (profileStep === "photo") setProfileStep("overview"); else close(); }}
                      className="px-4 py-2 rounded-lg text-[12px] font-medium transition-colors"
                      style={{
                        border: `1px solid ${isDark ? "rgba(255,255,255,0.15)" : border}`,
                        color: text,
                        background: isDark ? darkGhostBg : "transparent",
                        cursor: "pointer",
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = isDark ? darkGhostHoverBg : subtle)}
                      onMouseLeave={e => (e.currentTarget.style.background = isDark ? darkGhostBg : "transparent")}>
                      {profileStep === "photo" ? "Back" : "Cancel"}
                    </button>
                  );
                })()}
                <button onClick={() => {
                    if (profileStep === "photo") { setProfileStep("overview"); return; }
                    // Overview step Save. User Name allows duplicates — no uniqueness check.
                    // Trim both fields once so " John " === "John" doesn't look like a change.
                    const fn = firstName.trim();
                    const ln = lastName.trim();
                    if (fn === savedFirstName && ln === savedLastName) { close(); return; } // no change
                    if (!fn || !ln) {
                      setUserNameError("First name and last name are both required.");
                      return;
                    }
                    setSavedFirstName(fn);
                    setSavedLastName(ln);
                    setFirstName(fn);
                    setLastName(ln);
                    setUserNameError(null);
                    setProfileToast({ title: "Profile saved", description: `Your user name has been updated to "${fn} ${ln}".` });
                    close();
                  }}
                  className="px-5 py-2 rounded-lg text-[12px] font-semibold text-white transition-all"
                  style={{
                    background: isDark
                      ? "radial-gradient(171.32% 99.33% at 33.13% -9%, #282550 0%, #191735 55.82%, rgba(0,0,0,0.3) 74%, rgba(0,0,0,0) 100%), linear-gradient(88.34deg, #5C2ED4 0.11%, #A614C3 63.8%)"
                      : "linear-gradient(90deg,#5C2ED4 0%,#A614C3 65%)",
                    border: "none", cursor: "pointer",
                  }}
                  onMouseEnter={e => (e.currentTarget.style.filter = "brightness(1.10)")}
                  onMouseLeave={e => (e.currentTarget.style.filter = "none")}>
                  Save
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Success toast — matches the Agencies "Draft saved" toast pattern (top-[68px] right-6, auto-dismiss, no X) */}
      {profileToast && (
        <div className="fixed top-[68px] right-6 z-50 flex items-center gap-3"
          style={{
            fontFamily: "var(--font-montserrat), Montserrat, sans-serif",
            background: isDark ? "#1E2240" : "#fff",
            border: `1px solid ${isDark ? "rgba(255,255,255,0.12)" : "#E5E7EB"}`,
            borderRadius: 12,
            boxShadow: "0 4px 16px rgba(0,0,0,0.10)",
            padding: "12px 14px",
            minWidth: 320, maxWidth: 420,
          }}>
          <span className="flex items-center justify-center flex-shrink-0"
            style={{
              width: 26, height: 26, borderRadius: 9999,
              background: isDark ? "rgba(168,85,247,0.22)" : "rgba(166,20,195,0.10)",
            }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={isDark ? "#D946EF" : "#A614C3"} strokeWidth={2.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-semibold" style={{ color: isDark ? "#F9FAFB" : "#1F2937" }}>{profileToast.title}</div>
            <div className="text-[12px] mt-0.5" style={{ color: isDark ? "#8B8FA8" : "#6B7280" }}>{profileToast.description}</div>
          </div>
        </div>
      )}
    </aside>
  );
}
