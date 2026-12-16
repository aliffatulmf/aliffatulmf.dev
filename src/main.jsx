import React, { useEffect, useId, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

import "@fontsource/dm-serif-display/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import { version } from "../package.json";
import ContactForm from "./contact-form";
import Scene from "./scene";
import { translations } from "./translations";

import "./style.css";

const github = "https://github.com/aliffatulmf";
const languagePreference = "portfolio-language";
const languages = [
  { code: "en", label: "English" },
  { code: "id", label: "Bahasa Indonesia" },
];

const readLanguage = () => {
  try {
    return window.localStorage.getItem(languagePreference) === "id"
      ? "id"
      : "en";
  } catch {
    return "en";
  }
};

const projects = [
  {
    id: "guestbook",
    name: "Buku Tamu APBJ",
    icon: "book",
    tools: "Go · Gin · SQLite · Excelize",
  },
  {
    id: "smokeGuard",
    name: "SmokeGuard",
    icon: "camera",
    tools: "Python · PyTorch · YOLOv5 · OpenCV · PySide6",
    codeUrl: `${github}/SmokeGuard`,
  },
  {
    id: "antiJudol",
    name: "Anti-Judol",
    icon: "comment",
    tools: "DeBERTa V3 · Hugging Face Transformers · ONNX",
    codeUrl: `${github}/Anti-Judol`,
  },
];

const skills = [
  ["languages", "Go, Python"],
  ["backend", "Gin, SQLite, PostgreSQL, Redis, REST APIs"],
  ["vision", "PyTorch, YOLOv5, OpenCV"],
  ["desktop", "PySide6"],
  ["nlp", "DeBERTa V3, Hugging Face Transformers"],
  ["tools", "Excelize, ONNX, Linux, Docker, Git"],
];

const showSkills = false;

const ProjectIcon = ({ icon }) => (
  <svg aria-hidden="true" viewBox="0 0 24 20" shapeRendering="crispEdges">
    {icon === "camera" && (
      <>
        <path fill="#b67543" d="M0 6h2V4h5V2h10v2h5v2h2v12H0z" />
        <path fill="#ffe0ad" d="M1 6h6V4h10v2h6v10H1z" />
        <path fill="#34303b" d="M1 9h22v6H1zM3 7h3v1H3z" />
        <path fill="#ffad51" d="M9 6h6v2h2v6h-2v2H9v-2H7V8h2z" />
        <path fill="#191926" d="M10 8h4v1h1v4h-1v1h-4v-1H9V9h1z" />
        <path fill="white" d="M10 9h2v2h-2z" />
      </>
    )}
    {icon === "comment" && (
      <>
        <path fill="#91b569" d="M1 2h22v13H9v2H7v2H5v-4H1z" />
        <path fill="#d5ee97" d="M3 4h18v9H9v2H7v-2H3z" />
        <path fill="#223422" d="M6 6h12v2H6zM6 10h8v2H6z" />
      </>
    )}
    {icon === "book" && (
      <>
        <path fill="#a77743" d="M3 1h18v18H3z" />
        <path fill="#f7ae51" d="M6 2h13v13H6z" />
        <path fill="#ffda95" d="M6 15h13v2H6zM8 5h9v2H8zM8 9h6v2H8z" />
      </>
    )}
  </svg>
);

const Project = ({ project, copy, viewCode }) => {
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const { name, tools, icon, codeUrl } = project;
  return (
    <article>
      <button
        type="button"
        className="row"
        aria-expanded={open}
        aria-controls={detailsId}
        onClick={() => setOpen(!open)}
      >
        <ProjectIcon icon={icon} />
        <strong>{name}</strong>
        <span>{copy.type}</span>
        <i aria-hidden="true" />
      </button>
      <div className="details" id={detailsId} inert={!open}>
        <div>
          <p>{copy.description}</p>
          <div className="meta">
            {tools}
            {codeUrl && <a href={codeUrl}>{viewCode}</a>}
          </div>
        </div>
      </div>
    </article>
  );
};

const Section = ({ id, title, children }) => (
  <section id={id}>
    <h2>
      <span aria-hidden="true">{"// "}</span>
      {title}
    </h2>
    {children}
  </section>
);

const copyrightYear = new Date().getFullYear();

const App = () => {
  const [language, setLanguage] = useState(readLanguage);
  const [menu, setMenu] = useState(false);
  const toggle = useRef(null);
  const header = useRef(null);
  const copy = translations[language];

  const selectLanguage = (code) => {
    setLanguage(code);
    try {
      window.localStorage.setItem(languagePreference, code);
    } catch {
      // The current selection still works when storage is unavailable.
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", copy.pageDescription);
  }, [language, copy.pageDescription]);

  useEffect(() => {
    const element = header.current;
    const closeOnEscape = (event) => {
      if (menu && event.key === "Escape") {
        setMenu(false);
        toggle.current?.focus();
      }
    };

    element.addEventListener("keydown", closeOnEscape);
    return () => element.removeEventListener("keydown", closeOnEscape);
  }, [menu]);

  return (
    <>
      <header ref={header}>
        <a
          className="logo"
          href="#top"
          aria-label={`AMF_ — ${copy.home}`}
          onClick={() => setMenu(false)}
        >
          <svg aria-hidden="true" viewBox="0 0 234 80" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M0 78Q8 74 15 58L34 13Q36 7 28 2H53L80 66Q84 74 91 78H46Q57 73 52 60L50 55H21L18 63Q14 74 26 78ZM23 50H48L36 19Z"
            />
            <path d="M63 2H88L108 48 127 2H152Q143 6 143 18V62Q143 75 152 78H116Q124 74 124 62V21L101 78 76 19V55L72 46V18Q72 6 63 2ZM145 2H206L207 24Q198 6 182 6H173V34H182Q193 34 197 26L195 49Q192 38 181 38H173V62Q173 74 181 78H145Q154 75 154 62V18Q154 5 145 2Z" />
            <path fill="var(--gold)" d="M190 65h44v13h-44z" />
          </svg>
        </a>
        <button
          type="button"
          ref={toggle}
          aria-expanded={menu}
          aria-controls="links"
          className="toggle"
          onClick={() => setMenu(!menu)}
        >
          {menu ? copy.close : copy.menu}
        </button>
        <nav id="links" className={menu ? "open" : ""}>
          <a href="#projects" onClick={() => setMenu(false)}>
            {copy.projects}
          </a>
          {showSkills && (
            <a href="#skills" onClick={() => setMenu(false)}>
              {copy.skills}
            </a>
          )}
          <a href="#about" onClick={() => setMenu(false)}>
            {copy.about}
          </a>
          <button
            hidden
            type="button"
            onClick={() => {
              window.print();
              setMenu(false);
            }}
            title={copy.printCv}
          >
            cv ↗
          </button>
          <a href="#contact" onClick={() => setMenu(false)}>
            {copy.contact} ↘
          </a>
        </nav>
        <fieldset className="language-switch" aria-label={copy.language}>
          {languages.map(({ code, label }) => (
            <button
              key={code}
              type="button"
              lang={code}
              aria-label={`${code.toUpperCase()} — ${label}`}
              aria-pressed={language === code}
              onClick={() => selectLanguage(code)}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </fieldset>
      </header>
      <main>
        <Scene copy={copy.scene} />
        <div className="intro">
          <div>
            <h1>
              Aliffatul Majid <span>Fathoni</span>
            </h1>
            <div className="subtitle">{copy.subtitle}</div>
          </div>
          <a href="#contact" aria-label={copy.contactShortcut}>
            <svg
              viewBox="0 0 32 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <rect x="1" y="2" width="30" height="20" rx="1" />
              <path d="m2 4 14 9 14-9" />
            </svg>
          </a>
        </div>
        <Section id="projects" title={copy.selectedProjects}>
          {projects.map((project) => (
            <Project
              key={project.id}
              project={project}
              copy={copy.projectDetails[project.id]}
              viewCode={copy.viewCode}
            />
          ))}
        </Section>
        {showSkills && (
          <Section id="skills" title={copy.skills}>
            <dl>
              {skills.map(([label, list]) => (
                <div key={label}>
                  <dt>{copy.skillLabels[label]}</dt>
                  <dd>{list}</dd>
                </div>
              ))}
            </dl>
          </Section>
        )}
        <Section id="about" title={copy.aboutMe}>
          <p>{copy.bio}</p>
        </Section>
        <Section id="contact" title={copy.contact}>
          <ContactForm copy={copy.form} />
          <a href={github}>GitHub ↗</a>
          <a href="https://linkedin.com/in/aliffatulmf">LinkedIn ↗</a>
          <a href="https://www.instagram.com/aliffatulmf/">Instagram ↗</a>
        </Section>
      </main>
      <footer>
        <span>
          © {copyrightYear} Aliffatul Majid Fathoni · v{version}
        </span>
        <a href="#top">{copy.backToTop}</a>
      </footer>
    </>
  );
};

createRoot(document.querySelector("#root")).render(<App />);
