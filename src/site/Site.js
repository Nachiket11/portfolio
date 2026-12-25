import React, { useContext, useEffect, useRef, useState } from "react";
import * as data from "../portfolio";
import photo from "../assests/images/nachiket-small.jpg";
import { createCloud } from "./cloud";
import { SCENES, textScene } from "./shapes";
import "./site.css";

const AREA_SECONDS = 9.4; // how long each opening animation plays

const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const areas = data.intro.areas;

// Turns **words** into emphasis.
const rich = (text) =>
  text.split("**").map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));

const sections = [
  { id: "intro", scene: areas[0].scene, label: "Intro" },
  { id: "fit", scene: "hub", label: data.fit.title },
]
  .concat(data.jobs.map((j) => ({ id: slug(j.company), scene: j.scene, label: j.company })))
  .concat([
    { id: "earlier", scene: data.earlier.scene, label: data.earlier.title },
    { id: "skills", scene: "dashboard", label: "Skills" },
    { id: "projects", scene: "vest", label: "Projects" },
    { id: "education", scene: "cap", label: "Education" },
    { id: "contact", scene: "plane", label: "Contact" },
  ]);
const firstJob = slug(data.jobs[0].company);

// Links to the pages of the previous site still land in the right place.
const oldRoutes = {
  "#/home": "intro",
  "#/experience": firstJob,
  "#/education": "education",
  "#/projects": "projects",
  "#/contact": "contact",
};

const query = (q) => !!(window.matchMedia && window.matchMedia(q).matches);

function Out({ href, children, className }) {
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

function More({ label, open, children }) {
  return (
    <details className="more" open={open}>
      <summary>{label}</summary>
      <div className="more-body">{children}</div>
    </details>
  );
}

function Points({ items }) {
  return (
    <ul className="points">
      {items.map((p) => (
        <li key={p}>{rich(p)}</li>
      ))}
    </ul>
  );
}

function Section({ id, className, children }) {
  return (
    <section id={id} className={"scene " + (className || "")}>
      <div className="copy">{children}</div>
    </section>
  );
}

// Hovering a figure makes the particle cloud spell it out.
const Figures = React.createContext(() => {});

function Results({ items, three }) {
  const spell = useContext(Figures);
  return (
    <ul className={three ? "results three" : "results"}>
      {items.map((r) => (
        <li
          key={r.text}
          onPointerEnter={(e) => e.pointerType === "mouse" && spell(r.figure)}
          onPointerLeave={(e) => e.pointerType === "mouse" && spell(null)}
        >
          <strong>{r.figure}</strong>
          <span>{r.text}</span>
        </li>
      ))}
    </ul>
  );
}

// The current role: headline results, then themes that open one at a time.
function Themes({ job, onScene }) {
  const [open, setOpen] = useState(-1);
  return (
    <>
      <Results items={job.results} />
      <div className="themes">
        {job.groups.map((g, i) => (
          <div key={g.name} className={i === open ? "theme open" : "theme"}>
            <button
              type="button"
              aria-expanded={i === open}
              aria-controls={"theme-" + i}
              onClick={() => {
                setOpen(i === open ? -1 : i);
                onScene(i === open ? null : g.scene);
              }}
            >
              {g.name}
            </button>
            <div id={"theme-" + i} hidden={i !== open}>
              <Points items={g.points} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function Job({ job, wide, onScene }) {
  return (
    <Section id={slug(job.company)}>
      <h2 className="display">
        <Out href={job.url}>{job.company}</Out>
      </h2>
      <p className="role">{job.title}</p>
      <p className="when">
        {job.dates}
        <br />
        {job.location}
      </p>
      <p className="lead">{job.summary}</p>
      {job.groups ? (
        <Themes job={job} onScene={onScene} />
      ) : (
        <>
          <Results items={job.results} three />
          <More label="Key contributions" open={wide}>
            <Points items={job.points} />
          </More>
        </>
      )}
    </Section>
  );
}

export default function Site() {
  const canvas = useRef(null);
  const cloudRef = useRef(null);
  const areaRef = useRef(0);
  const [active, setActive] = useState(0);
  const [area, setArea] = useState(0);
  const [plain, setPlain] = useState(false);
  const [count, setCount] = useState(0);
  const [calm] = useState(() => query("(prefers-reduced-motion: reduce)"));
  const [auto, setAuto] = useState(!calm);
  const [over, setOver] = useState(-1); // the area being hovered or focused
  const [pinned, setPinned] = useState(-1); // the area that was clicked
  const [special, setSpecial] = useState(null); // shape chosen by an open theme
  const hoverTimer = useRef(0);
  const opening = useRef(false); // true while the signature is on screen
  const [wide] = useState(() => window.innerWidth > 900);

  const showArea = (i) => {
    opening.current = false;
    areaRef.current = i;
    setArea(i);
    if (cloudRef.current) cloudRef.current.show(areas[i].scene);
  };

  const enterArea = (i) => {
    window.clearTimeout(hoverTimer.current);
    // A short wait, so sweeping the cursor past does not set everything off.
    hoverTimer.current = window.setTimeout(() => {
      setOver(i);
      if (areaRef.current !== i) showArea(i);
    }, 110);
  };
  const leaveArea = () => {
    window.clearTimeout(hoverTimer.current);
    setOver(-1);
    if (pinned >= 0 && areaRef.current !== pinned) showArea(pinned);
  };
  const showTheme = (name) => {
    setSpecial(name);
    if (cloudRef.current) cloudRef.current.show(name || sections[active].scene);
  };

  const spell = (figure) => {
    window.clearTimeout(hoverTimer.current);
    const base = special || sections[active].scene;
    const next = figure ? textScene(figure, SCENES[base].accent) : base;
    hoverTimer.current = window.setTimeout(
      () => cloudRef.current && cloudRef.current.show(next),
      figure ? 120 : 220
    );
  };

  // The opening screen moves through the areas until one is hovered or picked.
  useEffect(() => {
    if (!auto || over >= 0 || active !== 0 || !count) return undefined;
    const timer = window.setTimeout(
      () => showArea((area + 1) % areas.length),
      AREA_SECONDS * 1000
    );
    return () => window.clearTimeout(timer);
  }, [auto, over, active, area, count]);

  useEffect(() => {
    let cloud = null;
    let current = -1;
    let queued = false;
    let timer = 0;
    let gone = false;
    let signed = false;
    let openTimer = 0;
    const nodes = sections.map((s) => document.getElementById(s.id));

    const read = () => {
      queued = false;
      const line = window.innerHeight * 0.55;
      let index = 0;
      nodes.forEach((n, i) => {
        if (n && n.getBoundingClientRect().top <= line) index = i;
      });
      const atEnd =
        window.innerHeight + window.pageYOffset >= document.documentElement.scrollHeight - 4;
      if (atEnd && window.pageYOffset > 0) index = nodes.length - 1;
      if (index !== current) {
        current = index;
        window.clearTimeout(hoverTimer.current);
        setActive(index);
        setSpecial(null);
        if (index !== 0) opening.current = false;
        if (cloud && !opening.current) cloud.show(index === 0 ? areas[areaRef.current].scene : sections[index].scene);
      }
      // On phones the words scroll over the shape, so it steps back for them.
      if (cloud) {
        let alpha = 1;
        if (window.innerWidth <= 900 && nodes[index]) {
          const top = nodes[index].firstChild.getBoundingClientRect().top / window.innerHeight;
          alpha = Math.max(0.16, Math.min(1, (top - 0.12) / 0.3));
        }
        cloud.fade(alpha);
      }
    };
    const onScroll = () => {
      if (!queued) {
        queued = true;
        window.requestAnimationFrame(read);
      }
    };
    const goTo = () => {
      const id = oldRoutes[window.location.hash];
      const node = id && document.getElementById(id);
      if (node) node.scrollIntoView();
    };
    goTo();

    try {
      cloud = createCloud(canvas.current, { reducedMotion: calm });
    } catch (e) {
      cloud = null;
    }
    cloudRef.current = cloud;
    if (cloud) {
      window.__cloud = cloud;
      // Open on the signature, then move to the first animation.
      const begin = () => {
        if (gone) return;
        if (opening.current && current === 0) cloud.show(areas[areaRef.current].scene);
        opening.current = false;
        setCount(cloud.count);
      };
      const sign = () => {
        if (gone || signed) return;
        signed = true;
        if (!opening.current) return begin();
        cloud.show(textScene("Nachiket", "#e8c06f", "Agustina"));
        openTimer = window.setTimeout(begin, 4000);
        return undefined;
      };
      opening.current = !calm && window.pageYOffset < 50;
      if (opening.current && document.fonts && document.fonts.load) {
        document.fonts.load('200px "Agustina"', "Nachiket").then(sign, begin);
        openTimer = window.setTimeout(sign, 1500);
      } else {
        opening.current = false;
        begin();
      }
      // Prepare the remaining shapes one at a time while the page is idle.
      const names = areas.concat(sections).map((s) => s.scene);
      const next = () => {
        if (gone || !names.length) return;
        cloud.prepare(names.shift());
        timer = window.setTimeout(next, 90);
      };
      timer = window.setTimeout(next, 900);
    } else {
      setPlain(true);
    }

    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("hashchange", goTo);
    return () => {
      gone = true;
      window.clearTimeout(timer);
      window.clearTimeout(openTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("hashchange", goTo);
      if (cloud) cloud.destroy();
    };
  }, [calm]);

  const scene = active === 0 ? areas[area].scene : special || sections[active].scene;
  const shown = active !== 0 ? -1 : over >= 0 ? over : pinned;
  const nav = [
    ["fit", "Impact"],
    [firstJob, "Experience"],
    ["skills", "Skills"],
    ["education", "Education"],
  ];

  return (
    <div className={plain ? "site plain" : "site"} style={{ "--accent": SCENES[scene].accent }}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="glow" aria-hidden="true" />
      <canvas ref={canvas} className="cloud" aria-hidden="true" />

      <header className="top">
        <a className="signature" href="#intro" aria-label="Nachiket Deshpande, back to top">
          <img src={photo} alt="" width="44" height="44" />
          <span>
            Nachiket <span className="last">Deshpande</span>
          </span>
        </a>
        <nav aria-label="Main">
          {nav.map((n) => (
            <a key={n[0]} href={"#" + n[0]}>
              {n[1]}
            </a>
          ))}
          <Out className="keep" href={data.resume}>
            Résumé
          </Out>
          <a className="keep reach-me" href="#contact">
            Contact
          </a>
        </nav>
      </header>

      <nav className="rail" aria-label="Sections">
        {sections.map((s, i) => (
          <a
            key={s.id}
            href={"#" + s.id}
            aria-current={i === active ? "true" : undefined}
            style={{ "--dot": SCENES[s.scene].accent }}
          >
            <span>{s.label}</span>
          </a>
        ))}
      </nav>

      <Figures.Provider value={spell}>
      <main id="main">
        <Section id="intro" className="intro">
          <h1 className="display">{data.intro.title}</h1>
          <p className="lead">{data.intro.lead}</p>
          <div className="areas" onPointerLeave={leaveArea}>
            {areas.map((a, i) => (
              <button
                key={a.name}
                type="button"
                aria-pressed={i === area}
                aria-describedby="proof"
                className={auto && count && over < 0 ? "playing" : ""}
                style={{ "--own": SCENES[a.scene].accent }}
                onPointerEnter={(e) => e.pointerType === "mouse" && enterArea(i)}
                onFocus={() => enterArea(i)}
                onBlur={leaveArea}
                onClick={() => {
                  window.clearTimeout(hoverTimer.current);
                  setAuto(false);
                  setPinned(i);
                  showArea(i);
                }}
              >
                {a.name}
              </button>
            ))}
          </div>
          <p id="proof" className={shown >= 0 ? "proof on" : "proof"}>
            {shown >= 0 && rich(areas[shown].proof)}
          </p>
          <p className="actions">
            <Out className="button" href={data.resume}>
              View résumé
            </Out>
            <a className="button quiet" href={"mailto:" + data.email}>
              Email
            </a>
          </p>
          <p className="hint">{data.intro.credentials}</p>
        </Section>

        <Section id="fit">
          <h2 className="display">{data.fit.title}</h2>
          <ul className="entries">
            {data.fit.roles.map((r) => (
              <li key={r.name}>
                <h3>{r.name}</h3>
                <Results items={r.results} />
              </li>
            ))}
          </ul>
        </Section>

        {data.jobs.map((job) => (
          <Job key={job.company} job={job} wide={wide} onScene={showTheme} />
        ))}

        <Section id="earlier">
          <h2 className="display">{data.earlier.title}</h2>
          <ul className="entries">
            {data.earlier.jobs.map((j) => (
              <li key={j.company}>
                <h3>
                  <Out href={j.url}>{j.company}</Out>
                </h3>
                <p>{j.title}</p>
                <p className="when">{j.dates}</p>
                <Points items={j.points} />
              </li>
            ))}
          </ul>
        </Section>

        <Section id="skills">
          <h2 className="display">{data.skills.title}</h2>
          <ul className="entries">
            {data.skills.groups.map((g) => (
              <li key={g.name}>
                <h3>{g.name}</h3>
                <p>{g.items}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="projects">
          <h2 className="display">Projects</h2>
          <ul className="entries">
            {data.projects.map((p) => (
              <li key={p.name}>
                <h3>{p.name}</h3>
                <p className="when">{p.meta}</p>
                <p>{rich(p.text)}</p>
              </li>
            ))}
          </ul>
          <p>
            <Out className="link" href={data.github}>
              See more on GitHub
            </Out>
          </p>
        </Section>

        <Section id="education">
          <h2 className="display">Education</h2>
          <ul className="entries">
            {data.degrees.map((d) => (
              <li key={d.school}>
                <h3>
                  <Out href={d.url}>{d.school}</Out>
                </h3>
                <p>{d.degree}</p>
                <p className="when">{d.meta}</p>
              </li>
            ))}
          </ul>
          <h3 className="sub">Certifications</h3>
          <ul className="certs">
            {data.certifications.map((c) => (
              <li key={c.name}>
                <Out href={c.url}>{c.name}</Out>
                <span>{c.issuer}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="contact">
          <img className="photo" src={photo} alt="Nachiket Deshpande" width="120" height="120" />
          <h2 className="display">{data.contact.title}</h2>
          <p className="lead">{data.contact.text}</p>
          <ul className="reach">
            <li>
              <a className="link" href={"mailto:" + data.email}>
                {data.email}
              </a>
            </li>
            <li>
              <a className="link" href={"tel:" + data.phone.replace(/\s/g, "")}>
                {data.phone}
              </a>
            </li>
          </ul>
          <p className="actions">
            <Out className="button" href={data.linkedin}>
              Connect on LinkedIn
            </Out>
            <Out className="button quiet" href={data.resume}>
              View résumé
            </Out>
          </p>
        </Section>
      </main>
      </Figures.Provider>
    </div>
  );
}
